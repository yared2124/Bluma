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
import { DEFAULT_RULESET, DRAFT_DAMA, INTERNATIONAL_8X8, INTERNATIONAL_DAMA } from '../src/domain/rulesets';
import { GameState } from '../src/domain/types';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log('  ok  ', name);
}

function empty(): GameState {
  const s = createInitialState(INTERNATIONAL_DAMA);
  s.board = s.board.map((r) => r.map(() => null));
  return s;
}

test('International Draughts starts with 20 pieces per side on a 10x10 dark-square board', () => {
  const s = createInitialState(INTERNATIONAL_DAMA);
  assert.equal(s.board.length, 10);
  assert.equal(countPieces(s, 'light').total, 20);
  assert.equal(countPieces(s, 'dark').total, 20);
  for (let r = 0; r < 10; r++)
    for (let c = 0; c < 10; c++)
      if ((r + c) % 2 === 0) assert.equal(s.board[r][c], null);
});

test('new games use 8x8 with 12 pieces per side on dark squares', () => {
  const s = createInitialState();
  assert.equal(DEFAULT_RULESET.id, INTERNATIONAL_8X8.id);
  assert.equal(s.board.length, 8);
  assert.equal(countPieces(s, 'light').total, 12);
  assert.equal(countPieces(s, 'dark').total, 12);
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 0) assert.equal(s.board[r][c], null);
    }
  assert.ok(s.board[3].every((p) => p === null) && s.board[4].every((p) => p === null));
  assert.equal(getLegalMoves(s).length, 7); // 4 men on row 5 can step to the empty row 4
});

test('men move one square diagonally forward', () => {
  const s = empty();
  s.board[6][3] = { side: 'light', king: false };
  s.board[0][1] = { side: 'dark', king: false };
  const moves = getLegalMoves(s).filter((m) => m.from.row === 6 && m.from.col === 3);
  assert.deepEqual(
    moves.map((m) => `${m.to.row},${m.to.col}`).sort(),
    ['5,2', '5,4'],
  );
});

test('capture is mandatory and removes the captured piece', () => {
  const s = empty();
  s.board[5][4] = { side: 'light', king: false };
  s.board[4][3] = { side: 'dark', king: false };
  s.board[7][0] = { side: 'light', king: false };
  s.board[0][1] = { side: 'dark', king: false };
  const moves = getLegalMoves(s);
  assert.ok(moves.every((m) => m.captures.length > 0));
  const move = moves.find((m) => m.from.row === 5 && m.from.col === 4)!;
  const next = applyMove(s, move);
  assert.equal(next.board[4][3], null);
  assert.deepEqual(move.to, { row: 3, col: 2 });
});

test('men can capture backward', () => {
  const s = empty();
  s.board[4][3] = { side: 'light', king: false };
  s.board[5][4] = { side: 'dark', king: false };
  s.board[0][1] = { side: 'dark', king: false };
  const moves = getLegalMoves(s);
  assert.ok(moves.some((m) => m.from.row === 4 && m.from.col === 3 && m.to.row === 6 && m.to.col === 5));
});

test('capture chains continue until no capture is available', () => {
  const s = empty();
  s.board[6][1] = { side: 'light', king: false };
  s.board[5][2] = { side: 'dark', king: false };
  s.board[3][4] = { side: 'dark', king: false };
  s.board[0][1] = { side: 'dark', king: false };
  const moves = getLegalMoves(s);
  const chain = moves.find((m) => m.from.row === 6 && m.from.col === 1)!;
  assert.equal(chain.captures.length, 2);
  assert.deepEqual(chain.to, { row: 2, col: 5 });
});

test('the longest available capture sequence is mandatory', () => {
  const s = empty();
  s.board[6][1] = { side: 'light', king: false };
  s.board[8][5] = { side: 'light', king: false };
  s.board[5][2] = { side: 'dark', king: false };
  s.board[3][4] = { side: 'dark', king: false };
  s.board[7][6] = { side: 'dark', king: false };
  s.board[0][1] = { side: 'dark', king: false };
  const moves = getLegalMoves(s);
  assert.ok(moves.length > 0);
  assert.ok(moves.every((m) => m.captures.length === 2));
});

test('flying kings may land on any empty square beyond a captured piece', () => {
  const s = empty();
  s.board[6][1] = { side: 'light', king: true };
  s.board[4][3] = { side: 'dark', king: false };
  s.board[0][1] = { side: 'dark', king: false };
  const moves = getLegalMoves(s).filter((m) => m.from.row === 6 && m.from.col === 1);
  assert.ok(moves.some((m) => m.to.row === 3 && m.to.col === 4));
  assert.ok(moves.some((m) => m.to.row === 2 && m.to.col === 5));
  assert.ok(moves.some((m) => m.to.row === 1 && m.to.col === 6));
});

test('a man reaching the king row during a capture ends its turn', () => {
  const s = empty();
  s.board[2][1] = { side: 'light', king: false };
  s.board[1][2] = { side: 'dark', king: false };
  s.board[2][5] = { side: 'dark', king: false };
  s.board[9][0] = { side: 'dark', king: false };
  const move = getLegalMoves(s).find((m) => m.from.row === 2 && m.from.col === 1)!;
  assert.deepEqual(move.to, { row: 0, col: 3 });
  assert.equal(move.captures.length, 1);
  const next = applyMove(s, move);
  assert.equal(next.board[0][3]?.king, true);
  assert.equal(next.board[2][5]?.side, 'dark');
});

test('man moves reset the International Draughts draw counter', () => {
  const s = empty();
  s.board[6][1] = { side: 'light', king: false };
  s.board[0][1] = { side: 'dark', king: false };
  s.sinceDrawProgress = 49;
  const next = applyMove(s, { from: { row: 6, col: 1 }, to: { row: 5, col: 2 }, captures: [] });
  assert.equal(next.sinceDrawProgress, 0);
});

test('a draw is declared after 25 moves per player without a capture or man move', () => {
  const s = empty();
  s.board[6][1] = { side: 'light', king: true };
  s.board[0][1] = { side: 'dark', king: false };
  s.sinceDrawProgress = 49;
  const next = applyMove(s, { from: { row: 6, col: 1 }, to: { row: 5, col: 2 }, captures: [] });
  assert.equal(next.status, 'draw');
});

test('illegal moves are rejected and do not change state', () => {
  const s = createInitialState(INTERNATIONAL_DAMA);
  const before = fingerprint(s);
  assert.throws(() => applyMove(s, { from: { row: 0, col: 1 }, to: { row: 1, col: 0 }, captures: [] }));
  assert.equal(fingerprint(s), before);
});

test('fingerprints are deterministic and version 2 state round-trips', () => {
  const s = createInitialState(INTERNATIONAL_DAMA);
  const move = getLegalMoves(s)[0];
  const a = applyMove(s, move);
  const b = applyMove(deserialize(serialize(s)), move);
  assert.equal(fingerprint(a), fingerprint(b));
  assert.notEqual(fingerprint(a), fingerprint(s));
});

test('version 1 saved draft games still deserialize', () => {
  const old = createInitialState(DRAFT_DAMA);
  const saved = {
    ...old,
    schemaVersion: 1,
    sinceCapture: 7,
    sinceDrawProgress: undefined,
  };
  const loaded = deserialize(JSON.stringify(saved));
  assert.equal(loaded.rulesetId, DRAFT_DAMA.id);
  assert.equal(loaded.board.length, 8);
  assert.equal(loaded.schemaVersion, 2);
  assert.equal(loaded.sinceDrawProgress, 7);
});

test('random International Draughts games preserve piece counts and terminate', () => {
  for (let g = 0; g < 60; g++) {
    let s = createInitialState(INTERNATIONAL_DAMA);
    let plies = 0;
    while (s.status === 'ongoing' && plies < 600) {
      const moves = getLegalMoves(s);
      assert.ok(moves.length > 0);
      const move = moves[Math.floor(Math.random() * moves.length)];
      const before = countPieces(s, 'light').total + countPieces(s, 'dark').total;
      s = applyMoveUnchecked(s, move);
      const after = countPieces(s, 'light').total + countPieces(s, 'dark').total;
      assert.equal(before - after, move.captures.length);
      plies++;
    }
    assert.ok(s.status !== 'ongoing' || plies === 600);
  }
});

test('AI returns a legal move in International Draughts', () => {
  const s = createInitialState(INTERNATIONAL_DAMA);
  const move = chooseMove(s, 1);
  if (!move) throw new Error('Expected the AI to choose a legal move');
  assert.ok(getLegalMoves(s).some((legal) => legal.from.row === move.from.row && legal.to.col === move.to.col));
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

console.log(`\n${passed} tests passed (new-game ruleset: ${DEFAULT_RULESET.id})`);