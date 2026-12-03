import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, ArrowUpRight, Bluetooth, CaretRight, ChartBar, CircleIcon, Cpu, Info, Moon, Play, Sun, TrendUp, Trophy } from 'phosphor-react-native';
import { Avatar, Card, Screen, StatBox } from '../components/ui';
import { useApp } from '../store/useApp';
import { getProfileStats, getSetting } from '../data/repo';
import { colors, font, radius, space, useTheme } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function HomeScreen() {
  const nav = useNavigation<Nav>();
  const profile = useApp((s) => s.profile);
  const { mode, toggle, colors: themeColors } = useTheme();
  const lightMode = mode === 'light';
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

  const muted = themeColors.textMuted;
  const text = themeColors.text;
  const surface = themeColors.surface;
  const border = themeColors.goldFaint;
  const heroColors: [string, string] = lightMode ? ['#DDF7F1', '#B8E8DE'] : ['#164B3A', '#09251C'];
  const heroText = lightMode ? '#123F36' : colors.text;
  const heroMuted = lightMode ? '#3E746A' : colors.textMuted;
  const heroAccent = lightMode ? themeColors.goldDeep : themeColors.goldLight;

  const ModeCard = ({ icon: Icon, label, description, onPress }: { icon: React.ComponentType<any>; label: string; description: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.modeCard, { backgroundColor: surface, borderColor: border }, lightMode && s.lightCardShadow, pressed && s.actionPressed]}>
      <View style={s.modeTop}>
        <View style={[s.modeIcon, lightMode && s.lightAccentSurface]}><Icon size={22} color={themeColors.goldLight} weight="duotone" /></View>
        <ArrowUpRight size={17} color={muted} weight="bold" />
      </View>
      <Text style={[s.modeTitle, { color: text }]}>{label}</Text>
      <Text style={[s.modeDescription, { color: muted }]}>{description}</Text>
    </Pressable>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl }}>
        <View style={s.top}>
          <Avatar name={profile.displayName} avatarKey={profile.avatarKey} size={52} />
          <View style={{ marginLeft: space.md, flex: 1 }}>
            <Text style={[s.eyebrow, { color: themeColors.gold }]}>WELCOME BACK</Text>
            <Text style={[s.greeting, { color: text }]} numberOfLines={1}>Hello, {profile.displayName}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={lightMode ? 'Use dark mode' : 'Use light mode'} onPress={toggle} style={[s.themeButton, lightMode && s.themeButtonLight]}>
            {lightMode ? <Moon size={19} color={themeColors.gold} weight="duotone" /> : <Sun size={20} color={themeColors.goldLight} weight="duotone" />}
          </Pressable>
        </View>

        <Pressable onPress={() => nav.navigate('Game', { mode: 'local' })} accessibilityRole="button">
          <LinearGradient colors={heroColors} style={[s.hero, lightMode && s.lightHero]}>
            <View style={s.heroAccent} />
            <View style={s.heroCopy}>
              <View style={s.heroLabel}><Play size={12} color={heroAccent} weight="fill" /><Text style={[s.heroEyebrow, { color: heroAccent }]}>READY WHEN YOU ARE</Text></View>
              <Text style={[s.heroTitle, { color: heroText }]}>Your next match</Text>
              <Text style={[s.heroSub, { color: heroMuted }]}>No setup. Just make your move.</Text>
              <View style={s.heroMeta}><Text style={[s.heroMetaText, { color: heroAccent }]}>LOCAL PLAY</Text><View style={[s.metaDot, { backgroundColor: heroMuted }]} /><Text style={[s.heroMetaText, { color: heroAccent }]}>2 PLAYERS</Text></View>
            </View>
            <View style={[s.heroIcon, lightMode && s.lightHeroIcon]}><ArrowRight size={25} color={lightMode ? '#FFFFFF' : '#06201A'} weight="bold" /></View>
            <View style={s.boardMotif}>
              {Array.from({ length: 16 }, (_, index) => <View key={index} style={[s.boardSquare, (Math.floor(index / 4) + index) % 2 === 0 ? s.boardLight : s.boardDark, lightMode && s.lightBoardSquare]} />)}
              <View style={s.boardPieceOne}><CircleIcon size={30} color={lightMode ? themeColors.goldDeep : colors.goldLight} weight="fill" /></View>
              <View style={s.boardPieceTwo}><CircleIcon size={24} color={lightMode ? '#4FA99C' : colors.emeraldBright} weight="fill" /></View>
            </View>
          </LinearGradient>
        </Pressable>

        {unfinished && (
          <Pressable onPress={() => nav.navigate('Game', { mode: unfinished.mode, difficulty: unfinished.difficulty, resume: true })} accessibilityRole="button">
            <Card style={[s.resumeCard, { backgroundColor: surface, borderColor: border }, lightMode && s.lightCardShadow]}>
              <View style={s.resumeRow}>
                <View style={[s.resumeIcon, lightMode && s.lightAccentSurface]}><Play size={18} color={themeColors.goldLight} weight="fill" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.resumeTitle, { color: text }]}>Resume your match</Text>
                  <Text style={[font.muted, { color: muted }]}>Continue where you left off</Text>
                </View>
                <CaretRight size={20} color={themeColors.goldLight} weight="bold" />
              </View>
            </Card>
          </Pressable>
        )}

        <View style={s.sectionTitle}>
          <View>
            <Text style={[s.eyebrow, { color: themeColors.gold }]}>PLAY YOUR WAY</Text>
            <Text style={[font.h2, { color: text }]}>Choose an arena</Text>
          </View>
          <Text style={[s.sectionHint, { color: muted }]}>4 options</Text>
        </View>
        <View style={s.modeGrid}>
          <ModeCard icon={Cpu} label="Computer" description="Practice solo" onPress={() => nav.navigate('Game', { mode: 'ai', difficulty: 'medium' })} />
          <ModeCard icon={Bluetooth} label="Nearby" description="Play together" onPress={() => nav.navigate('BluetoothDiscovery')} />
          <ModeCard icon={Trophy} label="Tournaments" description="Compete & climb" onPress={() => nav.navigate('Main', { screen: 'Tournaments' })} />
          <ModeCard icon={ChartBar} label="Leaderboard" description="Check your rank" onPress={() => nav.navigate('Leaderboard')} />
        </View>

        <View style={s.sectionTitle}>
          <View>
            <Text style={[s.eyebrow, { color: themeColors.gold }]}>YOUR PROGRESS</Text>
            <Text style={[font.h2, { color: text }]}>Game stats</Text>
          </View>
          <TrendUp size={20} color={themeColors.success} weight="bold" />
        </View>
        <Card style={[s.statsCard, { backgroundColor: surface, borderColor: border }, lightMode && s.lightCardShadow]}>
          <StatBox value={stats.games} label="Games" labelColor={muted} />
          <StatBox value={`${stats.winRate}%`} label="Win rate" labelColor={muted} />
          <StatBox value={stats.rank ? `#${stats.rank}` : '–'} label="On this device" labelColor={muted} />
          <View style={s.statsInsight}>
            <TrendUp size={16} color={themeColors.success} weight="bold" />
            <Text style={[s.insightText, { color: themeColors.success }]}>{stats.games > 0 ? 'Keep building your record' : 'Your first match is waiting'}</Text>
          </View>
        </Card>

        <Pressable onPress={() => nav.navigate('About')} accessibilityRole="button" style={({ pressed }) => [s.aboutLink, { backgroundColor: surface, borderColor: border }, pressed && s.aboutPressed]}>
          <View style={s.aboutIcon}><Info size={18} color={themeColors.goldLight} weight="bold" /></View>
          {/* <View style={{ flex: 1 }}>
            <Text style={[s.aboutTitle, { color: text }]}>About Bluma</Text>
            <Text style={[s.aboutDescription, { color: muted }]}>Meet the developer & learn more</Text>
          </View> */}
          <CaretRight size={18} color={muted} weight="bold" />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xl },
  eyebrow: { color: colors.gold, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  greeting: { ...font.h2, fontSize: 21, marginTop: 3 },
  themeButton: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.goldFaint },
  themeButtonLight: { backgroundColor: '#D9F2EC', borderColor: 'rgba(35,143,134,0.28)' },
  hero: { borderRadius: radius.lg, padding: space.lg, height: 178, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(85,214,194,0.42)' },
  heroAccent: { position: 'absolute', width: 5, height: 96, left: 0, top: 41, backgroundColor: colors.gold },
  heroCopy: { flex: 1 },
  heroLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  heroEyebrow: { color: colors.goldLight, fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  heroTitle: { fontSize: 26, fontWeight: '900', color: colors.text },
  heroSub: { color: colors.textMuted, marginTop: 5, fontSize: 14 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', marginTop: space.md, gap: 7 },
  heroMetaText: { color: colors.goldLight, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.textMuted },
  heroIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  lightHero: { borderColor: 'rgba(35,143,134,0.3)' },
  lightHeroIcon: { backgroundColor: '#238F86' },
  boardMotif: { position: 'absolute', right: -16, bottom: -24, width: 140, height: 140, borderRadius: 26, overflow: 'hidden', transform: [{ rotate: '12deg' }], opacity: 0.9 },
  boardSquare: { width: 35, height: 35 },
  boardLight: { backgroundColor: 'rgba(85,214,194,0.18)' },
  boardDark: { backgroundColor: 'rgba(4,18,14,0.38)' },
  lightBoardSquare: { backgroundColor: 'rgba(35,143,134,0.12)' },
  boardPieceOne: { position: 'absolute', top: 24, left: 24 },
  boardPieceTwo: { position: 'absolute', top: 72, left: 76 },
  resumeCard: { marginTop: space.md, borderColor: colors.goldBorder, paddingVertical: space.md },
  resumeRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  resumeIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(85,214,194,0.14)', alignItems: 'center', justifyContent: 'center' },
  lightAccentSurface: { backgroundColor: 'rgba(35,143,134,0.12)' },
  lightCardShadow: { shadowColor: '#1A655B', shadowOpacity: 0.1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  resumeTitle: { ...font.h2, marginBottom: 2 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xl, marginBottom: space.sm },
  sectionHint: { color: colors.textMuted, fontSize: 12 },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  modeCard: { width: '47.5%', minHeight: 126, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.goldFaint, justifyContent: 'space-between' },
  actionPressed: { backgroundColor: colors.surfaceAlt, borderColor: colors.goldBorder, transform: [{ scale: 0.99 }] },
  modeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modeIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(85,214,194,0.12)', alignItems: 'center', justifyContent: 'center' },
  modeTitle: { color: colors.text, fontSize: 15, fontWeight: '800', marginTop: space.md },
  modeDescription: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  statsCard: { flexDirection: 'row', flexWrap: 'wrap', borderColor: colors.goldBorder, paddingVertical: space.md },
  statsInsight: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1, borderTopColor: colors.goldFaint, marginTop: space.md, paddingTop: space.md },
  insightText: { color: colors.success, fontSize: 12, fontWeight: '700' },
  aboutLink: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xl, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldFaint, backgroundColor: colors.surface },
  aboutPressed: { backgroundColor: colors.surfaceAlt, borderColor: colors.goldBorder },
  aboutIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(85,214,194,0.12)' },
  aboutTitle: { fontSize: 14, fontWeight: '800' },
  aboutDescription: { fontSize: 12, marginTop: 3 },
});
