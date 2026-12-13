import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { SearchBar } from './SearchBar';
import { articleMatchesQuery } from './searchUtils';
import type { Article } from '../../features/home-feed/types';

jest.mock('@react-native-vector-icons/feather', () => 'Feather');

const ARTICLE = {
  id: 1,
  title: 'JWST Captures Stellar Nursery',
  summary: 'A new image reveals star formation.',
  news_site: 'Space.com',
} as Article;

describe('articleMatchesQuery', () => {
  it('matches case-insensitively on title', () => {
    expect(articleMatchesQuery(ARTICLE, 'jwst')).toBe(true);
    expect(articleMatchesQuery(ARTICLE, 'NURSERY')).toBe(true);
  });

  it('matches partial text in summary and news site', () => {
    expect(articleMatchesQuery(ARTICLE, 'formation')).toBe(true);
    expect(articleMatchesQuery(ARTICLE, 'space')).toBe(true);
  });

  it('returns false for non-matching queries', () => {
    expect(articleMatchesQuery(ARTICLE, 'mars rover')).toBe(false);
  });

  it('empty/whitespace query matches everything', () => {
    expect(articleMatchesQuery(ARTICLE, '   ')).toBe(true);
  });
});

describe('SearchBar', () => {
  it('renders search icon, calls onChangeText, and clears', async () => {
    const onChangeText = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(
        <SearchBar value="jwst" onChangeText={onChangeText} />,
      );
    });
    const input = tree.root.findByProps({
      accessibilityLabel: 'Search',
    });
    expect(input.props.value).toBe('jwst');

    await act(async () => {
      input.props.onChangeText('hub');
    });
    expect(onChangeText).toHaveBeenCalledWith('hub');

    const clear = tree.root.findByProps({
      accessibilityLabel: 'Clear search',
    });
    await act(async () => {
      clear.props.onPress();
    });
    expect(onChangeText).toHaveBeenCalledWith('');
  });

  it('hides the clear action when the field is empty', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(
        <SearchBar value="" onChangeText={jest.fn()} />,
      );
    });
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Clear search' }),
    ).toHaveLength(0);
  });
});
