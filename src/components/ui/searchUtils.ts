import type { Article } from '../../features/home-feed/types';

/** Case-insensitive partial match on title, summary, and news site. */
export function articleMatchesQuery(article: Article, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) {
    return true;
  }
  return [article.title, article.summary, article.news_site].some(
    field => typeof field === 'string' && field.toLowerCase().includes(q),
  );
}
