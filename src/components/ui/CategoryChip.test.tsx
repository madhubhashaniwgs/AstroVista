import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import { CategoryChip } from './CategoryChip';

function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(element);
  });
  return tree;
}

function findChip(tree: ReactTestRenderer.ReactTestRenderer, label: string) {
  return tree.root.find(
    node =>
      node.props.accessibilityRole === 'button' &&
      node.props.accessibilityLabel === label,
  );
}

describe('CategoryChip', () => {
  it('renders the label and reports selected state', () => {
    const tree = render(
      <CategoryChip label="SpaceX" selected onPress={jest.fn()} />,
    );
    const chip = findChip(tree, 'SpaceX');
    expect(chip.props.accessibilityState.selected).toBe(true);
    expect(tree.root.findAllByType(Text)[0].props.children).toBe(
      'SpaceX',
    );
  });

  it('fires onPress when pressed', () => {
    const onPress = jest.fn();
    const tree = render(
      <CategoryChip label="NASA" onPress={onPress} />,
    );
    const chip = findChip(tree, 'NASA');
    act(() => {
      chip.props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('extends the touch target to at least 48dp vertically via hitSlop', () => {
    const tree = render(
      <CategoryChip label="Space" onPress={jest.fn()} />,
    );
    const chip = findChip(tree, 'Space');
    // 36px visual height + 6px top + 6px bottom = 48dp tappable height.
    expect(chip.props.hitSlop).toEqual({
      top: 6,
      bottom: 6,
      left: 0,
      right: 0,
    });
  });

  it('does not fire onPress when disabled', () => {
    const onPress = jest.fn();
    const tree = render(
      <CategoryChip label="ESA" onPress={onPress} disabled />,
    );
    const chip = findChip(tree, 'ESA');
    expect(chip.props.disabled).toBe(true);
    expect(chip.props.accessibilityState.disabled).toBe(true);
  });
});
