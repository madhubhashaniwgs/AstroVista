import type { Article } from './types';

/**
 * Client-side category classification.
 *
 * The Spaceflight News API does not expose category/tag fields, so articles
 * are matched against curated keyword sets built from `title`, `summary`
 * and `news_site`. An article may legitimately match several categories
 * (e.g. a Mars mission is both "Missions" and "Space"); each chip is an
 * independent filter, not a partition. No article is assigned randomly —
 * unmatched articles simply don't appear under a specific category.
 */

export type ArticleCategory =
  | 'all'
  | 'space'
  | 'astronomy'
  | 'missions'
  | 'technology';

export const CATEGORY_LABELS: Record<ArticleCategory, string> = {
  all: 'All',
  space: 'Space',
  astronomy: 'Astronomy',
  missions: 'Missions',
  technology: 'Technology',
};

export const CATEGORY_ORDER: ArticleCategory[] = [
  'all',
  'space',
  'astronomy',
  'missions',
  'technology',
];

const ASTRONOMY_PATTERN =
  /telescope|galaxy|galaxies|star cluster|exoplanet|\bplanet|\bplanets|black hole|nebula|pulsar|quasar|supernova|eclipse|asteroid|comet|meteor|aurora|cosmos|universe|observatory|jwst|james webb|hubble|roman space telescope|chandra|\balma\b|kepler|\btess\b|light[- ]year|spectroscop|astrobiology|astro|solar system|night sky|stargaz|constellation|cosmic|dark matter|dark energy/i;

const MISSIONS_PATTERN =
  /mission|launch|liftoff|blastoff|countdown|artemis|orion|starship|new glenn|astronaut|\bcrew\b|\biss\b|space station|expedition|\beva\b|spacewalk|docking|landing|touchdown|launchpad|pad 39|rocket|booster|payload|orbit insertion|flyby|encounter|\barriv|depart|reentry|re-entry|splashdown|trans[- ]lunar|lunar orbit|mars orbit|voyager|lander|rover|probe|capsule|satellite deployment|nasa|spacex|blue origin|rocket lab|relativity|astra|isro|\besa\b|jaxa|cnsa|ariane|soyuz|long march|falcon|atlas|electron|starliner|dragon|cygnus|progress|soyuz/i;

const TECHNOLOGY_PATTERN =
  /artificial intelligence|\bai\b|machine learning|software|\bchip|quantum|robot|drone|battery|solar panel|propulsion|ion engine|materials|composite|3d print|additive manufacturing|simulation|algorithm|autonomous|computer|data center|sensor|antenna|laser|plasma|avionics|cybersecurity|encryption|firmware|hardware/i;

const SPACE_PATTERN =
  /space|nasa|spacex|blue origin|rocket lab|relativity|astra|isro|\besa\b|jaxa|cnsa|satellite|spacecraft|orbit|astronaut|lunar|moon|mars|deep space|spaceflight|space flight|exploration|booster|capsule|lander|rover|probe|voyager|artemis|starship|galactic|orbital/i;

function articleText(article: Article): string {
  // news_site is deliberately excluded: generic outlets (e.g. "Space
  // Daily") appear on unrelated articles and would match every keyword.
  return `${article.title} ${article.summary}`;
}

export function articleMatchesCategory(
  article: Article,
  category: ArticleCategory,
): boolean {
  if (category === 'all') {
    return true;
  }
  const text = articleText(article);
  switch (category) {
    case 'astronomy':
      return ASTRONOMY_PATTERN.test(text);
    case 'missions':
      return MISSIONS_PATTERN.test(text);
    case 'technology':
      return TECHNOLOGY_PATTERN.test(text);
    case 'space':
      // "Space" is the general/industry bucket: space-related articles
      // that don't fit the more specific Astronomy/Missions/Technology
      // categories. Without this exclusion the broad pattern matched
      // nearly every article, making Space ≈ All.
      return (
        SPACE_PATTERN.test(text) &&
        !ASTRONOMY_PATTERN.test(text) &&
        !MISSIONS_PATTERN.test(text) &&
        !TECHNOLOGY_PATTERN.test(text)
      );
    default:
      return true;
  }
}

/**
 * Strong, category-specific terms used to rank featured candidates.
 * An article can match a broad category filter yet be a poor hero for it
 * (e.g. a space-station research piece matching both Missions and
 * Technology); scoring lets the *most on-topic* article win the hero slot.
 */
const MISSIONS_STRONG =
  /artemis|orion|starship|new glenn|launch|liftoff|blastoff|countdown|astronaut|\bcrew\b|\biss\b|space station|expedition|\beva\b|spacewalk|docking|landing|touchdown|launchpad|splashdown|trans[- ]lunar|lunar orbit|mars orbit|voyager|lander|rover|probe|capsule|nasa|spacex|blue origin|rocket lab|relativity|isro|\besa\b|jaxa|cnsa|ariane|soyuz|long march|falcon|atlas|electron|starliner|dragon|cygnus|progress/gi;

const TECHNOLOGY_STRONG =
  /artificial intelligence|\bai\b|machine learning|software|\bchip|quantum|robot|drone|battery|solar panel|propulsion|ion engine|materials|composite|3d print|additive manufacturing|simulation|algorithm|autonomous|computer|data center|sensor|antenna|laser|plasma|avionics|cybersecurity|encryption|firmware|hardware|engineering|innovation|invention|patent/gi;

function countMatches(pattern: RegExp, text: string): number {
  return (text.match(pattern) ?? []).length;
}

/**
 * Relevance score for featured selection. Higher = more on-topic for the
 * category. Returns 0 for categories without a dedicated scorer.
 */
export function articleRelevanceScore(
  article: Article,
  category: ArticleCategory,
): number {
  const text = articleText(article);
  switch (category) {
    case 'missions':
      return countMatches(MISSIONS_STRONG, text);
    case 'technology':
      return countMatches(TECHNOLOGY_STRONG, text);
    default:
      return 0;
  }
}

/**
 * Picks a random featured candidate from the already-filtered list.
 * For Missions/Technology the pool is restricted to positively-scored
 * articles when any exist, keeping the hero on-topic. The previously
 * selected id is excluded when alternatives exist so consecutive picks
 * differ. Called only from effects/handlers — never during render.
 */
export type ArticleTopic = 'space' | 'astronomy' | 'missions' | 'technology';

export const TOPIC_ORDER: ArticleTopic[] = [
  'space',
  'astronomy',
  'missions',
  'technology',
];

export const TOPIC_LABELS: Record<ArticleTopic, string> = {
  space: 'Space',
  astronomy: 'Astronomy',
  missions: 'Missions',
  technology: 'Technology',
};

/**
 * Assigns an article to exactly one topic for grouped displays (e.g. the
 * Saved Universe screen). Candidates are the topics the article matches;
 * the winner is the highest relevance score (Missions/Technology have
 * dedicated scorers, others score 0 and lose ties to earlier topics in
 * TOPIC_FEEDBACK_ORDER). Articles matching nothing fall back to 'space'
 * since the feed is space-science content. Deterministic — no randomness.
 */
const TOPIC_PREFERENCE: ArticleTopic[] = [
  'missions',
  'technology',
  'astronomy',
  'space',
];

export function bestArticleTopic(article: Article): ArticleTopic {
  let best: ArticleTopic = 'space';
  let bestScore = -1;
  for (const topic of TOPIC_PREFERENCE) {
    if (!articleMatchesCategory(article, topic)) {
      continue;
    }
    const score = articleRelevanceScore(article, topic);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}

export function pickRandomFeaturedId(
  articles: Article[],
  category: ArticleCategory,
  excludeId?: number | null,
): number | null {
  if (articles.length === 0) {
    return null;
  }

  let pool = articles;
  if (category === 'missions' || category === 'technology') {
    const scored = articles.filter(
      article => articleRelevanceScore(article, category) > 0,
    );
    if (scored.length > 0) {
      pool = scored;
    }
  }

  if (pool.length === 1) {
    return pool[0].id;
  }

  const candidates =
    excludeId == null
      ? pool
      : pool.filter(article => article.id !== excludeId);
  const finalPool = candidates.length > 0 ? candidates : pool;
  return finalPool[
    Math.floor(Math.random() * finalPool.length)
  ].id;
}

export function filterArticlesByCategory(
  articles: Article[],
  category: ArticleCategory,
): Article[] {
  if (category === 'all') {
    return articles;
  }
  return articles.filter(article =>
    articleMatchesCategory(article, category),
  );
}
