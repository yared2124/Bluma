import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, GoldButton, OutlineButton, Screen } from '../components/ui';
import { BoardView } from '../components/Board';
import {
  applyMove,
  countPieces,
  createInitialState,
  deserialize,
  getLegalMoves,
  samePos,
  serialize,
} from '../domain/engine';
import { DEPTH, chooseMove } from '../domain/ai';
import { getRuleset, INTERNATIONAL_DAMA } from '../domain/rulesets';
import { GameState, Move, Pos, Side } from '../domain/types';
import { deleteSetting, getSetting, recordTournamentResult, saveMatch, setSetting } from '../data/repo';
import { useApp } from '../store/useApp';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;
type Result = { winner: 'p1' | 'p2' | 'draw'; how: 'confirmed' | 'resigned' };

export function GameScreen({ route, navigation }: Props) {
  const p = route.params;
  const profile = useApp((s) => s.profile);
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - 32, 440);

  const [game, setGame] = useState<GameState>(() => createInitialState(INTERNATIONAL_DAMA));
  const [history, setHistory] = useState<GameState[]>([]);
  const [selected, setSelected] = useState<Pos | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const [thinking, setThinking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const startedAt = useRef(Date.now());
  const saved = useRef(false);

  const p1Name = p.tournament?.p1 ?? profile?.displayName ?? 'Player 1';
  const p2Name = p.tournament?.p2 ?? (p.mode === 'ai' ? 'Computer' : p.opponentName ?? 'Player 2');
  const isAi = p.mode === 'ai';
  const canUndo = p.mode === 'local' || p.mode === 'ai';
  const nameOf = (side: Side) => (side === 'light' ? p1Name : p2Name);

  // Restore an unfinished match.
  useEffect(() => {
    if (!p.resume) return;
    getSetting('unfinished_match').then((v) => {
      if (!v) return;
      try {
        setGame(deserialize(JSON.parse(v).state));
      } catch {
        deleteSetting('unfinished_match');
      }
    });
  }, [p.resume]);

  const legal = useMemo(() => getLegalMoves(game), [game]);
  const movable = useMemo(() => legal.map((m) => m.from), [legal]);
  const destinations = useMemo(
    () => (selected ? legal.filter((m) => samePos(m.from, selected)).map((m) => m.to) : []),
    [legal, selected],
  );
  const mustCapture = legal.some((m) => m.captures.length > 0);

  const persist = useCallback(
    (state: GameState) => {
      if (p.mode === 'tournament') return;
      if (state.status === 'ongoing')
        setSetting('unfinished_match', JSON.stringify({ mode: p.mode, difficulty: p.difficulty, state: serialize(state) }));
      else deleteSetting('unfinished_match');
    },
    [p.mode, p.difficulty],
  );

  const commit = useCallback(
    (move: Move) => {
      setHistory((h) => [...h, game]);
      const next = applyMove(game, move);
      setGame(next);
      setSelected(null);
      setHint(null);
      setNotice(null);
      persist(next);
    },
    [game, persist],
  );

  // Computer plays the dark side.
  useEffect(() => {
    if (!isAi || game.status !== 'ongoing' || game.turn !== 'dark') return;
    setThinking(true);
    const t = setTimeout(() => {
      const m = chooseMove(game, DEPTH[p.difficulty ?? 'medium']);
      if (m) commit(m);
      setThinking(false);
    }, 400);
    return () => clearTimeout(t);
  }, [game, isAi, p.difficulty, commit]);

  // Game over -> result.
  useEffect(() => {
    if (game.status === 'ongoing' || result) return;
    setResult({
      winner: game.status === 'draw' ? 'draw' : game.winner === 'light' ? 'p1' : 'p2',
      how: 'confirmed',
    });
  }, [game.status, game.winner, result]);

  // Save once when a result exists.
  useEffect(() => {
    if (!result || saved.current) return;
    saved.current = true;
    deleteSetting('unfinished_match');
    saveMatch({
      mode: p.mode,
      p1Id: p.tournament ? null : profile?.id ?? null,
      p1Name,
      p2Id: null,
      p2Name,
      winner: result.winner,
      resultStatus: result.how,
      moves: game.moveCount,
      startedAt: startedAt.current,
      endedAt: Date.now(),
      tournamentId: p.tournament?.id ?? null,
    }).catch(() => Alert.alert('Could not save', 'The match result could not be saved to this phone.'));
    if (p.tournament && result.winner !== 'draw') {
      recordTournamentResult(p.tournament.id, p.tournament.matchId, result.winner === 'p1' ? p1Name : p2Name);
    }
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  const onCell = (pos: Pos) => {
    if (game.status !== 'ongoing' || thinking || (isAi && game.turn === 'dark')) return;
    const piece = game.board[pos.row][pos.col];
    if (piece && piece.side === game.turn) {
      if (movable.some((m) => samePos(m, pos))) {
        setSelected(pos);
        setNotice(null);
      } else {
        setSelected(null);
        setNotice(mustCapture ? 'You must capture. Pick a piece that can jump.' : 'That piece cannot move.');
      }
      return;
    }
    if (selected) {
      const move = legal.find((m) => samePos(m.from, selected) && samePos(m.to, pos));
      if (move) return commit(move);
    }
    setSelected(null);
  };

  const undo = () => {
    if (!canUndo || thinking || history.length === 0 || game.status !== 'ongoing') return;
    if (isAi) {
      if (game.turn !== 'light' || history.length < 2) return;
      setGame(history[history.length - 2]);
      setHistory(history.slice(0, -2));
    } else {
      setGame(history[history.length - 1]);
      setHistory(history.slice(0, -1));
    }
    setSelected(null);
    setHint(null);
  };

  const showHint = () => {
    if (!canUndo || thinking || game.status !== 'ongoing' || (isAi && game.turn !== 'light')) return;
    setTimeout(() => setHint(chooseMove(game, 3)), 30);
  };

  const resign = () =>
    Alert.alert('Resign this game?', `${nameOf(game.turn)} will lose the match.`, [
      { text: 'Keep playing', style: 'cancel' },
      {
        text: 'Resign',
        style: 'destructive',
        onPress: () => {
          const loser = game.turn;
          setGame({ ...game, status: 'won', winner: loser === 'light' ? 'dark' : 'light' });
          setResult({ winner: loser === 'light' ? 'p2' : 'p1', how: 'resigned' });
        },
      },
    ]);

  const rematch = () => {
    setGame(createInitialState(INTERNATIONAL_DAMA));
    setHistory([]);
    setResult(null);
    setSelected(null);
    setHint(null);
    saved.current = false;
    startedAt.current = Date.now();
  };

  const leave = () =>
    p.mode === 'tournament' ? navigation.goBack() : navigation.navigate('Main');

  const turnLabel = game.status !== 'ongoing' ? 'Game over' : thinking ? 'Computer is thinking…' : `${nameOf(game.turn)}'s turn`;
  const light = countPieces(game, 'light').total;
  const dark = countPieces(game, 'dark').total;

  const title =
    !result ? '' : result.winner === 'draw' ? 'Draw' : `${result.winner === 'p1' ? p1Name : p2Name} wins`;

  return (
    <Screen>
      <View style={s.bar}>
        <Pressable onPress={() => navigation.goBack()} style={s.back} accessibilityLabel="Leave game" accessibilityRole="button">
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={font.muted}>
          {getRuleset(game.rulesetId).name} · Move {game.moveCount}
        </Text>
        <View style={s.back} />
      </View>

      <View style={s.players}>
        <PlayerChip name={p1Name} count={light} active={game.turn === 'light' && game.status === 'ongoing'} side="light" />
        <PlayerChip name={p2Name} count={dark} active={game.turn === 'dark' && game.status === 'ongoing'} side="dark" align="right" />
      </View>

      <View style={{ alignItems: 'center', marginTop: space.md }}>
        <BoardView
          board={game.board}
          size={boardSize}
          selected={selected}
          destinations={destinations}
          lastMove={game.lastMove}
          hint={hint}
          disabled={game.status !== 'ongoing'}
          onPress={onCell}
        />
      </View>

      <Text style={s.notice} accessibilityLiveRegion="polite">
        {notice ?? ' '}
      </Text>

      <View style={s.actions}>
        {canUndo && <Action icon="arrow-undo" label="Undo" onPress={undo} />}
        {canUndo && <Action icon="bulb" label="Hint" onPress={showHint} />}
        <Action icon="flag" label="Resign" onPress={resign} />
      </View>

      <View style={s.turn}>
        <Text style={s.turnText}>♛ {turnLabel}</Text>
      </View>

      <Modal visible={!!result} transparent animationType="fade">
        <View style={s.overlay}>
          <View style={s.dialog}>
            <Text style={{ fontSize: 40 }}>🏆</Text>
            <Text style={[font.title, { marginTop: space.sm }]}>{title}</Text>
            {result?.how === 'resigned' && <Text style={font.muted}>by resignation</Text>}
            {p.tournament && result?.winner === 'draw' && (
              <Text style={[font.muted, { textAlign: 'center', marginTop: space.sm }]}>
                A knockout match needs a winner. Play it again.
              </Text>
            )}
            <View style={{ width: '100%', marginTop: space.lg, gap: space.sm }}>
              {(!p.tournament || result?.winner === 'draw') && (
                <GoldButton title={p.tournament ? 'Replay match' : 'Rematch'} onPress={rematch} />
              )}
              <OutlineButton title={p.tournament ? 'Back to bracket' : 'Done'} onPress={leave} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function PlayerChip({ name, count, active, side, align }: { name: string; count: number; active: boolean; side: Side; align?: 'right' }) {
  return (
    <View style={[s.chip, active && s.chipOn, align === 'right' && { flexDirection: 'row-reverse' }]}>
      <Avatar name={name} size={36} avatarKey={side === 'light' ? 'a1' : 'a2'} />
      <View style={{ marginHorizontal: space.sm, alignItems: align === 'right' ? 'flex-end' : 'flex-start' }}>
        <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>
          {name}
        </Text>
        <Text style={font.muted}>{count} pieces</Text>
      </View>
    </View>
  );
}

function Action({ icon, label, onPress }: { icon: any; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={s.action}>
      <Ionicons name={icon} size={22} color={colors.goldLight} />
      <Text style={{ color: colors.text, marginTop: 2, fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.sm },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  players: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.lg, gap: space.sm },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  chipOn: { borderColor: colors.gold, backgroundColor: colors.goldFaint },
  notice: { color: colors.goldLight, textAlign: 'center', marginTop: space.sm, minHeight: 20 },
  actions: { flexDirection: 'row', justifyContent: 'space-around', marginTop: space.sm, paddingHorizontal: space.lg },
  action: { minWidth: 72, height: 56, alignItems: 'center', justifyContent: 'center' },
  turn: {
    marginTop: space.md,
    marginHorizontal: space.lg,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.emerald,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnText: { color: colors.goldLight, fontSize: 17, fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.goldBorder,
    padding: space.xl,
    alignItems: 'center',
  },
});
