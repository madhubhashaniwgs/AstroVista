import {
  articleMatchesCategory,
  filterArticlesByCategory,
} from './articleCategories';
import type { Article } from './types';

function makeArticle(
  id: number,
  title: string,
  summary = 'A summary.',
  newsSite = 'Space Daily',
): Article {
  return {
    id,
    title,
    authors: [],
    url: `https://example.com/${id}`,
    image_url: null,
    news_site: newsSite,
    summary,
    published_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    featured: false,
    launches: [],
    events: [],
  };
}

const ASTRONOMY = makeArticle(
  1,
  'Webb Telescope Reveals New Exoplanet Atmosphere',
  'Astronomers using the James Webb Space Telescope studied the exoplanet.',
);
const MISSIONS = makeArticle(
  2,
  'NASA Artemis Mission Launches Orion Capsule to the Moon',
  'The Artemis II crew began its mission with a successful launch.',
  'NASA',
);
const TECHNOLOGY = makeArticle(
  3,
  'New Ion Engine Propulsion System Tested in Orbit',
  'Engineers demonstrated advanced propulsion and autonomous software.',
);
const SPACE_GENERAL = makeArticle(
  4,
  'Space Industry Sees Record Satellite Contract Awards',
  'Companies announced new satellite deals and expanded ground networks.',
);
const UNRELATED = makeArticle(
  5,
  'Local Community Garden Wins Regional Prize',
  'Neighbors planted tomatoes and shared recipes.',
);

describe('articleMatchesCategory', () => {
  it('matches astronomy articles by title and summary keywords', () => {
    expect(articleMatchesCategory(ASTRONOMY, 'astronomy')).toBe(true);
    expect(articleMatchesCategory(ASTRONOMY, 'missions')).toBe(false);
    expect(articleMatchesCategory(ASTRONOMY, 'technology')).toBe(false);
  });

  it('matches mission articles including NASA news_site', () => {
    expect(articleMatchesCategory(MISSIONS, 'missions')).toBe(true);
    // Missions articles are excluded from the residual Space bucket.
    expect(articleMatchesCategory(MISSIONS, 'space')).toBe(false);
  });

  it('matches technology articles', () => {
    expect(articleMatchesCategory(TECHNOLOGY, 'technology')).toBe(true);
  });

  it('matches general space-industry articles under Space', () => {
    expect(articleMatchesCategory(SPACE_GENERAL, 'space')).toBe(true);
    // Articles matching a more specific category are excluded from the
    // general Space bucket so each chip yields a distinct feed.
    expect(articleMatchesCategory(MISSIONS, 'space')).toBe(false);
    expect(articleMatchesCategory(ASTRONOMY, 'space')).toBe(false);
    expect(articleMatchesCategory(TECHNOLOGY, 'space')).toBe(false);
  });

  it('does not match unrelated content', () => {
    for (const category of [
      'space',
      'astronomy',
      'missions',
      'technology',
    ] as const) {
      expect(articleMatchesCategory(UNRELATED, category)).toBe(false);
    }
  });

  it('matches everything under All', () => {
    for (const article of [
      ASTRONOMY,
      MISSIONS,
      TECHNOLOGY,
      SPACE_GENERAL,
      UNRELATED,
    ]) {
      expect(articleMatchesCategory(article, 'all')).toBe(true);
    }
  });
});

describe('filterArticlesByCategory', () => {
  const articles = [
    ASTRONOMY,
    MISSIONS,
    TECHNOLOGY,
    SPACE_GENERAL,
    UNRELATED,
  ];

  it('returns all articles for the All category', () => {
    expect(filterArticlesByCategory(articles, 'all')).toHaveLength(5);
  });

  it('filters to matching articles only', () => {
    expect(
      filterArticlesByCategory(articles, 'astronomy').map(a => a.id),
    ).toEqual([1]);
    expect(
      filterArticlesByCategory(articles, 'missions').map(a => a.id),
    ).toEqual([2]);
    expect(
      filterArticlesByCategory(articles, 'technology').map(a => a.id),
    ).toEqual([3]);
    // Space is now the residual bucket: only article 4 qualifies.
    expect(
      filterArticlesByCategory(articles, 'space').map(a => a.id),
    ).toEqual([4]);
  });
});
