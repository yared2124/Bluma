import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getSetting, setSetting } from '../data/repo';

export const colors = {
  bg: '#15110F',
  surface: '#1F1A16',
  surfaceAlt: '#2A2119',
  emerald: '#2A2119',
  emeraldBright: '#B5532E',
  gold: '#E0A030',
  goldLight: '#F0BE5A',
  goldDeep: '#B87F1C',
  goldBorder: 'rgba(224,160,48,0.40)',
  goldFaint: 'rgba(224,160,48,0.14)',
  text: '#F2E8D5',
  textMuted: '#9C8F7D',
  danger: '#B5532E',
  success: '#B87F1C',
  blue: '#E0A030',          // removes the blue accent
  boardLight: '#D9B57F',
  boardDark: '#7A4A2B',
  pieceLight: '#EFE3CC',
  pieceLightEdge: '#CDBB98',
  pieceDark: '#2A211C',
  pieceDarkEdge: '#4A3B30',
};

export const lightColors = {
  ...colors,
  bg: '#FFF9F0',
  surface: '#FFFFFF',
  surfaceAlt: '#F6E8D0',
  emerald: '#F3DFC0',
  emeraldBright: '#B5532E',
  gold: '#B87F1C',
  goldLight: '#9A6514',
  goldDeep: '#7B4F12',
  goldBorder: 'rgba(184,127,28,0.28)',
  goldFaint: 'rgba(184,127,28,0.14)',
  text: '#3A2515',
  textMuted: '#735C45',
  danger: '#B63D35',
  success: '#8A6A2B',
  blue: '#B87F1C',
};

let activeColors = colors;

export type ThemeMode = 'dark' | 'light';
type ThemeValue = { mode: ThemeMode; colors: typeof colors; toggle: () => void };
const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');

  useEffect(() => {
    getSetting('theme_mode').then((saved) => {
      if (saved === 'light' || saved === 'dark') setMode(saved);
    });
  }, []);

  const value = useMemo<ThemeValue>(() => ({
    mode,
    colors: (mode === 'light' ? lightColors : colors) as typeof colors,
    toggle: () => {
      const next = mode === 'light' ? 'dark' : 'light';
      setMode(next);
      void setSetting('theme_mode', next);
    },
  }), [mode]);
  activeColors = mode === 'light' ? lightColors : colors;

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider');
  return value;
}

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const font = {
  get title() { return { fontSize: 26, fontWeight: '800' as const, color: activeColors.text }; },
  get h2() { return { fontSize: 18, fontWeight: '700' as const, color: activeColors.text }; },
  get body() { return { fontSize: 15, color: activeColors.text }; },
  get muted() { return { fontSize: 13, color: activeColors.textMuted }; },
};
