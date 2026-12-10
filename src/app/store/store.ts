
import { configureStore } from '@reduxjs/toolkit';

import articleDetailsReducer from '../../features/article-details/articleDetailsSlice';
import authReducer from '../../features/authentication/authSlice';
import favouritesReducer from '../../features/favourites/favouritesSlice';
import homeFeedReducer from '../../features/home-feed/homeFeedSlice';

export const store = configureStore({
  reducer: {
    app: (state = { initialized: true }) => state,
    articleDetails: articleDetailsReducer,
    auth: authReducer,
    favourites: favouritesReducer,
    homeFeed: homeFeedReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
