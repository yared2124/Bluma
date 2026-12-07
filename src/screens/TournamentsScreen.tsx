import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card, EmptyState, GoldButton, OutlineButton, Screen } from '../components/ui';
import { TournamentRow, listTournaments } from '../data/repo';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function TournamentsScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [tab, setTab] = useState<'in_progress' | 'completed'>('in_progress');
  const [rows, setRows] = useState<TournamentRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      listTournaments().then(setRows);
    }, []),
  );
  const shown = rows.filter((r) => r.status === tab);

  return (
    <Screen>
      <View style={{ padding: space.lg, flex: 1 }}>
        <Text style={font.title}>Tournaments</Text>
        <View style={s.tabs}>
          {(['in_progress', 'completed'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              accessibilityRole="button"
              accessibilityState={{ selected: tab === t }}
              style={[s.tab, tab === t && s.tabOn]}
            >
              <Text style={{ color: tab === t ? colors.surface : colors.text, fontWeight: '700' }}>
                {t === 'in_progress' ? 'Ongoing' : 'Finished'}
              </Text>
            </Pressable>
          ))}
        </View>

        <FlatList
          data={shown}
          keyExtractor={(r) => r.id}
          ListEmptyComponent={
            <EmptyState
              title={tab === 'in_progress' ? 'No tournaments yet' : 'No finished tournaments'}
              body={tab === 'in_progress' ? 'Create a knockout tournament and play the matches on this phone.' : 'Finished tournaments appear here.'}
            />
          }
          renderItem={({ item }) => {
            const players = item.bracket.matches.filter((m) => m.round === 1).length * 2 - item.bracket.matches.filter((m) => m.round === 1 && m.status === 'bye').length;
            return (
              <Pressable onPress={() => nav.navigate('TournamentBracket', { id: item.id })} accessibilityRole="button">
                <Card style={{ marginBottom: space.md }}>
                  <Text style={font.h2}>🏆 {item.name}</Text>
                  <Text style={font.muted}>
                    {players} players · Knockout{item.bracket.champion ? ` · Winner: ${item.bracket.champion}` : ''}
                  </Text>
                </Card>
              </Pressable>
            );
          }}
        />
        <GoldButton title="Create tournament" onPress={() => nav.navigate('CreateTournament')} />
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
          <OutlineButton title="Host over Bluetooth" onPress={() => nav.navigate('BtTournamentHost')} style={{ flex: 1 }} />
          <OutlineButton title="Join over Bluetooth" onPress={() => nav.navigate('BtTournamentJoin')} style={{ flex: 1 }} />
        </View>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: space.sm, marginVertical: space.lg },
  tab: {
    height: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.goldBorder,
  },
  tabOn: { backgroundColor: colors.gold },
});
