import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/theme';

export function PatternBand() {
  return (
    <View accessibilityElementsHidden pointerEvents="none" style={s.band}>
      {Array.from({ length: 18 }, (_, index) => (
        <View key={index} style={[s.diamond, { backgroundColor: index % 2 === 0 ? colors.gold : colors.danger }]} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  band: { height: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 14 },
  diamond: { width: 8, height: 8, transform: [{ rotate: '45deg' }] },
});
