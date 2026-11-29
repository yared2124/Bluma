import { PermissionsAndroid, Platform } from 'react-native';
import RNBluetoothClassic, { BluetoothDevice } from 'react-native-bluetooth-classic';
import { Envelope } from './protocol';
import { ConnectionState, Peer, Transport } from './transport';

const DELIMITER = '\n';

async function askPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const P = PermissionsAndroid.PERMISSIONS;
  const wanted =
    (Platform.Version as number) >= 31
      ? [P.BLUETOOTH_SCAN, P.BLUETOOTH_CONNECT, P.ACCESS_FINE_LOCATION]
      : [P.ACCESS_FINE_LOCATION];
  const res = await PermissionsAndroid.requestMultiple(wanted);
  return wanted.every((perm) => res[perm] === PermissionsAndroid.RESULTS.GRANTED);
}

/** Real Bluetooth (classic RFCOMM serial) between two Android phones. */
export class ClassicTransport implements Transport {
  readonly isSimulated = false;
  private device: BluetoothDevice | null = null;
  private subs: { remove(): void }[] = [];
  private stateCbs: ((s: ConnectionState) => void)[] = [];
  private msgCbs: ((raw: string) => void)[] = [];

  async prepare(): Promise<boolean> {
    if (!(await askPermissions())) return false;
    if (!(await RNBluetoothClassic.isBluetoothEnabled())) {
      try {
        return await RNBluetoothClassic.requestBluetoothEnabled();
      } catch {
        return false;
      }
    }
    return true;
  }

  async startDiscovery(onPeer: (p: Peer) => void) {
    this.emit('discovering');
    const toPeer = (d: BluetoothDevice): Peer => ({ id: d.address, name: d.name || d.address, status: 'available' });
    // Phones paired once in Android settings show up immediately and connect most reliably.
    (await RNBluetoothClassic.getBondedDevices()).forEach((d) => onPeer(toPeer(d)));
    try {
      (await RNBluetoothClassic.startDiscovery()).forEach((d) => onPeer(toPeer(d)));
    } catch {
      /* discovery can fail or be cancelled; paired phones are already listed */
    }
  }

  async stopDiscovery() {
    try {
      await RNBluetoothClassic.cancelDiscovery();
    } catch {}
  }

  async host() {
    this.emit('connecting');
    try {
      const dev = await RNBluetoothClassic.accept({ delimiter: DELIMITER });
      this.attach(dev);
    } catch (e) {
      this.emit('idle');
      throw e;
    }
  }

  async cancelHost() {
    try {
      await RNBluetoothClassic.cancelAccept();
    } catch {}
  }

  async connect(peerId: string) {
    this.emit('connecting');
    try {
      const dev = await RNBluetoothClassic.connectToDevice(peerId, { delimiter: DELIMITER });
      this.attach(dev);
    } catch (e) {
      this.emit('disconnected');
      throw e;
    }
  }

  async send(message: Envelope) {
    if (!this.device) throw new Error('NOT_CONNECTED');
    await this.device.write(JSON.stringify(message) + DELIMITER);
  }

  onMessage(cb: (raw: string) => void) {
    this.msgCbs.push(cb);
    return () => {
      this.msgCbs = this.msgCbs.filter((x) => x !== cb);
    };
  }

  onState(cb: (s: ConnectionState) => void) {
    this.stateCbs.push(cb);
    return () => {
      this.stateCbs = this.stateCbs.filter((x) => x !== cb);
    };
  }

  async disconnect() {
    this.clearSubs();
    try {
      await this.device?.disconnect();
    } catch {}
    this.device = null;
    this.emit('disconnected');
  }

  private attach(dev: BluetoothDevice) {
    this.clearSubs();
    this.device = dev;
    this.subs.push(dev.onDataReceived((e) => this.msgCbs.forEach((cb) => cb(e.data))));
    this.subs.push(RNBluetoothClassic.onDeviceDisconnected(() => this.emit('disconnected')));
    this.emit('connected');
  }

  private clearSubs() {
    this.subs.forEach((s) => s.remove());
    this.subs = [];
  }

  private emit(s: ConnectionState) {
    this.stateCbs.forEach((cb) => cb(s));
  }
}