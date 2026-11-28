export const colors = {
  bg: '#050A08',
  surface: '#0D1A13',
  surfaceAlt: '#132419',
  emerald: '#0F3D2A',
  emeraldBright: '#1F7A4D',
  gold: '#E2B04A',
  goldLight: '#F3D27A',
  goldDeep: '#B8862B',
  goldBorder: 'rgba(226,176,74,0.45)',
  goldFaint: 'rgba(226,176,74,0.18)',
  text: '#F4EEDC',
  textMuted: '#9AA89F',
  danger: '#D0503F',
  success: '#4CC38A',
  blue: '#2D7DFF',
  boardLight: '#EBCB97',
  boardDark: '#B07A3B',
  pieceLight: '#F3E6C4',
  pieceLightEdge: '#C9A55A',
  pieceDark: '#17120F',
  pieceDarkEdge: '#4A3D31',
};

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const font = {
  title: { fontSize: 26, fontWeight: '800' as const, color: colors.text },
  h2: { fontSize: 18, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
};
