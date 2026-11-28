import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, Header, OutlineButton, Screen } from '../components/ui';
import { TournamentRow, getTournament } from '../data/repo';
import { isReady, roundName } from '../domain/bracket';
import { colors, font, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function TournamentBracketScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'TournamentBracket'>) {
  const [t, setT] = useState<TournamentRow | null>(null);
  useFocusEffect(
    useCallback(() => {
      getTournament(route.params.id).then(setT);
    }, [route.params.id]),
  );
  if (!t) return <Screen><Header title="Tournament" onBack={() => navigation.goBack()} /></Screen>;

  const { bracket } = t;
  const rounds = Array.from({ length: bracket.rounds }, (_, i) => i + 1);

  return (
    <Screen>
      <Header title={t.name} onBack={() => navigation.goBack()} />
      <View style={{ alignItems: 'center', paddingVertical: space.md }}>
        <Text style={{ fontSize: 44 }}>🏆</Text>
        <Text style={font.h2}>{bracket.champion ? `Champion: ${bracket.champion}` : 'Knockout'}</Text>
      </View>
      <ScrollView horizontal contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
        {rounds.map((r) => (
          <View key={r} style={{ width: 240 }}>
            <Text style={[font.h2, { marginBottom: space.sm }]}>{roundName(r, bracket.rounds)}</Text>
            <ScrollView>
              {bracket.matches
                .filter((m) => m.round === r)
                .map((m) => (
                  <Card key={m.id} style={{ marginBottom: space.md }}>
                    <Line name={m.p1} win={m.winner !== null && m.winner === m.p1} />
                    <Line name={m.p2} win={m.winner !== null && m.winner === m.p2} />
                    {m.status === 'bye' && <Text style={font.muted}>Bye</Text>}
                    {isReady(m) && (
                      <OutlineButton
                        title="Play match"
                        onPress={() =>
                          navigation.navigate('Game', {
                            mode: 'tournament',
                            tournament: { id: t.id, matchId: m.id, p1: m.p1!, p2: m.p2! },
                          })
                        }
                        style={{ marginTop: space.sm, height: 48 }}
                      />
                    )}
                  </Card>
                ))}
            </ScrollView>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

function Line({ name, win }: { name: string | null; win: boolean }) {
  return (
    <View style={s.line}>
      <Text style={{ color: name ? colors.text : colors.textMuted, fontWeight: win ? '800' : '500', flex: 1 }} numberOfLines={1}>
        {name ?? 'To be decided'}
      </Text>
      {win && <Text style={{ color: colors.gold }}>✓</Text>}
    </View>
  );
}

const s = StyleSheet.create({ line: { flexDirection: 'row', alignItems: 'center', minHeight: 36 } });
