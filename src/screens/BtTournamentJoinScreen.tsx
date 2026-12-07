import React, { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, EmptyState, Header, OutlineButton, Screen } from '../components/ui';
import { BtTournamentView } from '../components/BtTournamentView';
import { Peer, getTransport } from '../bluetooth/transport';
import { useApp } from '../store/useApp';
import { TournamentClient } from '../tournament/client';
import { colors, font, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

/** Remembers the rejoin key per organizer phone, so a dropped player can come back to the same match. */
const rejoinKeys = new Map<string, string>();

export function BtTournamentJoinScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'BtTournamentJoin'>) {
  const profile = useApp((s) => s.profile);
  const transport = getTransport();
  const [peers, setPeers] = useState<Peer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [client, setClient] = useState<TournamentClient | null>(null);
  const clientRef = useRef<TournamentClient | null>(null);

  const scan = async () => {
    setError(null);
    try {
      if (!(await transport.prepare())) throw new Error('Bluetooth permission is needed.');
      await transport.startDiscovery((p) => setPeers((cur) => (cur.some((x) => x.id === p.id) ? cur : [...cur, p])));
    } catch (e: any) {
      setError(e?.message ?? 'Could not scan for phones.');
    }
  };

  useEffect(() => {
    if (!transport.isSimulated) void scan();
    return () => {
      void transport.stopDiscovery().catch(() => {});
      clientRef.current?.dispose();
      void transport.disconnect().catch(() => {});
    };
  }, []);

  const join = async (peer: Peer) => {
    if (!profile) return;
    setError(null);
    try {
      await transport.stopDiscovery();
      await transport.connect(peer.id);
      const c = new TournamentClient(transport);
      c.subscribe((snap) => {
        if (snap.key) rejoinKeys.set(peer.id, snap.key);
      });
      clientRef.current = c;
      setClient(c);
      c.join(profile.displayName, rejoinKeys.get(peer.id));
    } catch (e: any) {
      setError(e?.message ?? 'Could not connect to that phone.');
    }
  };

  const exit = () => {
    if (!client) return navigation.goBack();
    Alert.alert('Leave the tournament?', 'If a match is running, you will lose it.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => { client.leave(); navigation.goBack(); } },
    ]);
  };

  return (
    <Screen>
      <Header title="Join over Bluetooth" onBack={exit} />
      {client ? (
        <BtTournamentView client={client} onExit={() => { client.leave(); navigation.goBack(); }} />
      ) : transport.isSimulated ? (
        <View style={{ padding: space.lg }}>
          <EmptyState title="Bluetooth not available" body="Real Bluetooth works only in a development or release build on a phone." />
        </View>
      ) : (
        <View style={{ padding: space.lg, flex: 1 }}>
          <Text style={font.muted}>Pick the organizer's phone. Pair with it first in Android Bluetooth settings if it is not listed.</Text>
          {error && <Text style={{ color: colors.danger, marginTop: space.md }}>{error}</Text>}
          <FlatList
            data={peers}
            keyExtractor={(p) => p.id}
            style={{ marginTop: space.md }}
            ListEmptyComponent={<EmptyState title="Looking for phones…" body="Make sure the organizer has opened the lobby." />}
            renderItem={({ item }) => (
              <Pressable onPress={() => join(item)} accessibilityRole="button" accessibilityLabel={`Join ${item.name}`}>
                <Card style={{ marginBottom: space.sm }}>
                  <Text style={font.h2}>{item.name}</Text>
                  <Text style={font.muted}>Tap to join</Text>
                </Card>
              </Pressable>
            )}
          />
          <OutlineButton title="Scan again" onPress={() => { setPeers([]); void scan(); }} />
        </View>
      )}
    </Screen>
  );
}