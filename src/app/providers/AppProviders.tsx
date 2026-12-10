import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { store } from '../store/store';
import { loadFavourites } from '../../features/favourites/favouritesSlice';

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
      <SafeAreaProvider>{children}</SafeAreaProvider>
    </Provider>
  );
}
