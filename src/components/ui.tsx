import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius, space } from '../theme/theme';

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={[colors.bg, '#0A1A12', colors.bg]} style={{ flex: 1 }}>
      <SafeAreaView style={[{ flex: 1 }, style]} edges={['top', 'left', 'right']}>
        {children}
      </SafeAreaView>
    </LinearGradient>
  );
}

export function Header({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Go back" style={s.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
      ) : (
        <View style={s.iconBtn} />
      )}
      <Text style={s.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      <View style={s.iconBtn}>{right}</View>
    </View>
  );
}

interface BtnProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function GoldButton({ title, onPress, disabled, style }: BtnProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [s.btnWrap, { opacity: disabled ? 0.4 : pressed ? 0.85 : 1 }, style]}
    >
      <LinearGradient colors={[colors.goldLight, colors.gold, colors.goldDeep]} style={s.btn}>
        <Text style={s.goldText}>{title}</Text>
      </LinearGradient>
    </Pressable>
  );
}

export function OutlineButton({ title, onPress, disabled, style }: BtnProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [s.btn, s.outline, { opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, style]}
    >
      <Text style={s.outlineText}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export const AVATAR_KEYS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'] as const;
const AVATAR_COLORS: Record<string, string> = {
  a1: '#1F7A4D',
  a2: '#8A5A2B',
  a3: '#2D5F8A',
  a4: '#7A2D4F',
  a5: '#5E7A1F',
  a6: '#6B4FA0',
};

export function Avatar({ name, avatarKey, size = 44 }: { name: string; avatarKey?: string | null; size?: number }) {
  const bg = AVATAR_COLORS[avatarKey ?? 'a1'] ?? colors.emeraldBright;
  return (
    <View
      accessibilityLabel={`Avatar for ${name}`}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        borderWidth: 2,
        borderColor: colors.gold,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: size * 0.42 }}>
        {(name.trim()[0] ?? '?').toUpperCase()}
      </Text>
    </View>
  );
}

export function StatBox({ value, label }: { value: string | number; label: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={font.muted}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ padding: space.xl, alignItems: 'center' }}>
      <Text style={[font.h2, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[font.muted, { textAlign: 'center', marginTop: space.sm }]}>{body}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, height: 56 },
  headerTitle: { ...font.h2, flex: 1, textAlign: 'center' },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  btnWrap: { borderRadius: radius.md },
  btn: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  goldText: { color: '#1A1205', fontSize: 16, fontWeight: '800' },
  outline: { borderWidth: 1.5, borderColor: colors.goldBorder, backgroundColor: 'transparent' },
  outlineText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.goldFaint,
    padding: space.md,
  },
  stat: { flex: 1, alignItems: 'center', paddingVertical: space.sm },
  statValue: { color: colors.text, fontSize: 22, fontWeight: '800' },
});
