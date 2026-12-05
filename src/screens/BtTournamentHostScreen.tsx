import React, { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { GoldButton, Header, Screen } from '../components/ui';
import { BtTournamentView } from '../components/BtTournamentView';
import { ClassicHubLink } from '../bluetooth/classicHubLink';
import { getTransport } from '../bluetooth/transport';
import { createTournament, recordTournamentResult } from '../data/repo';
import { useApp } from '../store/useApp';
import { TournamentHub } from '../tournament/hub';
import { TournamentClient } from '../tournament/client';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

type Session = { hub: TournamentHub; client: TournamentClient; link: ClassicHubLink };

export function BtTournamentHostScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'BtTournamentHost'>) {
  const profile = useApp((s) => s.profile);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const live = useRef<Session | null>(null);

  const shutdown = () => {
    const s = live.current;
    live.current = null;
    if (!s) return;
    s.client.dispose();
    s.hub.close();
    void s.link.close();
  };
  useEffect(() => shutdown, []);

  const open = async () => {
    if (!profile) return;
    if (!name.trim()) return setError('Give the tournament a name.');
    const transport = getTransport();
    if (transport.isSimulated) return setError('Real Bluetooth is not available in this build. Use a development or release build on a phone.');
    setBusy(true);
    setError(null);
    try {
      if (!(await transport.prepare())) throw new Error('Bluetooth permission is needed to host.');
      const link = new ClassicHubLink();
      let dbId: Promise<string> | null = null;
      const hub = new TournamentHub({
        tournamentName: name.trim(),
        organizerName: profile.displayName,
        link,
        onResult: (matchId, winner) => {
          dbId?.then((id) => recordTournamentResult(id, matchId, winner)).catch(() => {});
        },
      });
      // Save the tournament on this phone as soon as it starts, so it also shows in the Tournaments list.
      hub.subscribe((snap) => {
        if (snap.phase === 'running' && !dbId) dbId = createTournament(name.trim(), snap.players.map((p) => p.name));
      });
      const client = new TournamentClient(hub.attachLocal());
      client.join(profile.displayName);
      void link.startAccepting();
      const s = { hub, client, link };
      live.current = s;
      setSession(s);
    } catch (e: any) {
      setError(e?.message ?? 'Could not open the tournament.');
    } finally {
      setBusy(false);
    }
  };

  const exit = () => {
    if (!session) return navigation.goBack();
    Alert.alert('Close the tournament?', 'This ends it for every player.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Close', style: 'destructive', onPress: () => { shutdown(); navigation.goBack(); } },
    ]);
  };

  return (
    <Screen>
      <Header title="Host over Bluetooth" onBack={exit} />
      {session ? (
        <BtTournamentView client={session.client} hub={session.hub} onExit={exit} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
          <Text style={font.h2}>Tournament name</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Bluma Championship" placeholderTextColor={colors.textMuted} style={s.input} />
          <Text style={[font.muted, { marginTop: space.md }]}>
            You can host up to 8 players, including you. First pair every player's phone with this phone in Android Bluetooth settings. Keep this phone on and the app open until the tournament ends.
          </Text>
          {error && <Text style={{ color: colors.danger, marginTop: space.md }}>{error}</Text>}
          <GoldButton title={busy ? 'Opening…' : 'Open lobby'} disabled={busy} onPress={open} style={{ marginTop: space.lg }} />
        </ScrollView>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  input: { marginTop: space.sm, minHeight: 52, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: colors.surfaceAlt, color: colors.text, fontSize: 16 },
});
