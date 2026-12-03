import { Envelope } from './protocol';

export interface Peer {
  id: string;
  name: string;
  status: 'available' | 'busy';
}

export type ConnectionState = 'idle' | 'discovering' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

/** Game rules never import this; screens use it to access the selected Bluetooth implementation. */
export interface Transport {
  readonly isSimulated: boolean;
  prepare(): Promise<boolean>;
  startDiscovery(onPeer: (p: Peer) => void): Promise<void>;
  stopDiscovery(): Promise<void>;
  host(): Promise<void>;
  cancelHost(): Promise<void>;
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

  async prepare() {
    return true;
  }
  async host() {}
  async cancelHost() {}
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

/** Explicit release-build state when the native Bluetooth module is unavailable. */
export class UnavailableTransport implements Transport {
  readonly isSimulated = false;

  constructor(private readonly reason: string) {}

  async prepare(): Promise<boolean> {
    throw new Error(this.reason);
  }
  async startDiscovery(_onPeer: (p: Peer) => void): Promise<void> {
    throw new Error(this.reason);
  }
  async stopDiscovery(): Promise<void> {}
  async host(): Promise<void> {
    throw new Error(this.reason);
  }
  async cancelHost(): Promise<void> {}
  async connect(_peerId: string): Promise<void> {
    throw new Error(this.reason);
  }
  async send(_message: Envelope): Promise<void> {
    throw new Error(this.reason);
  }
  onMessage(_cb: (raw: string) => void): () => void {
    return () => {};
  }
  onState(_cb: (state: ConnectionState) => void): () => void {
    return () => {};
  }
  async disconnect(): Promise<void> {}
}

let transport: Transport = new MockTransport();
export const getTransport = () => transport;
export const setTransport = (t: Transport) => {
  transport = t;
};
