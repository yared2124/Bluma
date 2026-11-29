import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Card, GoldButton, Header, OutlineButton, Screen } from '../components/ui';
import { Peer, ConnectionState, getTransport } from '../bluetooth/transport';
import { PROTOCOL_VERSION } from '../bluetooth/protocol';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function BluetoothDiscoveryScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'BluetoothDiscovery'>) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [state, setState] = useState<ConnectionState>('idle');
  const [problem, setProblem] = useState<string | null>(null);
  const [received, setReceived] = useState<string[]>([]);
  const transport = getTransport();

  useEffect(() => {
    const offState = transport.onState(setState);
    const offMsg = transport.onMessage((raw) => setReceived((r) => [...r.slice(-4), raw]));
    (async () => {
      const ok = transport.prepare ? await transport.prepare() : true;
      if (!ok) {
        setProblem('Bluetooth permission is needed. Allow it in Android settings, then come back.');
        return;
      }
      transport.startDiscovery((p) => setPeers((cur) => (cur.some((x) => x.id === p.id) ? cur : [...cur, p])));
    })();
    return () => {
      offState();
      offMsg();
      transport.cancelHost?.();
      transport.stopDiscovery();
    };
  }, [transport]);

  const wait = async () => {
    setProblem(null);
    try {
      await transport.host?.();
    } catch {
      setProblem('Waiting stopped. Tap "Wait for a player" to try again.');
    }
  };

  const pick = async (peer: Peer) => {
    if (transport.isSimulated) return navigation.navigate('ConnectionRequest', { peerName: peer.name });
    setProblem(null);
    try {
      await transport.connect(peer.id);
    } catch {
      Alert.alert('Could not connect', 'Make sure the other phone tapped "Wait for a player" and that both phones are paired.');
    }
  };

  const ping = () =>
    transport
      .send({ protocolVersion: PROTOCOL_VERSION, messageId: String(Date.now()), matchId: 'test', type: 'HELLO', senderId: 'test', payload: { hello: 'Bluma' } })
      .catch(() => Alert.alert('Send failed', 'The other phone is no longer connected.'));

  const connected = state === 'connected';

  return (
    <Screen>
      <Header title="Bluetooth match" onBack={() => navigation.goBack()} />
      {transport.isSimulated && (
        <Card style={{ marginHorizontal: space.lg, borderColor: colors.goldBorder }}>
          <Text style={font.body}>Demo mode</Text>
          <Text style={font.muted}>Real Bluetooth is not connected. These players are simulated.</Text>
        </Card>
      )}

      <View style={s.radar}>
        <View style={s.ring3} />
        <View style={s.ring2} />
        <View style={[s.core, connected && { backgroundColor: colors.success }]}>
          <Ionicons name={connected ? 'checkmark' : 'bluetooth'} size={44} color="#fff" />
        </View>
      </View>
      <Text style={[font.body, { textAlign: 'center' }]}>
        {connected ? 'Connected' : state === 'connecting' ? 'Waiting for the other phone…' : 'Searching for nearby players…'}
      </Text>
      {problem && <Text style={{ color: colors.danger, textAlign: 'center', margin: space.md }}>{problem}</Text>}

      {connected ? (
        <View style={{ padding: space.lg, gap: space.md }}>
          <GoldButton title="Send test message" onPress={ping} />
          {received.map((r, i) => (
            <Text key={i} style={font.muted} numberOfLines={2}>
              Received: {r}
            </Text>
          ))}
        </View>
      ) : (
        <FlatList
          data={peers}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: space.lg }}
          ListHeaderComponent={
            <View>
              {!transport.isSimulated && (
                <OutlineButton title="Wait for a player" onPress={wait} style={{ marginBottom: space.lg }} />
              )}
              <Text style={font.h2}>Nearby players</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => pick(item)} accessibilityRole="button" accessibilityLabel={`Play with ${item.name}`} style={s.peer}>
              <Avatar name={item.name} size={40} />
              <Text style={[font.body, { flex: 1, marginLeft: space.md }]}>{item.name}</Text>
              <Text style={{ color: colors.success }}>Available</Text>
            </Pressable>
          )}
        />
      )}
      <View style={{ padding: space.lg }}>
        <OutlineButton title={connected ? 'Disconnect' : 'Cancel'} onPress={() => { if (connected) transport.disconnect(); navigation.goBack(); }} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  radar: { height: 200, alignItems: 'center', justifyContent: 'center' },
  ring3: { position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: 'rgba(45,125,255,0.25)' },
  ring2: { position: 'absolute', width: 130, height: 130, borderRadius: 65, borderWidth: 1, borderColor: 'rgba(45,125,255,0.45)' },
  core: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  peer: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: colors.surface, marginTop: space.sm },
});