import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import { SectionHeader } from './SectionHeader';

function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(element);
  });
  return tree;
}

function allText(tree: ReactTestRenderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .join(' ');
}

describe('SectionHeader', () => {
  it('renders the title', () => {
    const tree = render(<SectionHeader title="Latest News" />);
    expect(allText(tree)).toContain('Latest News');
  });

  it('renders an optional subtitle', () => {
    const tree = render(
      <SectionHeader title="Latest" subtitle="Fresh from space" />,
    );
    expect(allText(tree)).toContain('Fresh from space');
  });

  it('renders and fires the optional action', () => {
    const onAction = jest.fn();
    const tree = render(
      <SectionHeader
        title="Trending"
        actionLabel="See all"
        onAction={onAction}
      />,
    );

    const action = tree.root.find(
      node =>
        typeof node.props.onPress === 'function' &&
        node.props.accessibilityLabel === 'See all',
    );
    act(() => {
      action.props.onPress();
    });

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('omits the action when no handler is provided', () => {
    const tree = render(
      <SectionHeader title="Latest" actionLabel="See all" />,
    );
    expect(allText(tree)).not.toContain('See all');
  });
});
