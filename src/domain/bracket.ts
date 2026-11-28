export interface BracketMatch {
  id: string;
  round: number; // 1-based
  index: number; // position within the round
  p1: string | null;
  p2: string | null;
  winner: string | null;
  status: 'pending' | 'bye' | 'done';
}

export interface Bracket {
  size: number;
  rounds: number;
  matches: BracketMatch[];
  champion: string | null;
}

/** Standard seeding order, e.g. 8 -> [1,8,4,5,2,7,3,6]. */
export function seedOrder(n: number): number[] {
  if (n === 1) return [1];
  return seedOrder(n / 2).flatMap((s) => [s, n + 1 - s]);
}

export function validateParticipants(names: string[]): string | null {
  const clean = names.map((n) => n.trim());
  if (clean.some((n) => !n)) return 'Names cannot be blank.';
  if (clean.length < 2) return 'Add at least 2 players.';
  if (clean.length > 32) return 'A tournament can have at most 32 players.';
  if (new Set(clean.map((n) => n.toLowerCase())).size !== clean.length)
    return 'Each player name must be unique.';
  return null;
}

function settle(b: Bracket, matchId: string, winner: string, status: 'bye' | 'done'): Bracket {
  const matches = b.matches.map((m) => ({ ...m }));
  const m = matches.find((x) => x.id === matchId)!;
  m.winner = winner;
  m.status = status;
  let champion = b.champion;
  if (m.round === b.rounds) {
    champion = winner;
  } else {
    const next = matches.find((x) => x.round === m.round + 1 && x.index === Math.floor(m.index / 2))!;
    if (m.index % 2 === 0) next.p1 = winner;
    else next.p2 = winner;
  }
  return { ...b, matches, champion };
}

/** Deterministic single-elimination bracket. Entry order is seed order. */
export function buildBracket(names: string[]): Bracket {
  const err = validateParticipants(names);
  if (err) throw new Error(err);
  const clean = names.map((n) => n.trim());
  const n = clean.length;
  const size = 2 ** Math.ceil(Math.log2(n));
  const rounds = Math.log2(size);
  const slots = seedOrder(size).map((seed) => (seed <= n ? clean[seed - 1] : null));

  const matches: BracketMatch[] = [];
  for (let round = 1; round <= rounds; round++) {
    const count = size / 2 ** round;
    for (let index = 0; index < count; index++) {
      matches.push({
        id: `r${round}m${index}`,
        round,
        index,
        p1: round === 1 ? slots[index * 2] : null,
        p2: round === 1 ? slots[index * 2 + 1] : null,
        winner: null,
        status: 'pending',
      });
    }
  }
  let bracket: Bracket = { size, rounds, matches, champion: null };
  for (const m of bracket.matches.filter((x) => x.round === 1)) {
    if ((m.p1 === null) !== (m.p2 === null)) {
      bracket = settle(bracket, m.id, (m.p1 ?? m.p2) as string, 'bye');
    }
  }
  return bracket;
}

export const isReady = (m: BracketMatch) => m.status === 'pending' && !!m.p1 && !!m.p2;

/** Idempotent: recording the same match twice changes nothing the second time. */
export function recordResult(
  b: Bracket,
  matchId: string,
  winner: string,
): { bracket: Bracket; applied: boolean } {
  const m = b.matches.find((x) => x.id === matchId);
  if (!m || !isReady(m)) return { bracket: b, applied: false };
  if (winner !== m.p1 && winner !== m.p2) return { bracket: b, applied: false };
  return { bracket: settle(b, matchId, winner, 'done'), applied: true };
}

export function roundName(round: number, rounds: number): string {
  const fromEnd = rounds - round;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semi-finals';
  if (fromEnd === 2) return 'Quarter-finals';
  return `Round ${round}`;
}
