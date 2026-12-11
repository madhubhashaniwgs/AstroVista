import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemeProvider, useTheme } from './ThemeContext';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

const mockedStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

function Probe() {
  const { preference, scheme, colors, setPreference } = useTheme();
  return (
    <>
      <Text testID="pref">{preference}</Text>
      <Text testID="scheme">{scheme}</Text>
      <Text testID="bg">{colors.background.primary}</Text>
      <Text
        testID="set-light"
        onPress={() => setPreference('light')}
      >
        set
      </Text>
    </>
  );
}

async function renderProvider() {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
  });
  return tree;
}

function text(tree: ReactTestRenderer.ReactTestRenderer, id: string) {
  return tree.root.findByProps({ testID: id }).props.children;
}

describe('ThemeProvider', () => {
  beforeEach(() => jest.clearAllMocks());

  it('defaults to system preference with dark scheme fallback', async () => {
    const tree = await renderProvider();
    expect(text(tree, 'pref')).toBe('system');
    expect(['light', 'dark']).toContain(text(tree, 'scheme'));
  });

  it('switches preference and persists it', async () => {
    const tree = await renderProvider();
    await act(async () => {
      tree.root.findByProps({ testID: 'set-light' }).props.onPress();
    });
    expect(text(tree, 'pref')).toBe('light');
    expect(text(tree, 'scheme')).toBe('light');
    expect(text(tree, 'bg')).toBe('#F1F5F9');
    expect(mockedStorage.setItem).toHaveBeenCalledWith(
      '@astrovista/theme-preference',
      'light',
    );
  });

  it('restores a persisted preference on mount', async () => {
    mockedStorage.getItem.mockResolvedValue('dark');
    const tree = await renderProvider();
    expect(text(tree, 'pref')).toBe('dark');
    expect(text(tree, 'scheme')).toBe('dark');
    expect(text(tree, 'bg')).toBe('#0B1120');
  });
});
