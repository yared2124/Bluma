import { Move } from '../domain/types';

export const PROTOCOL_VERSION = 1;
export const MAX_MESSAGE_BYTES = 16384;

export type MessageType =
  | 'HELLO' | 'SETUP' | 'SETUP_ACK' | 'MOVE' | 'MOVE_ACK' | 'RESYNC' | 'RESULT' | 'RESULT_ACK'
  // Tournament (star network: every player talks only to the organizer's phone)
  | 'JOIN' | 'JOIN_ACK' | 'LOBBY' | 'BRACKET' | 'MATCH_ASSIGN' | 'MATCH_UPDATE' | 'RESIGN' | 'LEAVE'
  | 'TOURNAMENT_END' | 'ERROR';

export interface Envelope {
  protocolVersion: number;
  messageId: string;
  matchId: string;
  type: MessageType;
  senderId: string;
  /** Required on state-changing messages (MOVE). Strictly increasing from 1. */
  sequence?: number;
  /** Fingerprint of the last confirmed state the sender based this on. */
  previousStateHash?: string;
  payload: unknown;
}

export interface MovePayload {
  move: Move;
}

const TYPES = new Set<MessageType>([
  'HELLO', 'SETUP', 'SETUP_ACK', 'MOVE', 'MOVE_ACK', 'RESYNC', 'RESULT', 'RESULT_ACK',
  'JOIN', 'JOIN_ACK', 'LOBBY', 'BRACKET', 'MATCH_ASSIGN', 'MATCH_UPDATE', 'RESIGN', 'LEAVE', 'TOURNAMENT_END', 'ERROR',
]);

/** Schema + size validation for anything arriving from a peer. Returns null if invalid. */
export function parseEnvelope(raw: string): Envelope | null {
  if (raw.length > MAX_MESSAGE_BYTES) return null;
  try {
    const o = JSON.parse(raw);
    if (o.protocolVersion !== PROTOCOL_VERSION) return null;
    if (typeof o.messageId !== 'string' || typeof o.matchId !== 'string' || typeof o.senderId !== 'string') return null;
    if (!TYPES.has(o.type)) return null;
    if (o.type === 'MOVE' && (!Number.isInteger(o.sequence) || o.sequence < 1 || typeof o.previousStateHash !== 'string'))
      return null;
    return o as Envelope;
  } catch {
    return null;
  }
}

/**
 * Receiver-side check: accepts only the next expected sequence number.
 * Duplicates are ignored; gaps trigger a RESYNC request.
 */
export function classifySequence(lastConfirmed: number, incoming: number): 'apply' | 'duplicate' | 'gap' {
  if (incoming === lastConfirmed + 1) return 'apply';
  if (incoming <= lastConfirmed) return 'duplicate';
  return 'gap';
}
