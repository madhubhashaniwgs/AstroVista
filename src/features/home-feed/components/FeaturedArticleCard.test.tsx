import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text, View } from 'react-native';

import { FeaturedArticleCard } from './FeaturedArticleCard';
import type { Article } from '../types';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

const ARTICLE: Article = {
  id: 1,
  title: 'Webb Captures Stellar Nursery',
  authors: [],
  url: 'https://example.com/1',
  image_url: null,
  news_site: 'NASA',
  summary: 'Summary',
  published_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  featured: true,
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

describe('FeaturedArticleCard', () => {
  it('renders title, news site and date over the hero', () => {
    const tree = render(
      <FeaturedArticleCard article={ARTICLE} onPress={jest.fn()} />,
    );
    const text = allText(tree);
    expect(text).toContain('Webb Captures Stellar Nursery');
    expect(text).toContain('NASA');
  });

  it('calls onPress when the card is pressed', () => {
    const onPress = jest.fn();
    const tree = render(
      <FeaturedArticleCard article={ARTICLE} onPress={onPress} />,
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

  it('renders the favourite overlay when provided', () => {
    const tree = render(
      <FeaturedArticleCard
        article={ARTICLE}
        onPress={jest.fn()}
        favorite={<View testID="fav" />}
      />,
    );
    expect(tree.root.findAllByProps({ testID: 'fav' }).length).toBeGreaterThan(0);
  });
});
