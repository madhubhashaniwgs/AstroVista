import AsyncStorage from '@react-native-async-storage/async-storage';

import { isValidArticle } from '../../home-feed/api/homeFeedApi';
import type { Article } from '../../home-feed/types';

/**
 * Favourites persistence backed by AsyncStorage.
 * Articles are stored as a single JSON array under one key; entries are
 * deduplicated by article ID. This service is intentionally independent of
 * UI and Redux — state management belongs to the Favourites feature slice.
 */

const FAVOURITES_STORAGE_KEY = 'astrovista:favourites:v1';

/** Error thrown when a favourites storage operation fails. */
export class FavouriteStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FavouriteStorageError';
  }
}

function parseStoredArticles(raw: string | null): Article[] {
  if (raw === null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    // Drop malformed entries defensively; keep every valid article.
    return parsed.filter(isValidArticle);
  } catch {
    return [];
  }
}

async function readFavourites(): Promise<Article[]> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(FAVOURITES_STORAGE_KEY);
  } catch {
    throw new FavouriteStorageError('Failed to read favourites.');
  }
  return parseStoredArticles(raw);
}

async function writeFavourites(articles: Article[]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      FAVOURITES_STORAGE_KEY,
      JSON.stringify(articles),
    );
  } catch {
    throw new FavouriteStorageError('Failed to save favourites.');
  }
}

/** Returns all saved favourite articles (empty array when none exist). */
export async function getFavouriteArticles(): Promise<Article[]> {
  return readFavourites();
}

/**
 * Saves an article as a favourite. If an article with the same ID already
 * exists it is replaced in place; all other favourites are preserved.
 */
export async function saveFavouriteArticle(article: Article): Promise<void> {
  const articles = await readFavourites();
  const index = articles.findIndex(existing => existing.id === article.id);
  if (index === -1) {
    articles.push(article);
  } else {
    articles[index] = article;
  }
  await writeFavourites(articles);
}

/** Removes the favourite with the given article ID, if present. */
export async function removeFavouriteArticle(id: number): Promise<void> {
  const articles = await readFavourites();
  const remaining = articles.filter(article => article.id !== id);
  if (remaining.length !== articles.length) {
    await writeFavourites(remaining);
  }
}

/** Returns true when an article with the given ID is favourited. */
export async function isFavouriteArticle(id: number): Promise<boolean> {
  const articles = await readFavourites();
  return articles.some(article => article.id === id);
}

/** Removes every saved favourite (useful for testing/maintenance). */
export async function clearFavourites(): Promise<void> {
  try {
    await AsyncStorage.removeItem(FAVOURITES_STORAGE_KEY);
  } catch {
    throw new FavouriteStorageError('Failed to clear favourites.');
  }
}
