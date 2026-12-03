import { applyMove, createInitialState, deserialize, fingerprint, serialize } from '../domain/engine';
import { getRuleset } from '../domain/rulesets';
import { GameState, Move, Side } from '../domain/types';
import { classifySequence, Envelope, MovePayload, parseEnvelope, PROTOCOL_VERSION } from './protocol';
import { ConnectionState, Transport } from './transport';

export type SessionRole = 'host' | 'guest';
export type SessionStatus = 'idle' | 'negotiating' | 'ready' | 'reconnecting' | 'finished' | 'closed';

export interface BluetoothSessionOptions {
  transport: Transport;
  role: SessionRole;
  localId: string;
  remoteId?: string;
  localName: string;
  remoteName?: string;
  profileId?: string | null;
  matchId?: string;
  rulesetId?: string;
  initialState?: GameState;
  now?: () => number;
  retryMs?: number;
  reconnectMs?: number;
}

export interface SessionSnapshot {
  status: SessionStatus;
  state: GameState;
  side: Side;
  matchId: string;
  lastConfirmed: number;
  reconnectUntil: number | null;
  error: string | null;
}

export interface SessionCallbacks {
  onSnapshot?: (snapshot: SessionSnapshot) => void;
  onError?: (error: Error) => void;
  onResult?: (result: { winner: Side | 'draw'; how: 'confirmed' | 'resigned' }) => void;
}

type SetupPayload = { matchId: string; rulesetId: string; host: 'light'; guest: 'dark' };
type AckPayload = { sequence?: number };
type ResyncPayload = { state?: string; sequence?: number; request?: boolean };
type ResultPayload = { winner: Side | 'draw'; how: 'confirmed' | 'resigned'; moves: number };

const id = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Reliable game session layered over the deliberately small Bluetooth Transport interface. */
export class BluetoothSession {
  private readonly opts: BluetoothSessionOptions;
  private readonly callbacks: SessionCallbacks;
  private readonly now: () => number;
  private readonly retryMs: number;
  private readonly reconnectMs: number;
  private offMessage: (() => void) | null = null;
  private offState: (() => void) | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingMove: Envelope | null = null;
  private pendingResult: Envelope | null = null;
  private helloSent = false;
  private setupSent = false;
  private setupAcked = false;
  private closed = false;
  private status: SessionStatus = 'idle';
  private state: GameState;
  private lastConfirmed = 0;
  private reconnectUntil: number | null = null;
  private error: string | null = null;
  private matchId: string;

  constructor(options: BluetoothSessionOptions, callbacks: SessionCallbacks = {}) {
    this.opts = options;
    this.callbacks = callbacks;
    this.now = options.now ?? (() => Date.now());
    this.retryMs = options.retryMs ?? 5000;
    this.reconnectMs = options.reconnectMs ?? 60000;
    this.matchId = options.matchId ?? id();
    const rulesetId = options.rulesetId ?? options.initialState?.rulesetId;
    this.state = options.initialState ?? createInitialState(getRuleset(rulesetId ?? 'international-draughts-8x8'));
  }

  get snapshot(): SessionSnapshot {
    return {
      status: this.status,
      state: this.state,
      side: this.opts.role === 'host' ? 'light' : 'dark',
      matchId: this.matchId,
      lastConfirmed: this.lastConfirmed,
      reconnectUntil: this.reconnectUntil,
      error: this.error,
    };
  }

  start() {
    if (this.closed || this.offMessage) return;
    this.offMessage = this.opts.transport.onMessage((raw) => this.receive(raw));
    this.offState = this.opts.transport.onState((state) => this.connectionChanged(state));
    this.status = 'negotiating';
    void this.sendHello();
    this.emit();
  }

  dispose() {
    this.closed = true;
    this.status = 'closed';
    this.offMessage?.();
    this.offState?.();
    this.offMessage = null;
    this.offState = null;
    this.clearTimers();
    this.emit();
  }

  /** Retry the native link during the reconnect window. */
  async reconnect(): Promise<void> {
    if (this.closed || this.status !== 'reconnecting' || (this.reconnectUntil !== null && this.now() > this.reconnectUntil)) throw new Error('RECONNECT_EXPIRED');
    if (this.opts.role === 'host') await this.opts.transport.host();
    else if (this.opts.remoteId) await this.opts.transport.connect(this.opts.remoteId);
    else throw new Error('MISSING_PEER_ID');
  }

  /** Apply and send a move made by this phone. The engine remains the source of truth. */
  async play(move: Move): Promise<GameState> {
    if (this.status !== 'ready') throw new Error('SESSION_NOT_READY');
    const side = this.opts.role === 'host' ? 'light' : 'dark';
    if (this.state.turn !== side) throw new Error('NOT_YOUR_TURN');
    const next = applyMove(this.state, move);
    const sequence = this.lastConfirmed + 1;
    const envelope = this.message('MOVE', { move } satisfies MovePayload, sequence, fingerprint(this.state));
    this.state = next;
    this.pendingMove = envelope;
    this.emit();
    await this.send(envelope);
    this.scheduleRetry();
    this.maybeFinish();
    return next;
  }

  async resign(): Promise<void> {
    if (this.status !== 'ready') return;
    const winner: Side = this.opts.role === 'host' ? 'dark' : 'light';
    this.state = { ...this.state, status: 'won', winner };
    await this.sendResult({ winner, how: 'resigned', moves: this.state.moveCount });
    this.maybeFinish();
  }

  private async sendHello() {
    if (this.helloSent) return;
    this.helloSent = true;
    await this.send(this.message('HELLO', { name: this.opts.localName, role: this.opts.role }));
  }

  private async sendSetup() {
    if (this.setupSent) return;
    this.setupSent = true;
    await this.send(this.message('SETUP', {
      matchId: this.matchId,
      rulesetId: this.state.rulesetId,
      host: 'light',
      guest: 'dark',
    } satisfies SetupPayload));
  }

  private message(type: Envelope['type'], payload: unknown, sequence?: number, previousStateHash?: string): Envelope {
    return { protocolVersion: PROTOCOL_VERSION, messageId: id(), matchId: this.matchId, type, senderId: this.opts.localId, sequence, previousStateHash, payload };
  }

  private async send(message: Envelope) {
    try {
      await this.opts.transport.send(message);
    } catch (e) {
      this.fail(e instanceof Error ? e : new Error('SEND_FAILED'));
    }
  }

  private async receive(raw: string) {
    const message = parseEnvelope(raw);
    if (!message || message.senderId === this.opts.localId || (message.matchId !== this.matchId && message.type !== 'SETUP')) return;
    try {
      switch (message.type) {
        case 'HELLO':
          if (this.opts.role === 'host') await this.sendSetup();
          break;
        case 'SETUP':
          await this.acceptSetup(message);
          break;
        case 'SETUP_ACK':
          this.setupAcked = true;
          this.status = 'ready';
          this.emit();
          break;
        case 'MOVE':
          await this.receiveMove(message);
          break;
        case 'MOVE_ACK':
          this.receiveMoveAck(message);
          break;
        case 'RESYNC':
          await this.receiveResync(message);
          break;
        case 'RESULT':
          await this.receiveResult(message);
          break;
        case 'RESULT_ACK':
          this.pendingResult = null;
          this.status = 'finished';
          this.emit();
          break;
      }
    } catch (e) {
      this.fail(e instanceof Error ? e : new Error('PROTOCOL_ERROR'));
    }
  }

  private async acceptSetup(message: Envelope) {
    const payload = message.payload as Partial<SetupPayload>;
    if (!payload.matchId || !payload.rulesetId || payload.host !== 'light' || payload.guest !== 'dark') throw new Error('BAD_SETUP');
    this.matchId = payload.matchId;
    getRuleset(payload.rulesetId);
    this.state = createInitialState(getRuleset(payload.rulesetId));
    this.status = 'ready';
    await this.send({ ...this.message('SETUP_ACK', { matchId: payload.matchId }), matchId: payload.matchId });
    this.emit();
  }

  private async receiveMove(message: Envelope) {
    if (!message.sequence || typeof message.previousStateHash !== 'string') throw new Error('BAD_MOVE');
    const classification = classifySequence(this.lastConfirmed, message.sequence);
    if (classification === 'duplicate') {
      await this.send(this.message('MOVE_ACK', { sequence: message.sequence } satisfies AckPayload));
      return;
    }
    if (classification === 'gap' || message.previousStateHash !== fingerprint(this.state)) {
      await this.sendResync(this.opts.role !== 'host');
      return;
    }
    const move = (message.payload as MovePayload)?.move;
    if (!move) throw new Error('BAD_MOVE');
    let next: GameState;
    try {
      next = applyMove(this.state, move);
    } catch {
      await this.sendResync(true);
      return;
    }
    this.state = next;
    this.lastConfirmed = message.sequence;
    await this.send(this.message('MOVE_ACK', { sequence: message.sequence } satisfies AckPayload));
    this.emit();
    this.maybeFinish();
  }

  private receiveMoveAck(message: Envelope) {
    const sequence = (message.payload as AckPayload)?.sequence;
    if (this.pendingMove && sequence === this.pendingMove.sequence) {
      this.pendingMove = null;
      this.lastConfirmed = sequence!;
      this.clearRetry();
      this.emit();
    }
  }

  private async sendResync(request = false) {
    await this.send(this.message('RESYNC', { request, state: request ? undefined : serialize(this.state), sequence: this.lastConfirmed } satisfies ResyncPayload));
  }

  private async receiveResync(message: Envelope) {
    const payload = message.payload as ResyncPayload;
    if (payload.request) {
      if (this.opts.role === 'host') await this.sendResync(false);
      return;
    }
    if (!payload.state) throw new Error('BAD_RESYNC');
    this.state = deserialize(payload.state);
    this.lastConfirmed = payload.sequence ?? this.state.moveCount;
    this.pendingMove = null;
    this.clearRetry();
    this.status = 'ready';
    this.emit();
  }

  private async sendResult(result: ResultPayload) {
    const envelope = this.message('RESULT', result);
    this.pendingResult = envelope;
    await this.send(envelope);
  }

  private async receiveResult(message: Envelope) {
    const result = message.payload as ResultPayload;
    if (result.winner !== 'light' && result.winner !== 'dark' && result.winner !== 'draw') throw new Error('BAD_RESULT');
    this.state = { ...this.state, status: result.winner === 'draw' ? 'draw' : 'won', winner: result.winner === 'draw' ? null : result.winner };
    await this.send(this.message('RESULT_ACK', { sequence: this.state.moveCount }));
    this.status = 'finished';
    await this.persistResult(result);
    this.callbacks.onResult?.(result);
    this.emit();
  }

  private async maybeFinish() {
    if (this.state.status === 'ongoing' || this.pendingResult) return;
    const result: ResultPayload = { winner: this.state.winner ?? 'draw', how: 'confirmed', moves: this.state.moveCount };
    await this.sendResult(result);
    this.status = 'finished';
    await this.persistResult(result);
    this.callbacks.onResult?.(result);
    this.emit();
  }

  private async persistResult(result: ResultPayload) {
    // Keep the protocol/session usable in node and native test harnesses without
    // eagerly loading Expo SQLite through the repository module.
    const { saveMatch } = require('../data/repo') as typeof import('../data/repo');
    await saveMatch({ mode: 'bluetooth', p1Id: this.opts.profileId ?? null, p1Name: this.opts.role === 'host' ? this.opts.localName : this.opts.remoteName ?? 'Player 1', p2Id: null, p2Name: this.opts.role === 'host' ? this.opts.remoteName ?? 'Player 2' : this.opts.localName, winner: result.winner === 'draw' ? 'draw' : result.winner === (this.opts.role === 'host' ? 'light' : 'dark') ? 'p1' : 'p2', resultStatus: result.how, moves: result.moves, startedAt: this.now(), endedAt: this.now(), tournamentId: null });
  }

  private connectionChanged(state: ConnectionState) {
    if (state === 'connected') {
      this.reconnectUntil = null;
      this.clearReconnect();
      if (this.status === 'reconnecting') {
        this.status = 'negotiating';
        this.helloSent = false;
        this.setupSent = false;
        this.setupAcked = false;
      }
      void this.sendHello();
      if (this.pendingMove) void this.send(this.pendingMove);
      if (this.pendingResult) void this.send(this.pendingResult);
      this.emit();
    } else if (state === 'disconnected' && !this.closed && this.status !== 'finished') {
      this.status = 'reconnecting';
      this.reconnectUntil = this.now() + this.reconnectMs;
      this.clearReconnect();
      this.reconnectTimer = setTimeout(() => {
        this.reconnectUntil = null;
        this.status = 'closed';
        this.fail(new Error('RECONNECT_TIMEOUT'));
      }, this.reconnectMs);
      this.emit();
    }
  }

  private scheduleRetry() {
    this.clearRetry();
    this.retryTimer = setTimeout(() => {
      if (this.pendingMove && !this.closed) {
        void this.send(this.pendingMove);
        this.scheduleRetry();
      }
    }, this.retryMs);
  }

  private clearRetry() { if (this.retryTimer) clearTimeout(this.retryTimer); this.retryTimer = null; }
  private clearReconnect() { if (this.reconnectTimer) clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
  private clearTimers() { this.clearRetry(); this.clearReconnect(); }
  private fail(error: Error) { this.error = error.message; this.callbacks.onError?.(error); this.emit(); }
  private emit() { this.callbacks.onSnapshot?.(this.snapshot); }
}

