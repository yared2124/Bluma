import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowSquareOut, Code, Heart, TelegramLogo } from 'phosphor-react-native';
import { Avatar, Card, Header, Screen } from '../components/ui';
import { colors, font, radius, space, useTheme } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'About'>;

export function AboutScreen({ navigation }: Props) {
  const { colors: themeColors } = useTheme();

  return (
    <Screen>
      <Header title="About Bluma" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.brandMark}>
          <Text style={s.brandLetter}>B</Text>
        </View>
        <Text style={[font.title, { color: themeColors.text, textAlign: 'center', marginTop: space.md }]}>Bluma</Text>
        <Text style={[font.muted, { color: themeColors.textMuted, textAlign: 'center', marginTop: 4 }]}>Ethiopian Dama, modern experience.</Text>

        <Card style={[s.developerCard, { borderColor: themeColors.goldBorder, backgroundColor: themeColors.surface }]}>
          <Avatar name="Yared Aregayehu" size={104} />
          <View style={{ flex: 1, marginLeft: space.md }}>
            <Text style={[s.eyebrow, { color: themeColors.gold }]}>DEVELOPER</Text>
            <Text style={[s.name, { color: themeColors.text }]}>Yared Aregayehu</Text>
            <Text style={[font.muted, { color: themeColors.textMuted, marginTop: 4 }]}>Building thoughtful offline-first experiences.</Text>
          </View>
        </Card>

        <Text style={[s.sectionTitle, { color: themeColors.text }]}>About the app</Text>
        <Text style={[font.body, { color: themeColors.text, lineHeight: 24 }]}>Bluma brings the strategy and character of Dama to your phone. Play locally with a friend, practice against the computer, connect over Bluetooth and keep your progress on your device even without internet.</Text>

        <Pressable onPress={() => Linking.openURL('https://t.me/Techyada21')} accessibilityRole="button" style={({ pressed }) => [s.telegram, { backgroundColor: themeColors.surface, borderColor: themeColors.goldBorder }, pressed && s.pressed]}>
          <View style={s.telegramIcon}><TelegramLogo size={24} color={themeColors.goldLight} weight="fill" /></View>
          <View style={{ flex: 1 }}>
            <Text style={[s.name, { color: themeColors.text, fontSize: 15 }]}>Follow the journey</Text>
            <Text style={[font.muted, { color: themeColors.textMuted, marginTop: 3 }]}>t.me/Techyada21</Text>
          </View>
          <ArrowSquareOut size={20} color={themeColors.goldLight} weight="bold" />
        </Pressable>

        <View style={s.footer}>
          <Code size={16} color={themeColors.textMuted} weight="bold" />
          <Text style={[font.muted, { color: themeColors.textMuted }]}>Made with </Text>
          <Heart size={15} color={themeColors.success} weight="fill" />
          <Text style={[font.muted, { color: themeColors.textMuted }]}> for the Dama community</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xl * 2, alignItems: 'center' },
  brandMark: { width: 74, height: 74, borderRadius: 26, backgroundColor: colors.emerald, borderWidth: 1, borderColor: colors.goldBorder, alignItems: 'center', justifyContent: 'center' },
  brandLetter: { color: colors.goldLight, fontSize: 38, fontWeight: '900' },
  developerCard: { width: '100%', marginTop: space.xl, flexDirection: 'row', alignItems: 'center' },
  eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.3 },
  name: { fontSize: 18, fontWeight: '800', marginTop: 4 },
  sectionTitle: { width: '100%', fontSize: 18, fontWeight: '800', marginTop: space.xl, marginBottom: space.sm },
  telegram: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xl, padding: space.md, borderRadius: radius.lg, borderWidth: 1 },
  telegramIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: 'rgba(35,143,134,0.14)', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.78 },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: space.xl },
});
