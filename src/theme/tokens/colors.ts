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
} as const;

export type Colors = typeof colors;
