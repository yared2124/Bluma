import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
    let active = true;
    const offState = transport.onState(setState);
    const offMsg = transport.onMessage((raw) => setReceived((r) => [...r.slice(-4), raw]));
    const discover = async () => {
      setProblem(null);
      setPeers([]);
      try {
        const ok = await transport.prepare();
        if (!ok) {
          if (active) setProblem('Bluetooth permission is required. Allow nearby-device access in Android settings, then try again.');
          return;
        }
        await transport.startDiscovery((p) => {
          if (active) setPeers((cur) => (cur.some((x) => x.id === p.id) ? cur : [...cur, p]));
        });
      } catch (error) {
        if (active) {
          const detail = error instanceof Error ? error.message : 'Check Bluetooth and nearby-device permissions, then try again.';
          setProblem(detail);
        }
      }
    };
    void discover();
    return () => {
      active = false;
      offState();
      offMsg();
      void transport.cancelHost().catch(() => {});
      void transport.stopDiscovery().catch(() => {});
    };
  }, [transport]);

  const wait = async () => {
    setProblem(null);
    try {
      await transport.host();
      navigation.replace('Game', { mode: 'bluetooth', bluetoothRole: 'host', opponentName: 'Player 2' });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not host a match. Check Bluetooth and try again.');
    }
  };

  const pick = async (peer: Peer) => {
    if (transport.isSimulated) return navigation.navigate('ConnectionRequest', { peerName: peer.name });
    setProblem(null);
    try {
      await transport.connect(peer.id);
      navigation.replace('Game', { mode: 'bluetooth', bluetoothRole: 'guest', bluetoothPeerId: peer.id, opponentName: peer.name });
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
        <Card style={s.demoCard}>
          <View style={s.demoIcon}>
            <Ionicons name="flask-outline" size={18} color={colors.goldLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.demoTitle}>Demo mode</Text>
            <Text style={font.muted}>Nearby players are simulated on this device.</Text>
          </View>
          <Ionicons name="information-circle-outline" size={20} color={colors.textMuted} />
        </Card>
      )}

      <View style={s.hero}>
        <View style={s.radar}>
          <View style={s.ring3} />
          <View style={s.ring2} />
          <View style={s.ring1} />
          <LinearGradient colors={connected ? [colors.success, colors.goldDeep] : [colors.blue, colors.goldDeep]} style={s.core}>
            <Ionicons name={connected ? 'checkmark' : 'bluetooth'} size={38} color={colors.goldLight} />
          </LinearGradient>
        </View>
        <View style={s.statusPill}>
          <View style={[s.statusDot, connected && { backgroundColor: colors.success }]} />
          <Text style={s.statusText}>
            {connected ? 'MATCH CONNECTED' : state === 'connecting' ? 'CONNECTING' : 'SCANNING FOR PLAYERS'}
          </Text>
        </View>
        <Text style={s.heroTitle}>{connected ? 'You’re ready to play' : 'Find your next opponent'}</Text>
        <Text style={s.heroBody}>
          {connected ? 'Your devices are connected nearby.' : 'Connect with someone nearby and play without internet.'}
        </Text>
      </View>
      {problem && (
        <View style={{ alignItems: 'center', paddingHorizontal: space.lg, marginBottom: space.sm }}>
          <Text accessibilityRole="alert" style={{ color: colors.danger, textAlign: 'center' }}>{problem}</Text>
          <Pressable accessibilityRole="button" onPress={() => {
            setProblem(null);
            setPeers([]);
            void (async () => {
              try {
                const ok = await transport.prepare();
                if (!ok) throw new Error('Bluetooth permission is required. Allow nearby-device access in Android settings, then try again.');
                await transport.startDiscovery((p) => setPeers((cur) => (cur.some((x) => x.id === p.id) ? cur : [...cur, p])));
              } catch (error) {
                setProblem(error instanceof Error ? error.message : 'Could not start Bluetooth discovery. Please try again.');
              }
            })();
          }} style={{ padding: space.sm }}>
            <Text style={{ color: colors.blue, fontWeight: '700' }}>Try again</Text>
          </Pressable>
        </View>
      )}

      {connected ? (
        <View style={s.connectedPanel}>
          <Card style={s.connectedCard}>
            <View style={s.connectedIcon}>
              <Ionicons name="shield-checkmark-outline" size={24} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={font.h2}>Bluetooth connected</Text>
              <Text style={[font.muted, { marginTop: 3 }]}>Both devices can now exchange match data.</Text>
            </View>
          </Card>
          {__DEV__ && <GoldButton title="Send test message" onPress={ping} />}
          {received.length > 0 && <Text style={s.receivedLabel}>RECENT MESSAGES</Text>}
          {received.map((r, i) => <Text key={i} style={font.muted} numberOfLines={2}>Received: {r}</Text>)}
        </View>
      ) : (
        <FlatList
          data={peers}
          keyExtractor={(p) => p.id}
          style={s.list}
          contentContainerStyle={s.listContent}
          ListHeaderComponent={
            <View>
              {!transport.isSimulated && (
                <Pressable onPress={wait} accessibilityRole="button" style={s.hostCard}>
                  <View style={s.hostIcon}><Ionicons name="radio-outline" size={22} color={colors.goldLight} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.hostTitle}>Host a match</Text>
                    <Text style={font.muted}>Let another player connect to you</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={20} color={colors.goldLight} />
                </Pressable>
              )}
              <View style={s.sectionHeading}>
                <Text style={font.h2}>Nearby players</Text>
                {peers.length > 0 && <Text style={font.muted}>{peers.length} available</Text>}
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons name="search-outline" size={30} color={colors.textMuted} />
              <Text style={s.emptyTitle}>Looking around…</Text>
              <Text style={s.emptyBody}>Keep this screen open while we look for players nearby.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => pick(item)} accessibilityRole="button" accessibilityLabel={`Play with ${item.name}`} style={({ pressed }) => [s.peer, pressed && s.peerPressed]}>
              <Avatar name={item.name} size={40} />
              <View style={s.peerInfo}>
                <Text style={font.body}>{item.name}</Text>
                <View style={s.availableRow}><View style={s.availableDot} /><Text style={s.availableText}>Available to play</Text></View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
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
  demoCard: { marginHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md, borderColor: colors.goldBorder, paddingVertical: space.sm },
  demoIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(226,176,74,0.14)', alignItems: 'center', justifyContent: 'center' },
  demoTitle: { color: colors.goldLight, fontWeight: '800', marginBottom: 2 },
  hero: { alignItems: 'center', paddingTop: space.md, paddingBottom: space.lg },
  radar: { height: 186, width: 210, alignItems: 'center', justifyContent: 'center' },
  ring3: { position: 'absolute', width: 186, height: 186, borderRadius: 93, borderWidth: 1, borderColor: 'rgba(224,160,48,0.12)' },
  ring2: { position: 'absolute', width: 134, height: 134, borderRadius: 67, borderWidth: 1, borderColor: 'rgba(224,160,48,0.22)' },
  ring1: { position: 'absolute', width: 102, height: 102, borderRadius: 51, borderWidth: 1, borderColor: 'rgba(224,160,48,0.34)' },
  core: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', shadowColor: colors.blue, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.blue },
  statusText: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { ...font.title, fontSize: 22, marginTop: space.md },
  heroBody: { ...font.muted, textAlign: 'center', marginTop: 5, paddingHorizontal: space.xl },
  connectedPanel: { paddingHorizontal: space.lg, gap: space.md },
  connectedCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderColor: colors.goldBorder },
  connectedIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(224,160,48,0.12)', alignItems: 'center', justifyContent: 'center' },
  receivedLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginTop: space.sm },
  list: { flex: 1 },
  listContent: { paddingHorizontal: space.lg, paddingBottom: space.md },
  hostCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.goldBorder, marginBottom: space.xl },
  hostIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(226,176,74,0.14)', alignItems: 'center', justifyContent: 'center' },
  hostTitle: { ...font.body, fontWeight: '800', marginBottom: 3 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm },
  empty: { alignItems: 'center', paddingVertical: space.xl, paddingHorizontal: space.xl },
  emptyTitle: { ...font.h2, marginTop: space.md },
  emptyBody: { ...font.muted, textAlign: 'center', marginTop: 5 },
  peer: { flexDirection: 'row', alignItems: 'center', minHeight: 72, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.goldFaint, marginTop: space.sm },
  peerPressed: { backgroundColor: colors.surfaceAlt, borderColor: colors.goldBorder },
  peerInfo: { flex: 1, marginLeft: space.md },
  availableRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 5 },
  availableDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  availableText: { color: colors.success, fontSize: 12 },
});
