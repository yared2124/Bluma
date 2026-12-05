import React from 'react';
import Constants from 'expo-constants';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowSquareOut, Bluetooth, ChartBar, ClockCounterClockwise, Cpu, Crown, LockKey, TelegramLogo, Trophy, UsersThree } from 'phosphor-react-native';
import { Header, Screen } from '../components/ui';
import { PatternBand } from '../components/PatternBand';
import { colors, font, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'About'>;
const LINE = '#2E261F';
const TILE = 'rgba(224,160,48,0.12)';

const features = [
  { icon: Cpu, title: 'Play the computer', subtitle: 'Easy, Medium or Hard. Practice any time.' },
  { icon: UsersThree, title: 'Pass and play', subtitle: 'Two players, one phone.' },
  { icon: Trophy, title: 'Tournaments', subtitle: 'Knockout brackets with winners tracked for you.' },
  { icon: ChartBar, title: 'Leaderboard and stats', subtitle: 'Wins, win rate and progress for every profile.' },
  { icon: ClockCounterClockwise, title: 'Resume anytime', subtitle: 'Close the app mid-game and continue later.' },
  { icon: LockKey, title: 'Private by design', subtitle: 'Profiles and games stay on your phone.' },
  { icon: Bluetooth, title: 'Play over Bluetooth', subtitle: 'Connect two nearby phones for a live match.' },
] as const;

const rules = [
  'Played on an 8x8 board, 12 pieces each, on the dark squares.',
  'Capturing is mandatory, and you must take the longest chain.',
  'Men move forward and can capture forward or backward.',
  'A man reaching the far row becomes a king and moves any distance diagonally.',
  'Draws are declared after 50 moves without a capture or a man move.',
];

export function AboutScreen({ navigation }: Props) {
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen>
      <Header title="About Bluma" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.brandMark}>
          <Crown size={40} color={colors.goldLight} weight="fill" />
        </View>
        <Text style={[font.title, s.brandTitle]}>Bluma</Text>
        <Text style={s.tagline}>Draughts (Dama), anywhere. No internet needed.</Text>
        <PatternBand />
        <Text style={s.version}>Version {version}</Text>

        <SectionTitle title="About the app" />
        <Text style={s.body}>
          Bluma brings the classic game of draughts, known to many as Dama, to your phone. Challenge the computer, pass the phone to a friend, or run a knockout tournament with family and friends. Every game is saved on your device, so you can resume where you left off, track your stats and climb the leaderboard, all without an account or an internet connection.
        </Text>

        <SectionTitle title="What you can do" />
        <View style={s.card}>
          {features.map(({ icon: Icon, title, subtitle }, index) => (
            <View key={title} style={[s.featureRow, index > 0 && s.rowBorder]}>
              <View style={s.iconTile}><Icon size={22} color={colors.gold} weight="regular" /></View>
              <View style={s.featureCopy}>
                <Text style={s.featureTitle}>{title}</Text>
                <Text style={s.featureSubtitle}>{subtitle}</Text>
              </View>
            </View>
          ))}
        </View>

        <SectionTitle title="How the game works" />
        <View style={s.card}>
          {rules.map((rule) => (
            <View key={rule} style={s.ruleRow}>
              <View style={s.bullet} />
              <Text style={s.ruleText}>{rule}</Text>
            </View>
          ))}
        </View>

        <View style={[s.card, s.developerCard]}>
          <Image source={require('../../assets/developer.png')} accessibilityRole="image" accessibilityLabel="Portrait of developer Yared Aregayehu" style={s.developerImage} />
          <View style={s.developerCopy}>
            <Text style={s.eyebrow}>DEVELOPER</Text>
            <Text style={s.name}>Yared Aregayehu</Text>
            <Text style={s.muted}>Building thoughtful offline-first apps for the draughts community.</Text>
          </View>
        </View>

        <Pressable onPress={() => Linking.openURL('https://t.me/Techyada21')} accessibilityRole="button" accessibilityLabel="Follow the journey on Telegram" style={({ pressed }) => [s.contact, pressed && s.pressed]}>
          <View style={s.contactTile}><TelegramLogo size={22} color={colors.gold} weight="regular" /></View>
          <View style={s.contactCopy}>
            <Text style={s.contactTitle}>Follow the journey</Text>
            <Text style={s.muted}>t.me/Techyada21</Text>
          </View>
          <ArrowSquareOut size={20} color={colors.goldLight} weight="regular" />
        </Pressable>

        <View style={s.footer}>
          <Text style={s.footerText}>Made with care for draughts players everywhere.</Text>
          <Text style={s.footerSub}>Your data never leaves your device.</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={s.sectionTitle}>{title}</Text>;
}

const s = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xl * 2 },
  brandMark: { width: 84, height: 84, borderRadius: 26, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.goldBorder, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  brandTitle: { color: colors.text, textAlign: 'center', marginTop: space.md },
  tagline: { color: colors.textMuted, textAlign: 'center', maxWidth: 300, alignSelf: 'center', marginTop: 4, fontSize: 13 },
  version: { color: colors.textMuted, textAlign: 'center', fontSize: 12, marginTop: 10 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: space.xl, marginBottom: space.sm },
  body: { color: colors.text, fontSize: 15, lineHeight: 24 },
  card: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: LINE, padding: space.md },
  featureRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm },
  rowBorder: { borderTopWidth: 1, borderTopColor: LINE },
  iconTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: TILE, alignItems: 'center', justifyContent: 'center' },
  featureCopy: { flex: 1, marginLeft: space.md },
  featureTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  featureSubtitle: { color: colors.textMuted, fontSize: 13, marginTop: 3 },
  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6 },
  bullet: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold, marginTop: 6, marginRight: space.sm },
  ruleText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 21 },
  developerCard: { flexDirection: 'row', alignItems: 'center', marginTop: space.xl },
  developerImage: { width: 80, height: 80, borderRadius: 40 },
  developerCopy: { flex: 1, marginLeft: space.md },
  eyebrow: { color: colors.gold, fontSize: 10, fontWeight: '700', letterSpacing: 1.3 },
  name: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 4 },
  muted: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  contact: { minHeight: 64, flexDirection: 'row', alignItems: 'center', marginTop: space.md, padding: space.md, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: LINE },
  contactTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: TILE, alignItems: 'center', justifyContent: 'center' },
  contactCopy: { flex: 1, marginLeft: space.md },
  contactTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.78 },
  footer: { alignItems: 'center', marginTop: space.xl },
  footerText: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
  footerSub: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 4 },
});
