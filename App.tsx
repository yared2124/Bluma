import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation';
import { useApp } from './src/store/useApp';
import { setTransport, UnavailableTransport } from './src/bluetooth/transport';
import { colors } from './src/theme/theme';

void SplashScreen.preventAutoHideAsync();

// Use native Bluetooth when available. Keep simulation for development only; a release build
// must never report simulated peers as real nearby devices.
try {
  const { ClassicTransport } = require('./src/bluetooth/classicTransport');
  setTransport(new ClassicTransport());
} catch {
  if (!__DEV__) {
    setTransport(new UnavailableTransport('Bluetooth support is missing from this build. Install a release build that includes the Android Bluetooth module.'));
  }
}

export default function App() {
  const load = useApp((s) => s.load);
  const loaded = useApp((s) => s.loaded);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load().catch((e) => setError(String(e?.message ?? e)));
  }, [load]);

  useEffect(() => {
    if (loaded || error) SplashScreen.hide();
  }, [loaded, error]);

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>Bluma could not open its data</Text>
        <Text style={{ color: colors.textMuted, marginTop: 8, textAlign: 'center' }}>Restart the app. If this keeps happening, your data has not been deleted: {error}</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
