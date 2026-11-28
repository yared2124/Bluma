import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../store/useApp';
import { RootStackParamList } from '../navigation/types';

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
        resizeMode="stretch"
        style={StyleSheet.absoluteFill}
        accessible
        accessibilityLabel="Bluma splash screen"
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050A08' },
});
