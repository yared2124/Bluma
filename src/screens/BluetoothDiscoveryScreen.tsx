import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Card, Header, OutlineButton, Screen } from '../components/ui';
import { Peer, getTransport } from '../bluetooth/transport';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function BluetoothDiscoveryScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'BluetoothDiscovery'>) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const transport = getTransport();

  useEffect(() => {
    transport.startDiscovery((p) => setPeers((cur) => (cur.some((x) => x.id === p.id) ? cur : [...cur, p])));
    return () => {
      transport.stopDiscovery();
    };
  }, [transport]);

  return (
    <Screen>
      <Header title="Bluetooth match" onBack={() => navigation.goBack()} />
      {transport.isSimulated && (
        <Card style={{ marginHorizontal: space.lg, borderColor: colors.goldBorder }}>
          <Text style={font.body}>Demo mode</Text>
          <Text style={font.muted}>Real Bluetooth is not connected yet. These players are simulated so you can test the screens.</Text>
        </Card>
      )}
      <View style={s.radar}>
        <View style={s.ring3} />
        <View style={s.ring2} />
        <View style={s.core}>
          <Ionicons name="bluetooth" size={44} color="#fff" />
        </View>
      </View>
      <Text style={[font.body, { textAlign: 'center' }]}>Searching for nearby players…</Text>

      <FlatList
        data={peers}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: space.lg }}
        ListHeaderComponent={<Text style={font.h2}>Nearby players</Text>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('ConnectionRequest', { peerName: item.name })}
            accessibilityRole="button"
            accessibilityLabel={`Play with ${item.name}`}
            style={s.peer}
          >
            <Avatar name={item.name} size={40} />
            <Text style={[font.body, { flex: 1, marginLeft: space.md }]}>{item.name}</Text>
            <Text style={{ color: colors.success }}>Available</Text>
          </Pressable>
        )}
      />
      <View style={{ padding: space.lg }}>
        <OutlineButton title="Cancel" onPress={() => navigation.goBack()} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  radar: { height: 220, alignItems: 'center', justifyContent: 'center' },
  ring3: { position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 1, borderColor: 'rgba(45,125,255,0.25)' },
  ring2: { position: 'absolute', width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderColor: 'rgba(45,125,255,0.45)' },
  core: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  peer: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: colors.surface, marginTop: space.sm },
});
