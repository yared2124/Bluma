import { Envelope } from './protocol';

export interface Peer {
  id: string;
  name: string;
  status: 'available' | 'busy';
}

export type ConnectionState = 'idle' | 'discovering' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

/**
 * Game rules never import this. To add real Bluetooth, implement this interface with a vetted
 * native library (for example Google Nearby Connections via a custom dev client), then return it
 * from getTransport(). See README "Bluetooth".
 */
export interface Transport {
  readonly isSimulated: boolean;
  startDiscovery(onPeer: (p: Peer) => void): Promise<void>;
  stopDiscovery(): Promise<void>;
  connect(peerId: string): Promise<void>;
  send(message: Envelope): Promise<void>;
  onMessage(cb: (raw: string) => void): () => void;
  onState(cb: (s: ConnectionState) => void): () => void;
  disconnect(): Promise<void>;
}

/** Placeholder that fakes a few nearby players so the screens can be built and demoed. */
class MockTransport implements Transport {
  readonly isSimulated = true;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private stateCbs: ((s: ConnectionState) => void)[] = [];
  private msgCbs: ((raw: string) => void)[] = [];

  async startDiscovery(onPeer: (p: Peer) => void) {
    this.emit('discovering');
    const demo: Peer[] = [
      { id: 'demo-1', name: 'Selam', status: 'available' },
      { id: 'demo-2', name: 'Mulu', status: 'available' },
      { id: 'demo-3', name: 'Zewdu', status: 'available' },
    ];
    demo.forEach((p, i) => this.timers.push(setTimeout(() => onPeer(p), 1200 + i * 900)));
  }
  async stopDiscovery() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.emit('idle');
  }
  async connect(_peerId: string) {
    this.emit('connecting');
    await new Promise((r) => setTimeout(r, 600));
    this.emit('connected');
  }
  async send(_m: Envelope) {}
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
    this.emit('disconnected');
  }
  private emit(s: ConnectionState) {
    this.stateCbs.forEach((cb) => cb(s));
  }
}

let transport: Transport = new MockTransport();
export const getTransport = () => transport;
export const setTransport = (t: Transport) => {
  transport = t;
};
