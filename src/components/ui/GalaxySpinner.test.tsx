import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { View } from 'react-native';

import { GalaxySpinner } from './GalaxySpinner';

jest.mock('../../theme/ThemeContext', () => ({
  useTheme: () => ({ scheme: 'dark' }),
  useThemeColors: () => ({
    border: { subtle: '#334155' },
    primary: { light: '#7DD3FC', main: '#38BDF8' },
    accent: {
      violet: { main: '#A78BFA' },
      indigo: { main: '#818CF8' },
    },
  }),
}));

describe('GalaxySpinner', () => {
  it('renders a single rotating arc ring', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(<GalaxySpinner />);
    });

    const views = tree.root.findAllByType(View);
    // container + arc ring = 2 views
    expect(views.length).toBe(2);
  });

  it('is hidden from screen readers (parent announces progress)', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(<GalaxySpinner />);
    });

    const container = tree.root.findByProps({
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(container.props.accessibilityElementsHidden).toBe(true);
  });

  it('scales the ring to the requested size', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(<GalaxySpinner size={64} />);
    });

    const container = tree.root.findByProps({
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(container.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: 64, height: 64 }),
      ]),
    );
  });
});
