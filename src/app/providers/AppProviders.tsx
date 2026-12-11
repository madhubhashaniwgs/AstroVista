import React, { useEffect } from 'react';
import { NativeModules, StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { store } from '../store/store';
import { loadFavourites } from '../../features/favourites/favouritesSlice';
import { ThemeProvider, useTheme } from '../../theme/ThemeContext';

/**
 * Keeps the Android status bar icon contrast in sync with the theme.
 * RN 0.88's StatusBar exposes no background-color API — the bar shows the
 * app window background, which matches the themed screen background.
 * `barStyle` is what makes the clock/battery/icons readable.
 */
function ThemedStatusBar() {
  const { scheme } = useTheme();
  const isLightScheme = scheme === 'light';

  // RN StatusBar's barStyle is unreliable under enforced edge-to-edge
  // (targetSdk 35+); drive the native WindowInsetsController directly.
  useEffect(() => {
    const systemUi = NativeModules.SystemUi as
      | { setLightStatusBarIcons?: (enabled: boolean) => void }
      | undefined;
    systemUi?.setLightStatusBarIcons?.(isLightScheme);
  }, [isLightScheme]);

  return (
    <StatusBar
      animated
      barStyle={isLightScheme ? 'dark-content' : 'light-content'}
    />
  );
}

type AppProvidersProps = {
  children: React.ReactNode;
};

export default function AppProviders({ children }: AppProvidersProps) {
  const dispatch = store.dispatch;

  // Load persisted favourites once on app start; the thunk's condition
  // guard prevents duplicate initialization requests.
  useEffect(() => {
    dispatch(loadFavourites());
  }, [dispatch]);

  return (
    <Provider store={store}>
      <ThemeProvider>
        <ThemedStatusBar />
        <SafeAreaProvider>{children}</SafeAreaProvider>
      </ThemeProvider>
    </Provider>
  );
}
