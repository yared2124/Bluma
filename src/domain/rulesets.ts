import { Ruleset } from './types';

/** 10 x 10 board, 20 pieces each. No longer used for new games; kept for old saves and tests. */
export const INTERNATIONAL_DAMA: Ruleset = {
  id: 'international-draughts',
  name: 'International Draughts',
  version: 1,
  isApproved: true,
  size: 10,
  movement: 'diagonal',
  playableSquares: 'dark',
  startRows: { dark: [0, 1, 2, 3], light: [6, 7, 8, 9] },
  mandatoryCapture: true,
  majorityCapture: true,
  kingFlies: true,
  menCaptureBackward: true,
  stopCaptureOnPromotion: true,
  resetDrawCounterOnManMove: true,
  drawAfterNoCapture: 50,
  explanation: [
    'Board: 10 × 10; only the dark squares are used. Each player starts with 20 pieces on the four rows nearest them.',
    'Men move one square diagonally forward and capture diagonally forward or backward.',
    'Kings move and capture diagonally over any distance, landing on any empty square beyond the captured piece.',
    'Capturing is mandatory, and you must choose a sequence that captures the greatest number of pieces.',
    'If a man reaches the far row during a capture, it becomes a king and its turn ends immediately.',
    'A player wins when the opponent has no pieces or legal moves. A draw is declared after 25 moves by each player without a capture or man move.',
  ],
};

/** 8 x 8 board, 12 pieces each (international rules on the small board). Used for every new game. */
export const INTERNATIONAL_8X8: Ruleset = {
  id: 'international-draughts-8x8',
  name: 'International Draughts 8x8',
  version: 1,
  isApproved: true,
  size: 8,
  movement: 'diagonal',
  playableSquares: 'dark',
  startRows: { dark: [0, 1, 2], light: [5, 6, 7] },
  mandatoryCapture: true,
  majorityCapture: true,
  kingFlies: true,
  menCaptureBackward: true,
  stopCaptureOnPromotion: true,
  resetDrawCounterOnManMove: true,
  drawAfterNoCapture: 50,
  explanation: [
    'Board: 8 x 8; only the dark squares are used. Each player starts with 12 pieces on the three rows nearest them.',
    'Men move one square diagonally forward and capture diagonally forward or backward.',
    'Kings move and capture diagonally over any distance, landing on any empty square beyond the captured piece.',
    'Capturing is mandatory, and you must choose a sequence that captures the greatest number of pieces.',
    'If a man reaches the far row during a capture, it becomes a king and its turn ends immediately.',
    'A player wins when the opponent has no pieces or legal moves. A draw is declared after 25 moves by each player without a capture or man move.',
  ],
};

/** The rule set used for every new game. Change this one line to switch rules. */
export const DEFAULT_RULESET = INTERNATIONAL_8X8;

// Keep the original rules available only to restore unfinished games saved by older versions.
export const DRAFT_DAMA: Ruleset = {
  id: 'et-dama-draft',
  name: 'Dama (draft rules)',
  version: 1,
  isApproved: false,
  size: 8,
  movement: 'orthogonal',
  playableSquares: 'all',
  startRows: { dark: [1, 2], light: [5, 6] },
  mandatoryCapture: true,
  majorityCapture: false,
  kingFlies: true,
  menCaptureBackward: false,
  stopCaptureOnPromotion: false,
  resetDrawCounterOnManMove: false,
  drawAfterNoCapture: 60,
  explanation: [
    'Board: 8 x 8, every square is used. Each player starts with 16 pieces on their second and third rows.',
    'Men move one square forward or sideways (not diagonally, not backward).',
    'A capture jumps over an adjacent enemy piece, forward or sideways, onto the empty square behind it. Captures can chain.',
    'Capturing is mandatory.',
    'A man that reaches the far row becomes a king. A king moves and captures any distance in a straight line.',
    'You win when your opponent has no pieces or no legal move. After 60 moves without a capture the game is a draw.',
    'These rules are retained only for unfinished games saved by an earlier version.',
  ],
};

export const RULESETS: Record<string, Ruleset> = {
  [INTERNATIONAL_8X8.id]: INTERNATIONAL_8X8,
  [INTERNATIONAL_DAMA.id]: INTERNATIONAL_DAMA,
  [DRAFT_DAMA.id]: DRAFT_DAMA,
};

export function getRuleset(id: string): Ruleset {
  const rs = RULESETS[id];
  if (!rs) throw new Error(`UNKNOWN_RULESET:${id}`);
  return rs;
}
