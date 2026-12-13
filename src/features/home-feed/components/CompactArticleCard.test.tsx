import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text, View } from 'react-native';

import { CompactArticleCard } from './CompactArticleCard';
import type { Article } from '../types';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

const ARTICLE: Article = {
  id: 2,
  title: 'Artemis II Completes Lunar Flyby',
  authors: [],
  url: 'https://example.com/2',
  image_url: null,
  news_site: 'Space.com',
  summary: 'Summary',
  published_at: '2026-12-02T00:00:00Z',
  updated_at: '2026-12-02T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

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

describe('CompactArticleCard', () => {
  it('renders title and metadata in a compact row', () => {
    const tree = render(
      <CompactArticleCard article={ARTICLE} onPress={jest.fn()} />,
    );
    const text = allText(tree);
    expect(text).toContain('Artemis II Completes Lunar Flyby');
    expect(text).toContain('Space.com');
  });

  it('renders the source and date as separate stacked meta lines', () => {
    const tree = render(
      <CompactArticleCard article={ARTICLE} onPress={jest.fn()} />,
    );
    const texts = tree.root.findAllByType(Text);
    const source = texts.find(node => node.props.children === 'Space.com');
    const date = texts.find(
      node => typeof node.props.children === 'string' && node.props.children.includes('2026'),
    );
    expect(source).toBeDefined();
    expect(date).toBeDefined();
    expect(source).not.toBe(date);
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const tree = render(
      <CompactArticleCard article={ARTICLE} onPress={onPress} />,
    );
    const card = tree.root.find(
      node =>
        typeof node.props.onPress === 'function' &&
        node.props.accessibilityRole === 'button',
    );
    act(() => {
      card.props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders the favourite control when provided', () => {
    const tree = render(
      <CompactArticleCard
        article={ARTICLE}
        onPress={jest.fn()}
        favorite={<View testID="fav" />}
      />,
    );
    expect(tree.root.findAllByProps({ testID: 'fav' }).length).toBeGreaterThan(0);
  });
});
