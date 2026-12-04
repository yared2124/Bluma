import RNBluetoothClassic, { BluetoothDevice } from 'react-native-bluetooth-classic';
import { Envelope } from './protocol';
import { HubLink, PeerState } from '../tournament/net';

const DELIMITER = '\n';

/**
 * Organizer side of a Bluetooth tournament: accepts several phones at once.
 * Each phone is identified by its Bluetooth address.
 * Needs a real-device test (see the checklist): Android must allow several simultaneous RFCOMM connections.
 */
export class ClassicHubLink implements HubLink {
  private devices = new Map<string, BluetoothDevice>();
  private dataSubs = new Map<string, { remove(): void }>();
  private msgCbs: ((id: string, raw: string) => void)[] = [];
  private stateCbs: ((id: string, s: PeerState) => void)[] = [];
  private accepting = false;
  private discSub: { remove(): void } | null = null;

  constructor(private readonly maxPeers = 7) {
    this.discSub = RNBluetoothClassic.onDeviceDisconnected((e: any) => {
      const id = e?.device?.address as string | undefined;
      if (id && this.devices.has(id)) this.drop(id);
    });
  }

  /** Keeps listening for phones (also later, so a dropped player can come back). */
  async startAccepting() {
    if (this.accepting) return;
    this.accepting = true;
    while (this.accepting) {
      if (this.devices.size >= this.maxPeers) {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      try {
        const dev = await RNBluetoothClassic.accept({ delimiter: DELIMITER });
        if (dev) this.attach(dev);
      } catch {
        if (!this.accepting) break;
        await new Promise((r) => setTimeout(r, 700)); // brief pause, then listen again
      }
    }
  }

  async stopAccepting() {
    this.accepting = false;
    try {
      await RNBluetoothClassic.cancelAccept();
    } catch {}
  }

  async send(peerId: string, env: Envelope) {
    const dev = this.devices.get(peerId);
    if (!dev) throw new Error('NOT_CONNECTED');
    await dev.write(JSON.stringify(env) + DELIMITER);
  }

  onMessage(cb: (id: string, raw: string) => void) {
    this.msgCbs.push(cb);
    return () => {
      this.msgCbs = this.msgCbs.filter((x) => x !== cb);
    };
  }

  onPeerState(cb: (id: string, s: PeerState) => void) {
    this.stateCbs.push(cb);
    return () => {
      this.stateCbs = this.stateCbs.filter((x) => x !== cb);
    };
  }

  async close() {
    await this.stopAccepting();
    this.discSub?.remove();
    this.discSub = null;
    for (const [id, dev] of [...this.devices]) {
      this.dataSubs.get(id)?.remove();
      try {
        await dev.disconnect();
      } catch {}
    }
    this.devices.clear();
    this.dataSubs.clear();
  }

  private attach(dev: BluetoothDevice) {
    const id = dev.address;
    this.dataSubs.get(id)?.remove();
    this.devices.set(id, dev);
    this.dataSubs.set(id, dev.onDataReceived((e) => this.msgCbs.forEach((cb) => cb(id, e.data))));
    this.stateCbs.forEach((cb) => cb(id, 'connected'));
  }

  private drop(id: string) {
    this.dataSubs.get(id)?.remove();
    this.dataSubs.delete(id);
    this.devices.delete(id);
    this.stateCbs.forEach((cb) => cb(id, 'disconnected'));
  }
}
