import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../store/useApp';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/theme';

export function SplashScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Splash'>) {
  const { loaded, profile } = useApp();
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => navigation.replace(profile ? 'Main' : 'Welcome'), 1400);
    return () => clearTimeout(t);
  }, [loaded, profile, navigation]);

  return (
    <View style={s.container}>
      <StatusBar hidden />
      <Image
        source={require('../../assets/splash-screen.png')}
        resizeMode="contain"
        style={s.image}
        accessible
        accessibilityLabel="Bluma splash screen"
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  image: { width: '100%', height: '100%', aspectRatio: 768 / 1556 },
});
