
import { configureStore } from '@reduxjs/toolkit';

import authReducer from '../../features/authentication/authSlice';

export const store = configureStore({
  reducer: {
    app: (state = { initialized: true }) => state,
    auth: authReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
