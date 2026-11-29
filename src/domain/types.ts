export type Side = 'light' | 'dark';

export interface Pos {
  row: number;
  col: number;
}

export interface Piece {
  side: Side;
  king: boolean;
}

export type Cell = Piece | null;
export type Board = Cell[][];

/** A complete turn: one step, or a full capture chain. */
export interface Move {
  from: Pos;
  to: Pos;
  captures: Pos[];
}

export type GameStatus = 'ongoing' | 'won' | 'draw';

export interface GameState {
  schemaVersion: 2;
  rulesetId: string;
  rulesetVersion: number;
  board: Board;
  turn: Side;
  moveCount: number;
  /** Plies since the last capture or other draw-rule progress. */
  sinceDrawProgress: number;
  status: GameStatus;
  winner: Side | null;
  lastMove: Move | null;
}

/**
 * Everything the engine needs to know about a rule set.
 */
export interface Ruleset {
  id: string;
  name: string;
  version: number;
  /** false until the product owner signs off the rules and golden tests. */
  isApproved: boolean;
  size: number;
  movement: 'orthogonal' | 'diagonal';
  playableSquares: 'all' | 'dark';
  startRows: { dark: number[]; light: number[] };
  mandatoryCapture: boolean;
  /** If true, the player must choose a capture chain with the most captures. */
  majorityCapture: boolean;
  kingFlies: boolean;
  menCaptureBackward: boolean;
  stopCaptureOnPromotion: boolean;
  resetDrawCounterOnManMove: boolean;
  /** Draw after this many plies without capture or other rule-defined progress. */
  drawAfterNoCapture: number | null;
  explanation: string[];
}
