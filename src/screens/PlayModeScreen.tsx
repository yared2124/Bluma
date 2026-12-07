import React, { useState } from 'react';
import { ScrollView, Text, View, Pressable, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card, GoldButton, OutlineButton, Screen } from '../components/ui';
import { Difficulty } from '../domain/ai';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function PlayModeScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const levels: Difficulty[] = ['easy', 'medium', 'hard'];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <Text style={font.title}>Play</Text>

        <Card style={{ marginTop: space.lg }}>
          <Text style={font.h2}>Play vs Computer</Text>
          <Text style={[font.muted, { marginTop: 4 }]}>Practice against the computer. No connection needed.</Text>
          <View style={s.levels}>
            {levels.map((l) => (
              <Pressable
                key={l}
                onPress={() => setDifficulty(l)}
                accessibilityRole="button"
                accessibilityState={{ selected: difficulty === l }}
                style={[s.level, difficulty === l && s.levelOn]}
              >
                <Text style={{ color: difficulty === l ? colors.surface : colors.text, fontWeight: '700' }}>
                  {l[0].toUpperCase() + l.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
          <GoldButton title="Start game" onPress={() => nav.navigate('Game', { mode: 'ai', difficulty })} />
        </Card>

        <Card style={{ marginTop: space.md }}>
          <Text style={font.h2}>Pass and play</Text>
          <Text style={[font.muted, { marginTop: 4, marginBottom: space.md }]}>
            Two players take turns on this phone.
          </Text>
          <OutlineButton title="Start game" onPress={() => nav.navigate('Game', { mode: 'local' })} />
        </Card>

        <Card style={{ marginTop: space.md }}>
          <Text style={font.h2}>Bluetooth play</Text>
          <Text style={[font.muted, { marginTop: 4, marginBottom: space.md }]}>
            Find a nearby player. Works without internet.
          </Text>
          <OutlineButton title="Find nearby players" onPress={() => nav.navigate('BluetoothDiscovery')} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  levels: { flexDirection: 'row', gap: space.sm, marginVertical: space.md },
  level: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.goldBorder,
  },
  levelOn: { backgroundColor: colors.gold },
});
