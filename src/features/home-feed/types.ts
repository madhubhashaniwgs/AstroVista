/**
 * Types matching the Spaceflight News API v4 articles endpoint:
 * GET https://api.spaceflightnewsapi.net/v4/articles/
 */

export interface ArticleAuthor {
  name: string;
  socials?: unknown;
}

export interface Article {
  id: number;
  title: string;
  authors: ArticleAuthor[];
  url: string;
  image_url: string | null;
  news_site: string;
  summary: string;
  published_at: string;
  updated_at: string;
  featured: boolean;
  launches: unknown[];
  events: unknown[];
}

export interface ArticlesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Article[];
}
