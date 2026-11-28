import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Card, Screen, StatBox } from '../components/ui';
import { useApp } from '../store/useApp';
import { getProfileStats, getSetting } from '../data/repo';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function HomeScreen() {
  const nav = useNavigation<Nav>();
  const profile = useApp((s) => s.profile);
  const [stats, setStats] = useState({ games: 0, winRate: 0, rank: null as number | null });
  const [unfinished, setUnfinished] = useState<{ mode: 'local' | 'ai'; difficulty?: 'easy' | 'medium' | 'hard' } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!profile) return;
      getProfileStats(profile.id).then(setStats);
      getSetting('unfinished_match').then((v) => {
        if (!v) return setUnfinished(null);
        try {
          const o = JSON.parse(v);
          setUnfinished({ mode: o.mode === 'ai' ? 'ai' : 'local', difficulty: o.difficulty });
        } catch {
          setUnfinished(null);
        }
      });
    }, [profile]),
  );

  if (!profile) return null;

  const Tile = ({ icon, label, onPress, tint }: { icon: any; label: string; onPress: () => void; tint: string }) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={[s.tile, { backgroundColor: tint }]}>
      <Ionicons name={icon} size={28} color={colors.goldLight} />
      <Text style={s.tileText}>{label}</Text>
    </Pressable>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl }}>
        <View style={s.top}>
          <Avatar name={profile.displayName} avatarKey={profile.avatarKey} size={48} />
          <View style={{ marginLeft: space.md, flex: 1 }}>
            <Text style={font.h2}>Hello, {profile.displayName}</Text>
            <Text style={font.muted}>Good to see you!</Text>
          </View>
        </View>

        <Pressable onPress={() => nav.navigate('Game', { mode: 'local' })} accessibilityRole="button">
          <LinearGradient colors={[colors.goldLight, colors.gold, colors.goldDeep]} style={s.hero}>
            <Text style={s.heroTitle}>Play Dama</Text>
            <Text style={s.heroSub}>Pass the phone to a friend</Text>
          </LinearGradient>
        </Pressable>

        {unfinished && (
          <Pressable onPress={() => nav.navigate('Game', { mode: unfinished.mode, difficulty: unfinished.difficulty, resume: true })} accessibilityRole="button">
            <Card style={{ marginTop: space.md, borderColor: colors.goldBorder }}>
              <Text style={font.h2}>Resume your match</Text>
              <Text style={font.muted}>You have an unfinished game.</Text>
            </Card>
          </Pressable>
        )}

        <View style={s.grid}>
          <Tile icon="hardware-chip" label="Play vs Computer" tint={colors.emerald} onPress={() => nav.navigate('Game', { mode: 'ai', difficulty: 'medium' })} />
          <Tile icon="bluetooth" label="Bluetooth Play" tint="#0E2A4A" onPress={() => nav.navigate('BluetoothDiscovery')} />
          <Tile icon="trophy" label="Tournaments" tint="#3A2C0E" onPress={() => nav.navigate('Main', { screen: 'Tournaments' })} />
          <Tile icon="stats-chart" label="Leaderboard" tint="#4A1A1A" onPress={() => nav.navigate('Leaderboard')} />
        </View>

        <Text style={[font.h2, { marginTop: space.xl }]}>Your stats</Text>
        <Card style={{ flexDirection: 'row', marginTop: space.sm }}>
          <StatBox value={stats.games} label="Games" />
          <StatBox value={`${stats.winRate}%`} label="Win rate" />
          <StatBox value={stats.rank ? `#${stats.rank}` : '–'} label="On this device" />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: space.lg },
  hero: { borderRadius: radius.lg, padding: space.lg, height: 120, justifyContent: 'center' },
  heroTitle: { fontSize: 28, fontWeight: '900', color: '#1A1205' },
  heroSub: { color: '#3A2A0A', marginTop: 4, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.md },
  tile: {
    width: '47.5%',
    height: 100,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.goldFaint,
  },
  tileText: { color: colors.text, fontWeight: '700', marginTop: 6, textAlign: 'center' },
});
