export const colors = {
  background: {
    primary: '#0B1120',
    secondary: '#0F172A',
    elevated: '#1E293B',
  },
  surface: {
    primary: '#1E293B',
    secondary: '#273449',
    tertiary: '#334155',
  },
  primary: {
    main: '#38BDF8',
    light: '#7DD3FC',
    dark: '#0EA5E9',
  },
  text: {
    primary: '#F8FAFC',
    secondary: '#CBD5E1',
    tertiary: '#94A3B8',
    disabled: '#64748B',
    inverse: '#0B1120',
  },
  border: {
    subtle: '#334155',
    default: '#475569',
    strong: '#64748B',
  },
  success: {
    main: '#34D399',
    light: '#6EE7B7',
    dark: '#10B981',
  },
  error: {
    main: '#F87171',
    light: '#FCA5A5',
    dark: '#EF4444',
  },
  warning: {
    main: '#FBBF24',
    light: '#FCD34D',
    dark: '#F59E0B',
  },
  accent: {
    violet: {
      main: '#A78BFA',
      light: '#C4B5FD',
      dark: '#8B5CF6',
    },
    indigo: {
      main: '#818CF8',
      light: '#A5B4FC',
      dark: '#6366F1',
    },
  },
  overlay: {
    /** Translucent dark scrim for text legibility over photography. */
    scrim: 'rgba(11, 17, 32, 0.55)',
    scrimStrong: 'rgba(11, 17, 32, 0.75)',
    /** Translucent light surface for chips/controls over images. */
    glass: 'rgba(255, 255, 255, 0.08)',
    glassStrong: 'rgba(255, 255, 255, 0.16)',
  },
} as const;

export type Colors = typeof colors;
