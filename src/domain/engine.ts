import { Board, GameState, Move, Piece, Pos, Ruleset, Side } from './types';
import { INTERNATIONAL_DAMA, getRuleset } from './rulesets';

const other = (s: Side): Side => (s === 'light' ? 'dark' : 'light');
const forward = (s: Side) => (s === 'light' ? -1 : 1);

export const samePos = (a: Pos, b: Pos) => a.row === b.row && a.col === b.col;

function inBounds(rs: Ruleset, r: number, c: number) {
  return r >= 0 && c >= 0 && r < rs.size && c < rs.size;
}

function cloneBoard(b: Board): Board {
  return b.map((row) => row.map((p) => (p ? { ...p } : null)));
}

function isPlayable(rs: Ruleset, r: number, c: number) {
  return rs.playableSquares === 'all' || (r + c) % 2 === 1;
}

function directions(rs: Ruleset): [number, number][] {
  return rs.movement === 'diagonal'
    ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
    : [[1, 0], [-1, 0], [0, 1], [0, -1]];
}

export function createInitialState(rs: Ruleset = INTERNATIONAL_DAMA): GameState {
  const board: Board = Array.from({ length: rs.size }, () => Array(rs.size).fill(null));
  for (const row of rs.startRows.dark)
    for (let c = 0; c < rs.size; c++)
      if (isPlayable(rs, row, c)) board[row][c] = { side: 'dark', king: false };
  for (const row of rs.startRows.light)
    for (let c = 0; c < rs.size; c++)
      if (isPlayable(rs, row, c)) board[row][c] = { side: 'light', king: false };
  return {
    schemaVersion: 2,
    rulesetId: rs.id,
    rulesetVersion: rs.version,
    board,
    turn: 'light',
    moveCount: 0,
    sinceDrawProgress: 0,
    status: 'ongoing',
    winner: null,
    lastMove: null,
  };
}

function captureDirs(piece: Piece, rs: Ruleset): [number, number][] {
  const all = directions(rs);
  if (piece.king || rs.menCaptureBackward) return all;
  const f = forward(piece.side);
  return all.filter(([dr, dc]) => dr === f || (rs.movement === 'orthogonal' && dc !== 0));
}

/** Complete capture chains for one piece. `board` has the moving piece already lifted off. */
function chains(
  board: Board,
  pos: Pos,
  piece: Piece,
  rs: Ruleset,
  captured: Pos[],
  origin: Pos,
): Move[] {
  const out: Move[] = [];
  for (const [dr, dc] of captureDirs(piece, rs)) {
    let r = pos.row + dr;
    let c = pos.col + dc;
    if (piece.king && rs.kingFlies) {
      while (inBounds(rs, r, c) && !board[r][c]) {
        r += dr;
        c += dc;
      }
    }
    if (!inBounds(rs, r, c)) continue;
    const target = board[r][c];
    if (!target || target.side === piece.side) continue;

    const landings: Pos[] = [];
    let lr = r + dr;
    let lc = c + dc;
    while (inBounds(rs, lr, lc) && !board[lr][lc]) {
      landings.push({ row: lr, col: lc });
      if (!(piece.king && rs.kingFlies)) break;
      lr += dr;
      lc += dc;
    }
    for (const landing of landings) {
      const next = cloneBoard(board);
      next[r][c] = null;
      const caps = [...captured, { row: r, col: c }];
      const promotionRow = piece.side === 'light' ? 0 : rs.size - 1;
      if (rs.stopCaptureOnPromotion && !piece.king && landing.row === promotionRow) {
        out.push({ from: origin, to: landing, captures: caps });
        continue;
      }
      const sub = chains(next, landing, piece, rs, caps, origin);
      if (sub.length) out.push(...sub);
      else out.push({ from: origin, to: landing, captures: caps });
    }
  }
  return out;
}

function simpleMoves(board: Board, pos: Pos, piece: Piece, rs: Ruleset): Move[] {
  const out: Move[] = [];
  const all = directions(rs);
  const f = forward(piece.side);
  const dirs = piece.king
    ? all
    : all.filter(([dr, dc]) => dr === f || (rs.movement === 'orthogonal' && dc !== 0));
  for (const [dr, dc] of dirs) {
    let r = pos.row + dr;
    let c = pos.col + dc;
    while (inBounds(rs, r, c) && !board[r][c]) {
      out.push({ from: pos, to: { row: r, col: c }, captures: [] });
      if (!(piece.king && rs.kingFlies)) break;
      r += dr;
      c += dc;
    }
  }
  return out;
}

const moveKey = (m: Move) =>
  `${m.from.row},${m.from.col}>${m.to.row},${m.to.col}|` +
  m.captures
    .map((p) => `${p.row},${p.col}`)
    .sort()
    .join(';');

export function getLegalMoves(state: GameState, rs: Ruleset = getRuleset(state.rulesetId)): Move[] {
  if (state.status !== 'ongoing') return [];
  const captures: Move[] = [];
  const steps: Move[] = [];
  for (let r = 0; r < rs.size; r++) {
    for (let c = 0; c < rs.size; c++) {
      const piece = state.board[r][c];
      if (!piece || piece.side !== state.turn) continue;
      const pos = { row: r, col: c };
      const lifted = cloneBoard(state.board);
      lifted[r][c] = null;
      captures.push(...chains(lifted, pos, piece, rs, [], pos));
      steps.push(...simpleMoves(state.board, pos, piece, rs));
    }
  }
  const seen = new Set<string>();
  const uniq = (list: Move[]) =>
    list.filter((m) => {
      const k = moveKey(m);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  let caps = uniq(captures);
  if (caps.length && rs.majorityCapture) {
    const max = Math.max(...caps.map((m) => m.captures.length));
    caps = caps.filter((m) => m.captures.length === max);
  }
  if (rs.mandatoryCapture && caps.length) return caps;
  return [...caps, ...uniq(steps)];
}

/** Applies a move without checking legality. Used by the AI and by applyMove. */
export function applyMoveUnchecked(
  state: GameState,
  move: Move,
  rs: Ruleset = getRuleset(state.rulesetId),
  evaluate = true,
): GameState {
  const board = cloneBoard(state.board);
  const piece = board[move.from.row][move.from.col]!;
  board[move.from.row][move.from.col] = null;
  for (const c of move.captures) board[c.row][c.col] = null;
  const promoRow = piece.side === 'light' ? 0 : rs.size - 1;
  const promoted = piece.king || move.to.row === promoRow;
  board[move.to.row][move.to.col] = { side: piece.side, king: promoted };

  const next: GameState = {
    ...state,
    board,
    turn: other(state.turn),
    moveCount: state.moveCount + 1,
    sinceDrawProgress:
      move.captures.length || (rs.resetDrawCounterOnManMove && !piece.king)
        ? 0
        : state.sinceDrawProgress + 1,
    lastMove: move,
  };
  if (evaluate) {
    if (getLegalMoves(next, rs).length === 0) {
      next.status = 'won';
      next.winner = state.turn;
    } else if (rs.drawAfterNoCapture !== null && next.sinceDrawProgress >= rs.drawAfterNoCapture) {
      next.status = 'draw';
    }
  }
  return next;
}

export function findLegalMove(state: GameState, from: Pos, to: Pos, captures?: Pos[]): Move | null {
  const wanted = captures ? moveKey({ from, to, captures }) : null;
  const candidates = getLegalMoves(state).filter(
    (m) => samePos(m.from, from) && samePos(m.to, to) && (!wanted || moveKey(m) === wanted),
  );
  return candidates[0] ?? null;
}

export function applyMove(state: GameState, move: Move): GameState {
  if (state.status !== 'ongoing') throw new Error('GAME_OVER');
  const legal = findLegalMove(state, move.from, move.to, move.captures);
  if (!legal) throw new Error('ILLEGAL_MOVE');
  return applyMoveUnchecked(state, legal);
}

export function countPieces(state: GameState, side: Side) {
  let men = 0;
  let kings = 0;
  for (const row of state.board)
    for (const p of row) if (p && p.side === side) (p.king ? kings++ : men++);
  return { men, kings, total: men + kings };
}

function encode(state: GameState): string {
  const rows = state.board.map((row) =>
    row.map((p) => (!p ? '.' : p.side === 'light' ? (p.king ? 'L' : 'l') : p.king ? 'D' : 'd')).join(''),
  );
  return `${state.rulesetId}@${state.rulesetVersion}|${state.turn}|${rows.join('/')}`;
}

/** Stable 32-bit FNV-1a fingerprint for consistency checks between devices. */
export function fingerprint(state: GameState): string {
  const s = encode(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(json: string): GameState {
  const s = JSON.parse(json) as Omit<GameState, 'schemaVersion' | 'sinceDrawProgress'> & {
    schemaVersion: number;
    sinceDrawProgress?: number;
    sinceCapture?: number;
  };
  if (
    (s.schemaVersion !== 1 && s.schemaVersion !== 2) ||
    !Array.isArray(s.board) ||
    !s.rulesetId
  )
    throw new Error('BAD_STATE');
  getRuleset(s.rulesetId);
  if (s.schemaVersion === 1) {
    if (typeof s.sinceCapture !== 'number') throw new Error('BAD_STATE');
    return {
      ...s,
      schemaVersion: 2,
      sinceDrawProgress: s.sinceCapture,
    };
  }
  if (typeof s.sinceDrawProgress !== 'number') throw new Error('BAD_STATE');
  return { ...s, schemaVersion: 2, sinceDrawProgress: s.sinceDrawProgress };
}
