import { getDb } from './db';
import { Bracket, buildBracket, recordResult } from '../domain/bracket';
import { DEFAULT_RULESET } from '../domain/rulesets';

// IDs are only used to identify records in the local database; avoid requiring
// a native crypto module so the app can also start in Expo Go.
export const uid = () => {
  const random = Math.random().toString(36).slice(2);
  return `${Date.now().toString(36)}-${random}-${Math.random().toString(36).slice(2)}`;
};

// ---------- profiles ----------
export interface Profile {
  id: string;
  displayName: string;
  avatarKey: string;
  createdAt: number;
  isActive: boolean;
}

const mapProfile = (r: any): Profile => ({
  id: r.id,
  displayName: r.display_name,
  avatarKey: r.avatar_key ?? 'a1',
  createdAt: r.created_at,
  isActive: !!r.is_active,
});

export function validateName(name: string): string | null {
  const n = name.trim();
  if (n.length < 2) return 'Enter a name with at least 2 characters.';
  if (n.length > 20) return 'Use 20 characters or fewer.';
  return null;
}

export async function listProfiles(): Promise<Profile[]> {
  const db = await getDb();
  return (await db.getAllAsync('SELECT * FROM profiles ORDER BY created_at')).map(mapProfile);
}

export async function getActiveProfile(): Promise<Profile | null> {
  const db = await getDb();
  const r = await db.getFirstAsync('SELECT * FROM profiles WHERE is_active = 1');
  return r ? mapProfile(r) : null;
}

export async function setActiveProfile(id: string) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE profiles SET is_active = 0');
    await db.runAsync('UPDATE profiles SET is_active = 1 WHERE id = ?', id);
  });
}

export async function createProfile(name: string, avatarKey: string): Promise<Profile> {
  const err = validateName(name);
  if (err) throw new Error(err);
  const db = await getDb();
  const id = uid();
  await db.runAsync(
    'INSERT INTO profiles (id, display_name, avatar_key, created_at, is_active) VALUES (?, ?, ?, ?, 0)',
    id,
    name.trim(),
    avatarKey,
    Date.now(),
  );
  await setActiveProfile(id);
  return (await getActiveProfile())!;
}

export async function renameProfile(id: string, name: string) {
  const err = validateName(name);
  if (err) throw new Error(err);
  const db = await getDb();
  await db.runAsync('UPDATE profiles SET display_name = ? WHERE id = ?', name.trim(), id);
}

/** Match history keeps its own name snapshots, so deleting a profile never corrupts history. */
export async function deleteProfile(id: string) {
  const db = await getDb();
  await db.runAsync('DELETE FROM profiles WHERE id = ?', id);
}

// ---------- matches ----------
export interface MatchRecord {
  id: string;
  mode: string;
  p1Id: string | null;
  p1Name: string;
  p2Id: string | null;
  p2Name: string;
  winner: 'p1' | 'p2' | 'draw';
  resultStatus: string;
  moves: number;
  startedAt: number;
  endedAt: number;
  tournamentId: string | null;
}

const mapMatch = (r: any): MatchRecord => ({
  id: r.id,
  mode: r.mode,
  p1Id: r.p1_id,
  p1Name: r.p1_name,
  p2Id: r.p2_id,
  p2Name: r.p2_name,
  winner: r.winner,
  resultStatus: r.result_status,
  moves: r.moves,
  startedAt: r.started_at,
  endedAt: r.ended_at,
  tournamentId: r.tournament_id,
});

export async function saveMatch(m: Omit<MatchRecord, 'id'>) {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO matches (id, mode, ruleset_id, ruleset_version, p1_id, p1_name, p2_id, p2_name, winner,
      result_status, moves, started_at, ended_at, tournament_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    uid(),
    m.mode,
    DEFAULT_RULESET.id,
    DEFAULT_RULESET.version,
    m.p1Id,
    m.p1Name,
    m.p2Id,
    m.p2Name,
    m.winner,
    m.resultStatus,
    m.moves,
    m.startedAt,
    m.endedAt,
    m.tournamentId,
  );
}

export async function listMatches(limit = 100, profileId?: string): Promise<MatchRecord[]> {
  const db = await getDb();
  const rows = profileId
    ? await db.getAllAsync(
        'SELECT * FROM matches WHERE p1_id = ? OR p2_id = ? ORDER BY ended_at DESC LIMIT ?',
        profileId,
        profileId,
        limit,
      )
    : await db.getAllAsync('SELECT * FROM matches ORDER BY ended_at DESC LIMIT ?', limit);
  return rows.map(mapMatch);
}

// ---------- stats & leaderboard (device-local only) ----------
export interface LeaderRow {
  playerId: string;
  name: string;
  games: number;
  wins: number;
  draws: number;
  points: number; // 3 per win, 1 per draw
}

export type Period = 'all' | 'month' | 'week';

export async function getLeaderboard(period: Period): Promise<LeaderRow[]> {
  const db = await getDb();
  const day = 86400000;
  const since = period === 'week' ? Date.now() - 7 * day : period === 'month' ? Date.now() - 30 * day : 0;
  const rows = await db.getAllAsync<any>(
    `SELECT pid, pname, COUNT(*) AS games, SUM(win) AS wins, SUM(draw) AS draws FROM (
       SELECT p1_id AS pid, p1_name AS pname, (winner='p1') AS win, (winner='draw') AS draw
         FROM matches WHERE p1_id IS NOT NULL AND ended_at >= ?
       UNION ALL
       SELECT p2_id, p2_name, (winner='p2'), (winner='draw')
         FROM matches WHERE p2_id IS NOT NULL AND ended_at >= ?
     ) GROUP BY pid`,
    since,
    since,
  );
  return rows
    .map((r) => ({
      playerId: r.pid as string,
      name: r.pname as string,
      games: r.games as number,
      wins: r.wins as number,
      draws: r.draws as number,
      points: (r.wins as number) * 3 + (r.draws as number),
    }))
    .sort((a, b) => b.points - a.points || b.wins - a.wins);
}

export async function getProfileStats(profileId: string) {
  const all = await getLeaderboard('all');
  const idx = all.findIndex((r) => r.playerId === profileId);
  const row = all[idx];
  return {
    games: row?.games ?? 0,
    wins: row?.wins ?? 0,
    winRate: row && row.games ? Math.round((row.wins / row.games) * 100) : 0,
    rank: idx >= 0 ? idx + 1 : null,
    points: row?.points ?? 0,
  };
}

// ---------- tournaments ----------
export interface TournamentRow {
  id: string;
  name: string;
  status: 'in_progress' | 'completed';
  bracket: Bracket;
  createdAt: number;
}

const mapTournament = (r: any): TournamentRow => ({
  id: r.id,
  name: r.name,
  status: r.status,
  bracket: JSON.parse(r.bracket_json),
  createdAt: r.created_at,
});

export async function createTournament(name: string, participants: string[]): Promise<string> {
  if (!name.trim()) throw new Error('Give the tournament a name.');
  const bracket = buildBracket(participants);
  const db = await getDb();
  const id = uid();
  await db.runAsync(
    `INSERT INTO tournaments (id, name, format, status, bracket_json, ruleset_id, ruleset_version, created_at)
     VALUES (?, ?, 'knockout', 'in_progress', ?, ?, ?, ?)`,
    id,
    name.trim(),
    JSON.stringify(bracket),
    DEFAULT_RULESET.id,
    DEFAULT_RULESET.version,
    Date.now(),
  );
  return id;
}

export async function listTournaments(): Promise<TournamentRow[]> {
  const db = await getDb();
  return (await db.getAllAsync('SELECT * FROM tournaments ORDER BY created_at DESC')).map(mapTournament);
}

export async function getTournament(id: string): Promise<TournamentRow | null> {
  const db = await getDb();
  const r = await db.getFirstAsync('SELECT * FROM tournaments WHERE id = ?', id);
  return r ? mapTournament(r) : null;
}

/** Transactional and idempotent: recording the same match twice returns false the second time. */
export async function recordTournamentResult(id: string, matchId: string, winner: string): Promise<boolean> {
  const db = await getDb();
  let applied = false;
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<any>('SELECT * FROM tournaments WHERE id = ?', id);
    if (!row) return;
    const res = recordResult(JSON.parse(row.bracket_json), matchId, winner);
    if (!res.applied) return;
    await db.runAsync(
      'UPDATE tournaments SET bracket_json = ?, status = ? WHERE id = ?',
      JSON.stringify(res.bracket),
      res.bracket.champion ? 'completed' : 'in_progress',
      id,
    );
    applied = true;
  });
  return applied;
}

// ---------- settings ----------
export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', key);
  return r?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
    key,
    value,
    Date.now(),
  );
}

export async function deleteSetting(key: string) {
  const db = await getDb();
  await db.runAsync('DELETE FROM app_settings WHERE key = ?', key);
}

export async function exportAll(): Promise<string> {
  const db = await getDb();
  const [profiles, matches, tournaments] = await Promise.all([
    db.getAllAsync('SELECT * FROM profiles'),
    db.getAllAsync('SELECT * FROM matches'),
    db.getAllAsync('SELECT * FROM tournaments'),
  ]);
  return JSON.stringify({ app: 'bluma', exportVersion: 1, exportedAt: Date.now(), profiles, matches, tournaments }, null, 2);
}
