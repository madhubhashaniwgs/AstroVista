
import { configureStore } from '@reduxjs/toolkit';

import authReducer from '../../features/authentication/authSlice';
import homeFeedReducer from '../../features/home-feed/homeFeedSlice';

export const store = configureStore({
  reducer: {
    app: (state = { initialized: true }) => state,
    auth: authReducer,
    homeFeed: homeFeedReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
