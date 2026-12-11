module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|@react-navigation/.*|@reduxjs|react-redux|immer|use-sync-external-store|@react-native-vector-icons)/)',
  ],
};
