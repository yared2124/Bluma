import React from 'react';
import { Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Avatar, GoldButton, Header, OutlineButton, Screen } from '../components/ui';
import { getTransport } from '../bluetooth/transport';
import { useApp } from '../store/useApp';
import { colors, font, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function ConnectionRequestScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'ConnectionRequest'>) {
  const me = useApp((s) => s.profile);
  const { peerName } = route.params;
  const transport = getTransport();

  const accept = async () => {
    await transport.connect(peerName);
    // Demo only: a real transport would negotiate ruleset, sides and match id here before starting.
    navigation.replace('Game', { mode: __DEV__ ? 'bluetooth-demo' : 'bluetooth', bluetoothRole: 'guest', opponentName: peerName });
  };

  return (
    <Screen>
      <Header title="Connection request" onBack={() => navigation.goBack()} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Avatar name={me?.displayName ?? 'You'} avatarKey={me?.avatarKey} size={84} />
          <Text style={{ color: colors.gold, fontSize: 28 }}>⇄</Text>
          <Avatar name={peerName} size={84} />
        </View>
        <Text style={[font.h2, { marginTop: space.xl, textAlign: 'center' }]}>{peerName} wants to play draughts with you</Text>
        {transport.isSimulated && (
          <Text style={[font.muted, { marginTop: space.sm, textAlign: 'center' }]}>
            Demo mode: this starts a two-player game on this phone.
          </Text>
        )}
        <View style={{ alignSelf: 'stretch', marginTop: space.xl, gap: space.md }}>
          <GoldButton title="Accept" onPress={accept} />
          <OutlineButton title="Decline" onPress={() => navigation.goBack()} />
        </View>
      </View>
    </Screen>
  );
}
