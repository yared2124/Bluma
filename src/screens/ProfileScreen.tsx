import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Card, Screen, StatBox } from '../components/ui';
import { MatchRecord, getProfileStats, listMatches, listTournaments } from '../data/repo';
import { useApp } from '../store/useApp';
import { colors, font, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function describeMatch(m: MatchRecord, myId: string | null) {
  const iAmP1 = m.p1Id === myId;
  const opp = iAmP1 ? m.p2Name : m.p1Name;
  const outcome = m.winner === 'draw' ? 'Drew with' : (m.winner === 'p1') === iAmP1 ? 'Won vs' : 'Lost to';
  return `${outcome} ${opp}`;
}

export function timeAgo(ts: number) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hours ago`;
  return `${Math.floor(h / 24)} days ago`;
}

export function ProfileScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const profile = useApp((s) => s.profile);
  const [stats, setStats] = useState({ games: 0, winRate: 0, rank: null as number | null, points: 0 });
  const [recent, setRecent] = useState<MatchRecord[]>([]);
  const [tournaments, setTournaments] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!profile) return;
      getProfileStats(profile.id).then(setStats);
      listMatches(3, profile.id).then(setRecent);
      listTournaments().then((t) => setTournaments(t.length));
    }, [profile]),
  );
  if (!profile) return null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg, alignItems: 'center' }}>
        <Pressable onPress={() => nav.navigate('Settings')} accessibilityLabel="Settings" accessibilityRole="button" style={{ alignSelf: 'flex-end', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="settings-outline" size={24} color={colors.text} />
        </Pressable>
        <Avatar name={profile.displayName} avatarKey={profile.avatarKey} size={110} />
        <Text style={[font.title, { marginTop: space.md }]}>{profile.displayName}</Text>
        <Text style={font.muted}>Stored on this phone only</Text>

        <Card style={{ flexDirection: 'row', marginTop: space.lg, alignSelf: 'stretch' }}>
          <StatBox value={stats.games} label="Games" />
          <StatBox value={`${stats.winRate}%`} label="Win rate" />
          <StatBox value={tournaments} label="Tournaments" />
        </Card>

        <View style={{ alignSelf: 'stretch', marginTop: space.xl }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={font.h2}>Recent activity</Text>
            <Pressable onPress={() => nav.navigate('History')} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
              <Text style={{ color: colors.gold, fontWeight: '700' }}>View all</Text>
            </Pressable>
          </View>
          {recent.length === 0 && <Text style={font.muted}>No games yet. Play one to see it here.</Text>}
          {recent.map((m) => (
            <Card key={m.id} style={{ marginTop: space.sm }}>
              <Text style={font.body}>{describeMatch(m, profile.id)}</Text>
              <Text style={font.muted}>{timeAgo(m.endedAt)}</Text>
            </Card>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
