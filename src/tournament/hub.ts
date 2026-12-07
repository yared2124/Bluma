import { Envelope, PROTOCOL_VERSION, MessageType, parseEnvelope } from '../bluetooth/protocol';
import { Bracket, BracketMatch, buildBracket, isReady, recordResult } from '../domain/bracket';
import { applyMove, createInitialState, fingerprint, serialize } from '../domain/engine';
import { DEFAULT_RULESET } from '../domain/rulesets';
import { GameState, Ruleset, Side } from '../domain/types';
import { ClientLink, HubLink, Timers, newId, realTimers } from './net';
import { ConnectionState } from '../bluetooth/transport';

/** Classic Bluetooth is reliable with about 7 connected phones, plus the organizer's own. */
export const MAX_PLAYERS = 8;
export const SELF = 'self';

export type HubPhase = 'lobby' | 'running' | 'finished' | 'closed';
export interface LobbyPlayer {
  name: string;
  connected: boolean;
}
export interface HubSnapshot {
  phase: HubPhase;
  players: LobbyPlayer[];
  bracket: Bracket | null;
  champion: string | null;
  activeMatches: { id: string; p1: string; p2: string }[];
}
export interface HubOptions {
  tournamentName: string;
  organizerName: string;
  link: HubLink;
  ruleset?: Ruleset;
  /** How long a disconnected player may take to come back before forfeiting the match. */
  graceMs?: number;
  maxPlayers?: number;
  timers?: Timers;
  /** Called once per finished match, so the organizer's phone can save it. */
  onResult?: (matchId: string, winner: string, bracket: Bracket) => void;
}

interface PlayerRec {
  name: string;
  key: string;
  peerId: string | null;
}
interface ActiveMatch {
  id: string;
  p1: string; // higher seed
  p2: string;
  light: string;
  state: GameState;
  seq: number;
  draws: number;
  grace: Map<string, unknown>;
}

/**
 * The organizer's brain. It is the single source of truth: it checks every move with the game
 * engine, relays it to the opponent, records results and builds the next round.
 * It contains no Bluetooth or screen code, so it is fully testable in Node.
 */
export class TournamentHub {
  readonly id = newId('t');
  private phase: HubPhase = 'lobby';
  private players: PlayerRec[] = [];
  private byPeer = new Map<string, string>(); // peerId -> player name
  private bracket: Bracket | null = null;
  private active = new Map<string, ActiveMatch>();
  private listeners = new Set<(s: HubSnapshot) => void>();
  private localCbs: ((raw: string) => void)[] = [];
  private offs: (() => void)[] = [];
  private readonly ruleset: Ruleset;
  private readonly graceMs: number;
  private readonly maxPlayers: number;
  private readonly timers: Timers;

  constructor(private readonly opts: HubOptions) {
    this.ruleset = opts.ruleset ?? DEFAULT_RULESET;
    this.graceMs = opts.graceMs ?? 60_000;
    this.maxPlayers = Math.min(opts.maxPlayers ?? MAX_PLAYERS, MAX_PLAYERS);
    this.timers = opts.timers ?? realTimers;
    this.offs.push(opts.link.onMessage((peerId, raw) => this.receive(peerId, raw)));
    this.offs.push(opts.link.onPeerState((peerId, s) => s === 'disconnected' && this.peerGone(peerId)));
  }

  // ---------- public API ----------
  /** The organizer plays too: this gives the organizer's own client a private in-phone connection. */
  attachLocal(): ClientLink {
    return {
      send: async (env) => {
        queueMicrotask(() => this.receive(SELF, JSON.stringify(env)));
      },
      onMessage: (cb) => {
        this.localCbs.push(cb);
        return () => {
          this.localCbs = this.localCbs.filter((x) => x !== cb);
        };
      },
      onState: (cb) => {
        queueMicrotask(() => cb('connected' as ConnectionState));
        return () => {};
      },
    };
  }

  subscribe(cb: (s: HubSnapshot) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  snapshot(): HubSnapshot {
    return {
      phase: this.phase,
      players: this.players.map((p) => ({ name: p.name, connected: p.peerId !== null })),
      bracket: this.bracket,
      champion: this.bracket?.champion ?? null,
      activeMatches: [...this.active.values()].map((m) => ({ id: m.id, p1: m.p1, p2: m.p2 })),
    };
  }

  /** For tests and the organizer's status screen. */
  getMatchState(matchId: string): GameState | null {
    return this.active.get(matchId)?.state ?? null;
  }

  /** Returns an error message, or null when the tournament started. */
  start(): string | null {
    if (this.phase !== 'lobby') return 'The tournament has already started.';
    if (this.players.length < 2) return 'At least 2 players are needed.';
    if (this.players.some((p) => p.peerId === null)) return 'A player is disconnected. Wait for them or remove them.';
    this.bracket = buildBracket(this.players.map((p) => p.name));
    this.phase = 'running';
    this.broadcast('BRACKET', { bracket: this.bracket });
    this.dispatchReady();
    this.changed();
    return null;
  }

  close() {
    this.phase = 'closed';
    this.active.forEach((m) => m.grace.forEach((h) => this.timers.clear(h)));
    this.active.clear();
    this.offs.forEach((o) => o());
    this.offs = [];
    this.changed();
  }

  // ---------- incoming ----------
  receive(peerId: string, raw: string) {
    const env = parseEnvelope(raw);
    if (!env) return;
    if (env.type === 'JOIN') return this.handleJoin(peerId, env);
    const name = this.byPeer.get(peerId);
    if (!name) return;
    switch (env.type) {
      case 'LEAVE':
        return this.handleLeave(name);
      case 'MOVE':
        return this.handleMove(name, env);
      case 'RESIGN': {
        const m = this.matchFor(name, (env.payload as any)?.matchId);
        if (m) this.completeMatch(m, m.p1 === name ? m.p2 : m.p1);
        return;
      }
      case 'RESYNC': {
        const m = this.matchFor(name, (env.payload as any)?.matchId);
        if (m) this.sendUpdate(m, name);
        return;
      }
      default:
        return;
    }
  }

  private handleJoin(peerId: string, env: Envelope) {
    const p = (env.payload ?? {}) as { name?: unknown; key?: unknown };
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    const key = typeof p.key === 'string' ? p.key : null;
    const reply = (payload: object) => this.send(peerId, 'JOIN_ACK', payload);
    if (!name || name.length > 24) return reply({ ok: false, reason: 'BAD_NAME' });

    const existing = this.players.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (existing && key && key === existing.key) {
      // A player coming back after a drop.
      if (existing.peerId && existing.peerId !== peerId) this.byPeer.delete(existing.peerId);
      existing.peerId = peerId;
      this.byPeer.set(peerId, existing.name);
      reply({ ok: true, key: existing.key, name: existing.name, phase: this.phase });
      this.clearGrace(existing.name);
      if (this.phase === 'lobby') this.broadcastLobby();
      if (this.bracket) this.send(peerId, 'BRACKET', { bracket: this.bracket });
      for (const m of this.active.values()) if (m.p1 === existing.name || m.p2 === existing.name) this.sendAssign(m, existing.name);
      this.changed();
      return;
    }
    if (this.phase !== 'lobby') return reply({ ok: false, reason: 'STARTED' });
    if (existing) return reply({ ok: false, reason: 'NAME_TAKEN' });
    if (this.players.length >= this.maxPlayers) return reply({ ok: false, reason: 'FULL' });

    const rec: PlayerRec = { name, key: newId('k'), peerId };
    this.players.push(rec);
    this.byPeer.set(peerId, name);
    reply({ ok: true, key: rec.key, name, phase: this.phase });
    this.broadcastLobby();
    this.changed();
  }

  private handleLeave(name: string) {
    const rec = this.players.find((p) => p.name === name);
    if (!rec) return;
    if (this.phase === 'lobby') {
      this.removePlayer(rec);
      this.broadcastLobby();
      this.changed();
      return;
    }
    for (const m of [...this.active.values()]) if (m.p1 === name || m.p2 === name) this.completeMatch(m, m.p1 === name ? m.p2 : m.p1);
    if (rec.peerId) this.byPeer.delete(rec.peerId);
    rec.peerId = null;
    this.changed();
  }

  private handleMove(name: string, env: Envelope) {
    const payload = (env.payload ?? {}) as { matchId?: string; move?: any };
    const m = this.matchFor(name, payload.matchId);
    if (!m) return this.send(this.peerOf(name), 'ERROR', { code: 'NO_MATCH' });
    const side: Side = m.light === name ? 'light' : 'dark';
    const seq = env.sequence as number;

    if (seq <= m.seq) return this.send(this.peerOf(name), 'MOVE_ACK', { matchId: m.id, sequence: m.seq, stateHash: fingerprint(m.state) });
    const bad = (code: string) => {
      this.send(this.peerOf(name), 'ERROR', { code });
      this.sendUpdate(m, name);
    };
    if (seq !== m.seq + 1) return bad('GAP');
    if (m.state.turn !== side) return bad('NOT_YOUR_TURN');
    const prev = fingerprint(m.state);
    if (env.previousStateHash !== prev) return bad('STATE_MISMATCH');

    let next: GameState;
    try {
      next = applyMove(m.state, payload.move);
    } catch {
      return bad('ILLEGAL_MOVE');
    }
    m.state = next;
    m.seq = seq;
    const hash = fingerprint(next);
    this.send(this.peerOf(name), 'MOVE_ACK', { matchId: m.id, sequence: seq, stateHash: hash });
    const opponent = m.p1 === name ? m.p2 : m.p1;
    this.send(this.peerOf(opponent), 'MOVE', { matchId: m.id, move: payload.move, stateHash: hash }, { sequence: seq, previousStateHash: prev });
    if (next.status !== 'ongoing') this.gameOver(m);
    this.changed();
  }

  // ---------- match flow ----------
  private gameOver(m: ActiveMatch) {
    if (m.state.status === 'draw') {
      m.draws++;
      if (m.draws >= 2) return this.completeMatch(m, m.p1); // two draws: the higher seed advances
      m.light = m.light === m.p1 ? m.p2 : m.p1; // replay with colours swapped
      m.state = createInitialState(this.ruleset);
      m.seq = 0;
      this.sendAssign(m, m.p1, true);
      this.sendAssign(m, m.p2, true);
      return;
    }
    const winner = m.state.winner === 'light' ? m.light : m.light === m.p1 ? m.p2 : m.p1;
    this.completeMatch(m, winner);
  }

  private completeMatch(m: ActiveMatch, winner: string) {
    if (!this.bracket || !this.active.has(m.id)) return;
    m.grace.forEach((h) => this.timers.clear(h));
    this.active.delete(m.id);
    const res = recordResult(this.bracket, m.id, winner);
    if (res.applied) {
      this.bracket = res.bracket;
      this.opts.onResult?.(m.id, winner, res.bracket);
    }
    for (const n of [m.p1, m.p2]) this.send(this.peerOf(n), 'MATCH_UPDATE', { matchId: m.id, status: 'done', winner, state: serialize(m.state), seq: m.seq });
    this.broadcast('BRACKET', { bracket: this.bracket });
    if (this.bracket.champion) {
      this.phase = 'finished';
      this.broadcast('TOURNAMENT_END', { champion: this.bracket.champion });
    } else {
      this.dispatchReady();
    }
    this.changed();
  }

  private dispatchReady() {
    if (!this.bracket) return;
    for (const bm of this.bracket.matches) if (isReady(bm) && !this.active.has(bm.id)) this.startMatch(bm);
  }

  private startMatch(bm: BracketMatch) {
    const m: ActiveMatch = {
      id: bm.id,
      p1: bm.p1 as string,
      p2: bm.p2 as string,
      light: bm.p1 as string,
      state: createInitialState(this.ruleset),
      seq: 0,
      draws: 0,
      grace: new Map(),
    };
    this.active.set(m.id, m);
    this.sendAssign(m, m.p1);
    this.sendAssign(m, m.p2);
    for (const n of [m.p1, m.p2]) if (!this.isOnline(n)) this.startGrace(m, n);
  }

  private sendAssign(m: ActiveMatch, to: string, rematch = false) {
    const side: Side = m.light === to ? 'light' : 'dark';
    const opponent = m.p1 === to ? m.p2 : m.p1;
    this.send(this.peerOf(to), 'MATCH_ASSIGN', {
      matchId: m.id,
      side,
      opponent,
      state: serialize(m.state),
      seq: m.seq,
      rematch,
      opponentOnline: this.isOnline(opponent),
    });
  }

  private sendUpdate(m: ActiveMatch, to: string) {
    const opponent = m.p1 === to ? m.p2 : m.p1;
    this.send(this.peerOf(to), 'MATCH_UPDATE', {
      matchId: m.id,
      status: 'playing',
      state: serialize(m.state),
      seq: m.seq,
      opponentOnline: this.isOnline(opponent),
    });
  }

  // ---------- disconnects ----------
  private peerGone(peerId: string) {
    const name = this.byPeer.get(peerId);
    if (!name) return;
    const rec = this.players.find((p) => p.name === name)!;
    this.byPeer.delete(peerId);
    rec.peerId = null;
    if (this.phase === 'lobby') {
      this.removePlayer(rec);
      this.broadcastLobby();
    } else if (this.phase === 'running') {
      for (const m of this.active.values()) {
        if (m.p1 !== name && m.p2 !== name) continue;
        this.startGrace(m, name);
        const other = m.p1 === name ? m.p2 : m.p1;
        this.send(this.peerOf(other), 'MATCH_UPDATE', { matchId: m.id, status: 'playing', opponentOnline: false });
      }
    }
    this.changed();
  }

  private startGrace(m: ActiveMatch, name: string) {
    if (m.grace.has(name)) return;
    m.grace.set(name, this.timers.set(() => {
      m.grace.delete(name);
      if (this.active.has(m.id) && !this.isOnline(name)) this.completeMatch(m, m.p1 === name ? m.p2 : m.p1);
    }, this.graceMs));
  }

  private clearGrace(name: string) {
    for (const m of this.active.values()) {
      const h = m.grace.get(name);
      if (h === undefined) continue;
      this.timers.clear(h);
      m.grace.delete(name);
      const other = m.p1 === name ? m.p2 : m.p1;
      this.send(this.peerOf(other), 'MATCH_UPDATE', { matchId: m.id, status: 'playing', opponentOnline: true });
    }
  }

  // ---------- helpers ----------
  private removePlayer(rec: PlayerRec) {
    this.players = this.players.filter((p) => p !== rec);
    if (rec.peerId) this.byPeer.delete(rec.peerId);
  }
  private matchFor(name: string, matchId: unknown): ActiveMatch | null {
    const m = typeof matchId === 'string' ? this.active.get(matchId) : undefined;
    return m && (m.p1 === name || m.p2 === name) ? m : null;
  }
  private isOnline(name: string) {
    return !!this.players.find((p) => p.name === name)?.peerId;
  }
  private peerOf(name: string): string {
    return this.players.find((p) => p.name === name)?.peerId ?? '';
  }
  private broadcastLobby() {
    this.broadcast('LOBBY', { players: this.players.map((p) => p.name), max: this.maxPlayers, tournament: this.opts.tournamentName });
  }
  private broadcast(type: MessageType, payload: object) {
    for (const p of this.players) if (p.peerId) this.send(p.peerId, type, payload);
  }
  private send(peerId: string, type: MessageType, payload: object, extra: Partial<Envelope> = {}) {
    if (!peerId) return;
    const env: Envelope = { protocolVersion: PROTOCOL_VERSION, messageId: newId('m'), matchId: this.id, type, senderId: 'hub', payload, ...extra };
    if (peerId === SELF) {
      const raw = JSON.stringify(env);
      queueMicrotask(() => this.localCbs.forEach((cb) => cb(raw)));
    } else {
      this.opts.link.send(peerId, env).catch(() => {});
    }
  }
  private changed() {
    const s = this.snapshot();
    this.listeners.forEach((cb) => cb(s));
  }
}
