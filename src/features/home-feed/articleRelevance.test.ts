import {
  filterSpaceRelevantArticles,
  isSpaceRelevantArticle,
} from './articleRelevance';
import type { Article } from './types';

const BASE: Article = {
  id: 1,
  title: '',
  authors: [],
  url: 'https://example.com/1',
  image_url: null,
  news_site: 'NASA',
  summary: '',
  published_at: '2026-12-11T00:00:00Z',
  updated_at: '2026-12-11T00:00:00Z',
  featured: false,
  launches: [],
  events: [],
};

const article = (title: string, summary = '', newsSite = 'NASA'): Article => ({
  ...BASE,
  title,
  summary,
  news_site: newsSite,
});

describe('isSpaceRelevantArticle', () => {
  it.each([
    'Basic Object Motion',
    'Motion of Free Falling Object',
    'Free Fall without Air Resistance',
  ])('excludes the lesson article "%s"', title => {
    expect(isSpaceRelevantArticle(article(title))).toBe(false);
  });

  // NASA "Beginner's Guide to Aeronautics" bulk-import series — the
  // actual titles observed in the live API feed.
  it.each([
    'Historical Wind Tunnel Gallery',
    'Falling Object with Air Resistance',
    'Aircraft Motion – Newton’s first law',
    'Aircraft Translations',
    'Airplane Parts and Function',
    'Fuselage',
  ])('excludes Beginner’s Guide series article "%s" via summary marker', title => {
    expect(
      isSpaceRelevantArticle(
        article(
          title,
          'BEGINNER’S GUIDE TO AERONAUTICS This page explains the concept for students.',
        ),
      ),
    ).toBe(false);
  });

  it.each(["BEGINNER'S GUIDE TO AERONAUTICS", 'Beginner’s Guide to Aeronautics'])(
    'matches straight and curly apostrophes: %s',
    marker => {
      expect(
        isSpaceRelevantArticle(article('Fuselage', marker)),
      ).toBe(false);
    },
  );

  it.each([
    'This worksheet helps students explore orbits.',
    'A classroom activity about rocket trajectories.',
    'An educational resource for teachers.',
    'Designed for students learning about thrust.',
  ])('excludes articles whose summary carries marker: %s', summary => {
    expect(isSpaceRelevantArticle(article('Rocket News', summary))).toBe(false);
  });

  it.each([
    'Voyager 1 Telemetry Restored After Safe Mode',
    'JWST Measures Physics of Distant Galaxy Cluster',
    'New Theory on Black Hole Information Paradox',
    'Rocket Aerodynamics Tested in Wind Tunnel',
    'Aircraft Carrier Returns From Deployment',
  ])('keeps genuine space news that mentions physics/theory: %s', title => {
    expect(
      isSpaceRelevantArticle(
        article(title, 'Reporting on the latest mission developments.'),
      ),
    ).toBe(true);
  });

  it.each([
    ['NASA Artemis II Mission Updates', 'The crew capsule completed its translunar injection.'],
    ['Voyager 1 Resumes Communication After Reboot', 'Engineers restored telemetry from the probe.'],
    ['APOD: 2026 December 12 – Phaethon’s Brood', 'A stream of debris trails the asteroid.'],
    ['ESA Confirms First Themis Flight Test', 'The reusable rocket completed its maiden flight.'],
    ['SpaceX Launches Starship on Test Flight', 'The vehicle reached orbit before splashdown.'],
    ['NASA Historical Wind Tunnel Gallery', 'Decades of aeronautics research imagery.'],
  ])('keeps genuine space news: %s', (title, summary) => {
    expect(isSpaceRelevantArticle(article(title, summary))).toBe(true);
  });

  it('keeps articles with no lesson signal even without space keywords', () => {
    expect(
      isSpaceRelevantArticle(
        article('Weekly Industry Roundup', 'Markets and policy notes.', 'SpaceNews'),
      ),
    ).toBe(true);
  });

  it('keeps a lesson-like title when the summary carries space context', () => {
    expect(
      isSpaceRelevantArticle(
        article(
          'Motion of Free Falling Object',
          'NASA explains orbital mechanics for the Artemis capsule re-entry.',
        ),
      ),
    ).toBe(true);
  });

  it('does not mutate the input array', () => {
    const list = [article('Basic Object Motion'), article('Artemis II Update')];
    const copy = [...list];
    filterSpaceRelevantArticles(list);
    expect(list).toEqual(copy);
  });
});

describe('filterSpaceRelevantArticles', () => {
  it('drops lesson articles and keeps the rest in order', () => {
    const list = [
      article('Motion of Free Falling Object'),
      article('Artemis II Crew Returns Home'),
      article('Free Fall without Air Resistance'),
      article('Voyager 1 Telemetry Restored'),
    ];
    const filtered = filterSpaceRelevantArticles(list);
    expect(filtered.map(a => a.title)).toEqual([
      'Artemis II Crew Returns Home',
      'Voyager 1 Telemetry Restored',
    ]);
    // Original list untouched.
    expect(list).toHaveLength(4);
  });
});
