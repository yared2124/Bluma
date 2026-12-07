import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { EmptyState, Header, Screen } from '../components/ui';
import { LeaderRow, Period, getLeaderboard } from '../data/repo';
import { useApp } from '../store/useApp';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

const TABS: { key: Period; label: string }[] = [
  { key: 'all', label: 'All time' },
  { key: 'month', label: 'Monthly' },
  { key: 'week', label: 'Weekly' },
];

export function LeaderboardScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Leaderboard'>) {
  const me = useApp((s) => s.profile);
  const [period, setPeriod] = useState<Period>('all');
  const [rows, setRows] = useState<LeaderRow[]>([]);
  useFocusEffect(
    useCallback(() => {
      getLeaderboard(period).then(setRows);
    }, [period]),
  );
  const myIdx = rows.findIndex((r) => r.playerId === me?.id);

  return (
    <Screen>
      <Header title="Leaderboard" onBack={() => navigation.goBack()} />
      <Text style={[font.muted, { textAlign: 'center' }]}>Ranked on this device only · 3 points per win, 1 per draw</Text>
      <View style={s.tabs}>
        {TABS.map((t) => (
          <Pressable key={t.key} onPress={() => setPeriod(t.key)} accessibilityRole="button" accessibilityState={{ selected: period === t.key }} style={[s.tab, period === t.key && s.tabOn]}>
            <Text style={{ color: period === t.key ? colors.surface : colors.text, fontWeight: '700' }}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.playerId}
        contentContainerStyle={{ paddingHorizontal: space.lg }}
        ListEmptyComponent={<EmptyState title="No ranked games yet" body="Finish a game to appear here." />}
        renderItem={({ item, index }) => (
          <View style={[s.row, item.playerId === me?.id && s.me]}>
            <Text style={s.rank}>{index + 1}</Text>
            <Text style={[font.body, { flex: 1 }]} numberOfLines={1}>{item.name}</Text>
            <Text style={font.muted}>{item.wins}W · {item.games}G</Text>
            <Text style={s.points}>{item.points}</Text>
          </View>
        )}
      />
      {myIdx >= 0 && (
        <View style={[s.row, s.me, { margin: space.lg }]}>
          <Text style={font.body}>Your rank on this device</Text>
          <Text style={[s.points, { marginLeft: 'auto' }]}>#{myIdx + 1}</Text>
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, margin: space.lg, borderRadius: radius.pill, padding: 4 },
  tab: { flex: 1, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.gold },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: colors.surface, marginBottom: space.sm, gap: space.md },
  me: { borderWidth: 1.5, borderColor: colors.goldBorder },
  rank: { color: colors.gold, fontWeight: '900', width: 24, textAlign: 'center' },
  points: { color: colors.goldLight, fontWeight: '800', fontSize: 16 },
});
