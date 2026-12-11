import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  getColors,
  type ColorScheme,
  type Colors,
} from './tokens/colors';

export type ThemePreference = 'light' | 'dark' | 'system';

const STORAGE_KEY = '@astrovista/theme-preference';

interface ThemeContextValue {
  /** User's selected preference (persisted). */
  preference: ThemePreference;
  /** Effective scheme after resolving 'system' via the device. */
  scheme: ColorScheme;
  /** Resolved color palette for the effective scheme. */
  colors: Colors;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] =
    useState<ThemePreference>('system');

  // Restore the persisted preference once on mount.
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(value => {
        if (!cancelled && isThemePreference(value)) {
          setPreferenceState(value);
        }
      })
      .catch(() => {
        // Corrupt/missing storage → keep the 'system' default.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {
      // Persistence failure is non-fatal; the in-memory choice still applies.
    });
  }, []);

  const scheme: ColorScheme =
    preference === 'system'
      ? systemScheme === 'light'
        ? 'light'
        : 'dark'
      : preference;

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      scheme,
      colors: getColors(scheme),
      setPreference,
    }),
    [preference, scheme, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// Fallback used when a component renders outside a ThemeProvider (e.g.
// isolated unit tests): dark palette + no-op setter.
const FALLBACK: ThemeContextValue = {
  preference: 'system',
  scheme: 'dark',
  colors: getColors('dark'),
  setPreference: () => {},
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext) ?? FALLBACK;
}

/** Returns the resolved color palette for the current theme. */
export function useThemeColors(): Colors {
  return useTheme().colors;
}
