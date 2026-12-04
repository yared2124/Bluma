import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BoardView } from './Board';
import { Card, GoldButton, OutlineButton } from './ui';
import { colors, font, radius, space } from '../theme/theme';
import { TournamentClient, ClientSnapshot } from '../tournament/client';
import { TournamentHub } from '../tournament/hub';
import { findLegalMove, getLegalMoves, samePos } from '../domain/engine';
import { roundName } from '../domain/bracket';
import { Pos } from '../domain/types';

const REASONS: Record<string, string> = {
  NAME_TAKEN: 'That name is already used in this tournament. Change your profile name or ask the organizer.',
  FULL: 'This tournament is full.',
  STARTED: 'This tournament has already started.',
  BAD_NAME: 'Your name is not valid.',
};

export function useClient(client: TournamentClient | null): ClientSnapshot | null {
  const [snap, setSnap] = useState<ClientSnapshot | null>(client ? client.snapshot() : null);
  useEffect(() => {
    if (!client) return setSnap(null);
    setSnap(client.snapshot());
    return client.subscribe(setSnap);
  }, [client]);
  return snap;
}

interface Props {
  client: TournamentClient;
  /** Set on the organizer's phone: shows the Start button. */
  hub?: TournamentHub;
  onExit: () => void;
}

export function BtTournamentView({ client, hub, onExit }: Props) {
  const snap = useClient(client)!;
  const { width } = useWindowDimensions();
  const size = Math.min(width - space.lg * 2 - 16, 380);
  const [selected, setSelected] = useState<Pos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const match = snap.match;

  const legal = useMemo(() => (match && match.status === 'playing' ? getLegalMoves(match.state) : []), [match?.state, match?.status]);
  const destinations = useMemo(() => (selected ? legal.filter((m) => samePos(m.from, selected)).map((m) => m.to) : []), [legal, selected]);
  const captureTargets = useMemo(() => (selected ? legal.filter((m) => samePos(m.from, selected)).flatMap((m) => m.captures) : []), [legal, selected]);

  useEffect(() => setSelected(null), [match?.state, match?.id]);

  const onPress = (p: Pos) => {
    if (!match || !snap.myTurn) return;
    if (selected && destinations.some((d) => samePos(d, p))) {
      const move = findLegalMove(match.state, selected, p);
      if (move) client.makeMove(move);
      return;
    }
    const piece = match.state.board[p.row][p.col];
    setSelected(piece && piece.side === match.side && legal.some((m) => samePos(m.from, p)) ? p : null);
  };

  if (snap.status === 'idle' || snap.status === 'joining') return <Center title="Joining…" body="Connecting to the organizer." />;
  if (snap.status === 'rejected')
    return (
      <Center title="Could not join" body={REASONS[snap.reason ?? ''] ?? 'The organizer did not accept you.'}>
        <GoldButton title="Back" onPress={onExit} />
      </Center>
    );
  if (snap.status === 'disconnected')
    return (
      <Center title="Connection lost" body="Go back and join the tournament again with the same name. You can continue your match if it is still within the waiting time.">
        <GoldButton title="Back" onPress={onExit} />
      </Center>
    );

  if (snap.status === 'lobby') {
    const names = hub ? hub.snapshot().players : snap.players.map((n) => ({ name: n, connected: true }));
    return (
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <Text style={font.title}>{snap.tournament || 'Tournament lobby'}</Text>
        <Text style={[font.muted, { marginTop: 4 }]}>
          {hub ? 'Ask players to open Tournaments, tap Join over Bluetooth, and pick this phone.' : 'Waiting for the organizer to start.'}
        </Text>
        <Card style={{ marginTop: space.lg }}>
          <Text style={s.label}>PLAYERS ({names.length})</Text>
          {names.map((p) => (
            <View key={p.name} style={s.row}>
              <View style={[s.dot, { backgroundColor: p.connected ? colors.success : colors.danger }]} />
              <Text style={font.body}>{p.name}</Text>
            </View>
          ))}
        </Card>
        {hub && (
          <>
            {error && <Text style={{ color: colors.danger, marginTop: space.md }}>{error}</Text>}
            <GoldButton title="Start tournament" disabled={names.length < 2} onPress={() => setError(hub.start())} style={{ marginTop: space.lg }} />
          </>
        )}
        <OutlineButton title="Leave" onPress={onExit} style={{ marginTop: space.md }} />
      </ScrollView>
    );
  }

  const bracket = snap.bracket;
  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl * 2 }}>
      {snap.status === 'finished' && (
        <Card style={{ borderColor: colors.goldBorder, alignItems: 'center' }}>
          <Text style={s.label}>CHAMPION</Text>
          <Text style={[font.title, { color: colors.goldLight, marginTop: 4 }]}>{snap.champion}</Text>
        </Card>
      )}

      {match && match.status === 'playing' && (
        <View style={{ marginTop: space.md }}>
          <Text style={font.h2}>vs {match.opponent}</Text>
          <Text style={font.muted}>
            You play {match.side}.{' '}
            {match.rematch ? 'Draw: rematch with colours swapped. ' : ''}
            {!match.opponentOnline ? 'Opponent is offline, waiting…' : snap.myTurn ? 'Your move.' : 'Opponent is thinking…'}
          </Text>
          <View style={{ alignItems: 'center', marginTop: space.md }}>
            <BoardView
              board={match.state.board}
              size={size}
              selected={selected}
              destinations={destinations}
              captureTargets={captureTargets}
              lastMove={match.state.lastMove}
              hint={null}
              disabled={!snap.myTurn}
              onPress={onPress}
            />
          </View>
          {snap.error && <Text style={{ color: colors.danger, marginTop: space.sm }}>{snap.error}</Text>}
          <OutlineButton title="Resign this match" onPress={() => client.resign()} style={{ marginTop: space.md }} />
        </View>
      )}

      {match && match.status === 'done' && snap.status !== 'finished' && (
        <Card style={{ marginTop: space.md }}>
          <Text style={font.h2}>{match.winner === snap.name ? 'You won this match' : `${match.winner} won this match`}</Text>
          <Text style={font.muted}>{match.winner === snap.name ? 'Wait for your next opponent.' : 'You are out. You can keep watching the bracket.'}</Text>
        </Card>
      )}

      {bracket && (
        <View style={{ marginTop: space.lg }}>
          <Text style={s.label}>BRACKET</Text>
          {Array.from({ length: bracket.rounds }, (_, i) => i + 1).map((round) => (
            <View key={round} style={{ marginTop: space.md }}>
              <Text style={font.h2}>{roundName(round, bracket.rounds)}</Text>
              {bracket.matches.filter((m) => m.round === round).map((m) => (
                <View key={m.id} style={s.match}>
                  <Text style={[font.body, m.winner === m.p1 && s.win]}>{m.p1 ?? '—'}</Text>
                  <Text style={font.muted}>{m.status === 'bye' ? 'bye' : 'vs'}</Text>
                  <Text style={[font.body, m.winner === m.p2 && s.win]}>{m.p2 ?? '—'}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      )}
      <OutlineButton title={snap.status === 'finished' ? 'Close' : 'Leave tournament'} onPress={onExit} style={{ marginTop: space.lg }} />
    </ScrollView>
  );
}

function Center({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <View style={{ flex: 1, padding: space.lg, justifyContent: 'center' }}>
      <Text style={[font.title, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[font.muted, { textAlign: 'center', marginTop: space.sm, marginBottom: space.lg }]}>{body}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  label: { color: colors.gold, fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  match: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, marginTop: space.sm, borderWidth: 1, borderColor: '#2E261F' },
  win: { color: colors.goldLight, fontWeight: '800' },
});
