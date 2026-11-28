import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../components/ui';
import { useApp } from '../store/useApp';
import { colors } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function SplashScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Splash'>) {
  const { loaded, profile } = useApp();
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => navigation.replace(profile ? 'Main' : 'Welcome'), 1400);
    return () => clearTimeout(t);
  }, [loaded, profile, navigation]);

  return (
    <Screen>
      <View style={s.center}>
        <Text style={s.crown}>♛</Text>
        <Text style={s.mono}>BM</Text>
        <Text style={s.name}>Bluma</Text>
        <Text style={s.tag}>Play · Connect · Compete</Text>
        <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />
        <Text style={s.loading}>Loading…</Text>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  crown: { color: colors.gold, fontSize: 44 },
  mono: { color: colors.gold, fontSize: 64, fontWeight: '900', fontStyle: 'italic', letterSpacing: -2 },
  name: { color: colors.gold, fontSize: 44, fontWeight: '900', marginTop: 4 },
  tag: { color: colors.text, fontSize: 15, marginTop: 6 },
  loading: { color: colors.textMuted, marginTop: 10 },
});
