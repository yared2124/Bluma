import { applyMoveUnchecked, getLegalMoves } from './engine';
import { GameState, Move, Ruleset, Side } from './types';
import { getRuleset } from './rulesets';

export type Difficulty = 'easy' | 'medium' | 'hard';
export const DEPTH: Record<Difficulty, number> = { easy: 1, medium: 3, hard: 4 };

function evaluate(state: GameState, side: Side, size: number): number {
  let score = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      const advance = p.side === 'light' ? size - 1 - r : r;
      const v = (p.king ? 3.5 : 1) + (p.king ? 0 : advance * 0.04);
      score += p.side === side ? v : -v;
    }
  }
  return score;
}

function order(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => b.captures.length - a.captures.length);
}

function negamax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  rs: Ruleset,
  ply: number,
): number {
  const moves = getLegalMoves(state, rs);
  if (moves.length === 0) return -1000 + ply;
  if (state.sinceDrawProgress >= (rs.drawAfterNoCapture ?? Infinity)) return 0;
  if (depth === 0) return evaluate(state, state.turn, rs.size);
  let best = -Infinity;
  for (const m of order(moves)) {
    const child = applyMoveUnchecked(state, m, rs, false);
    const score = -negamax(child, depth - 1, -beta, -alpha, rs, ply + 1);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseMove(
  state: GameState,
  depth: number,
  rs: Ruleset = getRuleset(state.rulesetId),
): Move | null {
  const moves = getLegalMoves(state, rs);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];
  const scored = order(moves).map((m) => ({
    m,
    score: -negamax(applyMoveUnchecked(state, m, rs, false), depth - 1, -Infinity, Infinity, rs, 1),
  }));
  const best = Math.max(...scored.map((s) => s.score));
  const top = scored.filter((s) => s.score >= best - (depth <= 1 ? 0.5 : 0.0001));
  return top[Math.floor(Math.random() * top.length)].m;
}
