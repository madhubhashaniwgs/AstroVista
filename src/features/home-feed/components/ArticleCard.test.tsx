import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Image, Text } from 'react-native';

import { ArticleCard } from './ArticleCard';
import type { Article } from '../types';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

const BASE_ARTICLE: Article = {
  id: 1,
  title: 'Test Article',
  authors: [],
  url: 'https://example.com',
  image_url: 'https://example.com/image.png',
  news_site: 'Test Site',
  summary: 'A normal summary.',
  published_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

function renderCard(article: Partial<Article> = {}) {
  const merged = { ...BASE_ARTICLE, ...article };
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <ArticleCard article={merged} onPress={() => {}} />,
    );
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

describe('ArticleCard', () => {
  it('shows the placeholder when image_url is null', () => {
    const tree = renderCard({ image_url: null });

    expect(tree.root.findAllByType(Image)).toHaveLength(0);
  });

  it('falls back to the placeholder when the image fails to load', () => {
    const tree = renderCard();
    const image = tree.root.findByType(Image);

    act(() => {
      image.props.onError();
    });

    expect(tree.root.findAllByType(Image)).toHaveLength(0);
  });

  it('strips the trailing API attribution boilerplate from summaries', () => {
    const tree = renderCard({
      summary:
        'Real summary content here.\nThe post Test Article appeared first on Test Site.',
    });

    const text = allText(tree);
    expect(text).toContain('Real summary content here.');
    expect(text).not.toContain('appeared first on');
  });

  it('keeps legitimate summary content that merely mentions posting', () => {
    const tree = renderCard({
      summary: 'The post was delayed by weather conditions.',
    });

    expect(allText(tree)).toContain(
      'The post was delayed by weather conditions.',
    );
  });

  it('shows a friendly label for invalid publication dates', () => {
    const tree = renderCard({ published_at: 'not-a-date' });

    expect(allText(tree)).toContain('Date unavailable');
  });
});
