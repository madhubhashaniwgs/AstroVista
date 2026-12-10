import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  clearFavourites,
  getFavouriteArticles,
  isFavouriteArticle,
  removeFavouriteArticle,
  saveFavouriteArticle,
} from './favouriteStorage';
import type { Article } from '../../home-feed/types';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

const mockedStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

const STORAGE_KEY = 'astrovista:favourites:v1';

function makeArticle(id: number, title = `Article ${id}`): Article {
  return {
    id,
    title,
    authors: [],
    url: `https://example.com/${id}`,
    image_url: null,
    news_site: 'Test',
    summary: 'Summary',
    published_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    featured: false,
    launches: [],
    events: [],
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedStorage.getItem.mockResolvedValue(null);
  mockedStorage.setItem.mockResolvedValue(undefined);
  mockedStorage.removeItem.mockResolvedValue(undefined);
});

describe('getFavouriteArticles', () => {
  it('returns an empty array when storage is empty', async () => {
    expect(await getFavouriteArticles()).toEqual([]);
    expect(mockedStorage.getItem).toHaveBeenCalledWith(STORAGE_KEY);
  });

  it('returns previously saved articles', async () => {
    const articles = [makeArticle(1), makeArticle(2)];
    mockedStorage.getItem.mockResolvedValue(JSON.stringify(articles));

    const result = await getFavouriteArticles();

    expect(result).toEqual(articles);
  });

  it('returns an empty array for malformed JSON', async () => {
    mockedStorage.getItem.mockResolvedValue('{not json');

    expect(await getFavouriteArticles()).toEqual([]);
  });

  it('returns an empty array for non-array JSON', async () => {
    mockedStorage.getItem.mockResolvedValue('{"id":1}');

    expect(await getFavouriteArticles()).toEqual([]);
  });

  it('drops malformed entries but keeps valid articles', async () => {
    mockedStorage.getItem.mockResolvedValue(
      JSON.stringify([makeArticle(1), { id: 'bad' }, makeArticle(3)]),
    );

    const result = await getFavouriteArticles();

    expect(result.map(a => a.id)).toEqual([1, 3]);
  });

  it('throws FavouriteStorageError when reading fails', async () => {
    mockedStorage.getItem.mockRejectedValue(new Error('io'));

    await expect(getFavouriteArticles()).rejects.toThrow(
      'Failed to read favourites.',
    );
  });
});

describe('saveFavouriteArticle', () => {
  it('saves a favourite article', async () => {
    const article = makeArticle(1);

    await saveFavouriteArticle(article);

    expect(mockedStorage.setItem).toHaveBeenCalledWith(
      STORAGE_KEY,
      JSON.stringify([article]),
    );
  });

  it('appends to existing favourites preserving them', async () => {
    mockedStorage.getItem.mockResolvedValue(
      JSON.stringify([makeArticle(1)]),
    );

    await saveFavouriteArticle(makeArticle(2));

    const saved = JSON.parse(
      mockedStorage.setItem.mock.calls[0][1] as string,
    ) as Article[];
    expect(saved.map(a => a.id)).toEqual([1, 2]);
  });

  it('does not duplicate an article with the same id', async () => {
    mockedStorage.getItem.mockResolvedValue(
      JSON.stringify([makeArticle(1, 'Old title')]),
    );

    await saveFavouriteArticle(makeArticle(1, 'New title'));

    const saved = JSON.parse(
      mockedStorage.setItem.mock.calls[0][1] as string,
    ) as Article[];
    expect(saved).toHaveLength(1);
    expect(saved[0].title).toBe('New title');
  });

  it('throws FavouriteStorageError when writing fails', async () => {
    mockedStorage.setItem.mockRejectedValue(new Error('io'));

    await expect(saveFavouriteArticle(makeArticle(1))).rejects.toThrow(
      'Failed to save favourites.',
    );
  });
});

describe('removeFavouriteArticle', () => {
  it('removes an article by id and preserves others', async () => {
    mockedStorage.getItem.mockResolvedValue(
      JSON.stringify([makeArticle(1), makeArticle(2), makeArticle(3)]),
    );

    await removeFavouriteArticle(2);

    const saved = JSON.parse(
      mockedStorage.setItem.mock.calls[0][1] as string,
    ) as Article[];
    expect(saved.map(a => a.id)).toEqual([1, 3]);
  });

  it('does not write when the id is absent', async () => {
    mockedStorage.getItem.mockResolvedValue(
      JSON.stringify([makeArticle(1)]),
    );

    await removeFavouriteArticle(99);

    expect(mockedStorage.setItem).not.toHaveBeenCalled();
  });

  it('throws FavouriteStorageError when reading fails', async () => {
    mockedStorage.getItem.mockRejectedValue(new Error('io'));

    await expect(removeFavouriteArticle(1)).rejects.toThrow(
      'Failed to read favourites.',
    );
  });
});

describe('isFavouriteArticle', () => {
  it('returns true when the article is saved', async () => {
    mockedStorage.getItem.mockResolvedValue(
      JSON.stringify([makeArticle(1)]),
    );

    expect(await isFavouriteArticle(1)).toBe(true);
    expect(await isFavouriteArticle(2)).toBe(false);
  });

  it('returns false when storage is empty', async () => {
    expect(await isFavouriteArticle(1)).toBe(false);
  });
});

describe('clearFavourites', () => {
  it('removes the storage entry', async () => {
    await clearFavourites();

    expect(mockedStorage.removeItem).toHaveBeenCalledWith(STORAGE_KEY);
  });

  it('throws FavouriteStorageError when clearing fails', async () => {
    mockedStorage.removeItem.mockRejectedValue(new Error('io'));

    await expect(clearFavourites()).rejects.toThrow(
      'Failed to clear favourites.',
    );
  });
});
