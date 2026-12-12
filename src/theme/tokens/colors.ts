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

type Widen<T> = {
  [K in keyof T]: T[K] extends string ? string : Widen<T[K]>;
};

export type Colors = Widen<typeof colors>;

export type ColorScheme = 'light' | 'dark';

/**
 * Light palette — intentionally designed (not an inversion): soft slate
 * surfaces, deep-navy text, and the same brand accent hues adjusted for
 * contrast on light backgrounds.
 */
export const lightColors: Colors = {
  background: {
    // Pale ice-blue screen — sits just below the #DCEEFF header so the
    // whole top region reads as one cohesive light-blue band.
    primary: '#EAF4FF',
    secondary: '#DCEAF8',
    elevated: '#FFFFFF',
  },
  surface: {
    // Clean white cards on the blue-tinted page.
    primary: '#FFFFFF',
    secondary: '#F0F7FE',
    tertiary: '#E2EFFB',
  },
  primary: {
    main: '#0284C7',
    light: '#38BDF8',
    dark: '#0369A1',
  },
  text: {
    primary: '#0F172A',
    secondary: '#334155',
    tertiary: '#475569',
    disabled: '#94A3B8',
    inverse: '#F8FAFC',
  },
  border: {
    subtle: '#D8E8F6',
    default: '#C2D9EE',
    strong: '#93BCE0',
  },
  success: {
    main: '#059669',
    light: '#34D399',
    dark: '#047857',
  },
  error: {
    main: '#DC2626',
    light: '#F87171',
    dark: '#B91C1C',
  },
  warning: {
    main: '#D97706',
    light: '#FBBF24',
    dark: '#B45309',
  },
  accent: {
    violet: {
      main: '#7C3AED',
      light: '#8B5CF6',
      dark: '#6D28D9',
    },
    indigo: {
      main: '#4F46E5',
      light: '#6366F1',
      dark: '#4338CA',
    },
  },
  overlay: {
    scrim: 'rgba(15, 23, 42, 0.35)',
    scrimStrong: 'rgba(15, 23, 42, 0.6)',
    // Pale-blue glass for controls over photography in light mode.
    glass: 'rgba(234, 244, 255, 0.6)',
    glassStrong: 'rgba(234, 244, 255, 0.8)',
  },
};

export function getColors(scheme: ColorScheme): Colors {
  return scheme === 'light' ? lightColors : colors;
}
