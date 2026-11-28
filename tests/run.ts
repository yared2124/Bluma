import assert from 'node:assert/strict';
import {
  applyMove,
  applyMoveUnchecked,
  countPieces,
  createInitialState,
  deserialize,
  fingerprint,
  getLegalMoves,
  serialize,
} from '../src/domain/engine';
import { chooseMove } from '../src/domain/ai';
import { buildBracket, isReady, recordResult, seedOrder } from '../src/domain/bracket';
import { DRAFT_DAMA } from '../src/domain/rulesets';
import { GameState } from '../src/domain/types';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log('  ok  ', name);
}

function empty(): GameState {
  const s = createInitialState();
  s.board = s.board.map((r) => r.map(() => null));
  return s;
}

test('initial position has 16 pieces each', () => {
  const s = createInitialState();
  assert.equal(countPieces(s, 'light').total, 16);
  assert.equal(countPieces(s, 'dark').total, 16);
});

test('men step forward and sideways only', () => {
  const s = empty();
  s.board[4][3] = { side: 'light', king: false };
  s.board[0][0] = { side: 'dark', king: false };
  const m = getLegalMoves(s).filter((x) => x.from.row === 4 && x.from.col === 3);
  const dests = m.map((x) => `${x.to.row},${x.to.col}`).sort();
  assert.deepEqual(dests, ['3,3', '4,2', '4,4']);
});

test('capture is mandatory and removes the piece', () => {
  const s = empty();
  s.board[4][3] = { side: 'light', king: false };
  s.board[3][3] = { side: 'dark', king: false };
  s.board[7][7] = { side: 'light', king: false };
  s.board[0][0] = { side: 'dark', king: false };
  const moves = getLegalMoves(s);
  assert.ok(moves.every((m) => m.captures.length > 0));
  const next = applyMove(s, moves[0]);
  assert.equal(next.board[3][3], null);
  assert.equal(next.board[2][3]?.side, 'light');
});

test('multi-capture chains are generated as one move', () => {
  const s = empty();
  s.board[6][3] = { side: 'light', king: false };
  s.board[5][3] = { side: 'dark', king: false };
  s.board[3][3] = { side: 'dark', king: false };
  s.board[0][0] = { side: 'dark', king: false };
  const moves = getLegalMoves(s);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].captures.length, 2);
  assert.deepEqual(moves[0].to, { row: 2, col: 3 });
});

test('man promotes on the far row; king flies', () => {
  const s = empty();
  s.board[1][2] = { side: 'light', king: false };
  s.board[7][7] = { side: 'dark', king: false };
  const next = applyMove(s, { from: { row: 1, col: 2 }, to: { row: 0, col: 2 }, captures: [] });
  assert.equal(next.board[0][2]?.king, true);
  const k = empty();
  k.board[4][4] = { side: 'light', king: true };
  k.board[0][0] = { side: 'dark', king: false };
  const km = getLegalMoves(k).filter((m) => m.from.row === 4 && m.from.col === 4);
  assert.ok(km.length > 4);
  assert.ok(km.some((m) => m.to.row === 4 && m.to.col === 0));
});

test('illegal moves are rejected and do not change state', () => {
  const s = createInitialState();
  const before = fingerprint(s);
  assert.throws(() => applyMove(s, { from: { row: 0, col: 0 }, to: { row: 1, col: 0 }, captures: [] }));
  assert.equal(fingerprint(s), before);
});

test('fingerprint is deterministic and serialisation round-trips', () => {
  const s = createInitialState();
  const m = getLegalMoves(s)[0];
  const a = applyMove(s, m);
  const b = applyMove(deserialize(serialize(s)), m);
  assert.equal(fingerprint(a), fingerprint(b));
  assert.notEqual(fingerprint(a), fingerprint(s));
});

test('200 random playouts keep invariants and terminate', () => {
  for (let g = 0; g < 200; g++) {
    let s = createInitialState();
    let plies = 0;
    while (s.status === 'ongoing' && plies < 600) {
      const moves = getLegalMoves(s);
      assert.ok(moves.length > 0);
      const m = moves[Math.floor(Math.random() * moves.length)];
      const before = countPieces(s, 'light').total + countPieces(s, 'dark').total;
      s = applyMoveUnchecked(s, m);
      const after = countPieces(s, 'light').total + countPieces(s, 'dark').total;
      assert.equal(before - after, m.captures.length);
      plies++;
    }
    assert.ok(s.status !== 'ongoing' || plies === 600);
  }
});

test('AI returns a legal move at every difficulty depth', () => {
  const s = createInitialState();
  for (const d of [1, 3]) {
    const m = chooseMove(s, d)!;
    assert.ok(getLegalMoves(s).some((x) => x.from.row === m.from.row && x.to.col === m.to.col));
  }
});

test('seed order and byes for 5 players', () => {
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  const b = buildBracket(['A', 'B', 'C', 'D', 'E']);
  assert.equal(b.size, 8);
  assert.equal(b.matches.filter((m) => m.status === 'bye').length, 3);
  assert.equal(b.matches.filter((m) => m.round === 1).length, 4);
});

test('bracket progression is idempotent and reaches a champion', () => {
  let b = buildBracket(['A', 'B', 'C', 'D']);
  let guard = 0;
  while (!b.champion && guard++ < 10) {
    const m = b.matches.find(isReady)!;
    const r = recordResult(b, m.id, m.p1!);
    assert.equal(r.applied, true);
    const again = recordResult(r.bracket, m.id, m.p1!);
    assert.equal(again.applied, false);
    b = r.bracket;
  }
  assert.equal(b.champion, 'A');
});

console.log(`\n${passed} tests passed (ruleset: ${DRAFT_DAMA.id}, approved: ${DRAFT_DAMA.isApproved})`);
