export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Favourites: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Details: {
    itemId: number;
  };
};
