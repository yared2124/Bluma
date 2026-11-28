import { Ruleset } from './types';

/**
 * DRAFT working rule set. NOT verified as Ethiopian Dama.
 * Replace the values below once the product owner supplies the real rules,
 * bump `version`, set `isApproved: true`, and update tests/golden positions.
 */
export const DRAFT_DAMA: Ruleset = {
  id: 'et-dama-draft',
  name: 'Dama (draft rules)',
  version: 1,
  isApproved: false,
  size: 8,
  startRows: { dark: [1, 2], light: [5, 6] },
  mandatoryCapture: true,
  majorityCapture: false,
  kingFlies: true,
  menCaptureBackward: false,
  drawAfterNoCapture: 60,
  explanation: [
    'Board: 8 x 8, every square is used. Each player starts with 16 pieces on their second and third rows.',
    'Men move one square forward or sideways (not diagonally, not backward).',
    'A capture jumps over an adjacent enemy piece, forward or sideways, onto the empty square behind it. Captures can chain.',
    'Capturing is mandatory.',
    'A man that reaches the far row becomes a king. A king moves and captures any distance in a straight line.',
    'You win when your opponent has no pieces or no legal move. After 60 moves without a capture the game is a draw.',
    'These rules are a DRAFT and are not yet confirmed as Ethiopian Dama.',
  ],
};

export const RULESETS: Record<string, Ruleset> = {
  [DRAFT_DAMA.id]: DRAFT_DAMA,
};

export function getRuleset(id: string): Ruleset {
  const rs = RULESETS[id];
  if (!rs) throw new Error(`UNKNOWN_RULESET:${id}`);
  return rs;
}
