import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type {
  MainTabParamList,
  RootStackParamList,
} from '../../../app/navigation/types';
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { EmptyState } from '../../../components/ui/EmptyState';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import {
  fetchHomeFeed,
  fetchNextPage,
  refreshHomeFeed,
} from '../homeFeedSlice';
import type { Article } from '../types';
import { ArticleCard } from '../components/ArticleCard';
import { CompactArticleCard } from '../components/CompactArticleCard';
import { FeaturedArticleCard } from '../components/FeaturedArticleCard';
import { SectionHeader } from '../../../components/ui/SectionHeader';
import { SearchBar } from '../../../components/ui/SearchBar';
import { articleMatchesQuery } from '../../../components/ui/searchUtils';
import { nextRailOffset } from '../../../components/ui/railScroll';

// Re-exported for existing tests; the implementation lives in railScroll.
export { nextRailOffset };
import { filterSpaceRelevantArticles } from '../articleRelevance';
import { CategoryChip } from '../../../components/ui/CategoryChip';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  articleRelevanceScore,
  filterArticlesByCategory,
  pickRandomFeaturedId,
  type ArticleCategory,
} from '../articleCategories';
import FavouriteButton from '../../favourites/components/FavouriteButton';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

interface ArticleRowProps {
  article: Article;
  onArticlePress: (itemId: number) => void;
}

// Memoized row: pagination/refresh state changes re-render the screen, but
// unchanged articles keep their props (immer preserves object identity) so
// React.memo skips re-rendering every mounted card — including its Image.
const ArticleRow = React.memo(function ArticleRowComponent({
  article,
  onArticlePress,
}: ArticleRowProps) {
  return (
    <ArticleCard
      article={article}
      onPress={() => onArticlePress(article.id)}
      favorite={<FavouriteButton article={article} />}
    />
  );
});

interface CompactRowProps {
  article: Article;
  onArticlePress: (itemId: number) => void;
}

const CompactRow = React.memo(function CompactRowComponent({
  article,
  onArticlePress,
}: CompactRowProps) {
  return (
    <CompactArticleCard
      article={article}
      onPress={() => onArticlePress(article.id)}
      favorite={<FavouriteButton article={article} size={28} />}
    />
  );
});

interface TrendingRailProps {
  articles: Article[];
  onArticlePress: (itemId: number) => void;
}

// Horizontal ScrollView rather than a nested FlatList: the rail is a
// fixed-size snapshot, so plain views avoid a second virtualized list
// inside the feed's FlatList cell. Arrow controls + a progress indicator
// make the horizontal affordance discoverable; touch swipe is unchanged.
const TrendingRail = React.memo(function TrendingRailComponent({
  articles,
  onArticlePress,
}: TrendingRailProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const scrollRef = React.useRef<React.ComponentRef<typeof ScrollView>>(
    null,
  );
  // Mirror of the live scroll offset in a ref: arrow presses must use the
  // *actual* position, not React state which can lag behind onScroll.
  const scrollXRef = React.useRef(0);
  const [scroll, setScroll] = React.useState({
    x: 0,
    viewWidth: 0,
    contentWidth: 0,
  });

  const canScrollLeft = scroll.x > 4;
  // Unknown content width (pre-layout) is treated as scrollable so the
  // arrow is usable immediately; once metrics arrive it disables at the
  // true end of the rail.
  const canScrollRight =
    scroll.contentWidth === 0 ||
    scroll.x + scroll.viewWidth < scroll.contentWidth - 4;

  const updateMetrics = (
    viewWidth: number,
    contentWidth: number,
  ) => {
    setScroll(prev => ({
      ...prev,
      viewWidth: viewWidth || prev.viewWidth,
      contentWidth: contentWidth || prev.contentWidth,
    }));
  };

  const scrollBy = (direction: 1 | -1) => {
    // Scroll by one card step from the live position; the native
    // ScrollView clamps at the true content end, so JS-side layout
    // metrics (which can be 0 inside a FlatList cell) must not gate
    // the target offset.
    const target = nextRailOffset(
      scrollXRef.current,
      direction,
      Number.MAX_SAFE_INTEGER,
    );
    scrollRef.current?.scrollTo({ x: target, animated: true });
  };

  const handleScroll = (event: {
    nativeEvent: {
      contentOffset: { x: number };
      layoutMeasurement: { width: number };
      contentSize: { width: number };
    };
  }) => {
    const { contentOffset, layoutMeasurement, contentSize } =
      event.nativeEvent;
    scrollXRef.current = contentOffset.x;
    setScroll({
      x: contentOffset.x,
      viewWidth: layoutMeasurement.width,
      contentWidth: contentSize.width,
    });
  };

  // Progress thumb for the indicator bar.
  const trackWidth = scroll.viewWidth;
  const thumbWidth =
    scroll.contentWidth > 0
      ? Math.max(
          24,
          (scroll.viewWidth / scroll.contentWidth) * trackWidth,
        )
      : trackWidth;
  const thumbX =
    scroll.contentWidth > scroll.viewWidth
      ? ((scroll.x /
          (scroll.contentWidth - scroll.viewWidth)) ||
          0) *
        (trackWidth - thumbWidth)
      : 0;

  return (
    <View style={styles.rail}>
      <View style={styles.railHeader}>
        {/* flex:1 wrapper constrains SectionHeader (whose textGroup is
            flex:1) so it cannot squeeze the arrows off the row. */}
        <View style={styles.railTitle}>
          <SectionHeader title="Trending in Space" />
        </View>
        <View style={styles.railArrows}>
          <Pressable
            onPress={() => scrollBy(-1)}
            disabled={!canScrollLeft}
            accessibilityRole="button"
            accessibilityLabel="Scroll trending articles left"
            hitSlop={6}
            style={({ pressed }) => [
              styles.railArrow,
              !canScrollLeft && styles.railArrowDisabled,
              pressed && canScrollLeft && styles.railArrowPressed,
            ]}
          >
            <Feather
              name="chevron-left"
              size={16}
              color={colors.text.secondary}
            />
          </Pressable>
          <Pressable
            onPress={() => scrollBy(1)}
            disabled={!canScrollRight}
            accessibilityRole="button"
            accessibilityLabel="Scroll trending articles right"
            hitSlop={6}
            style={({ pressed }) => [
              styles.railArrow,
              !canScrollRight && styles.railArrowDisabled,
              pressed && canScrollRight && styles.railArrowPressed,
            ]}
          >
            <Feather
              name="chevron-right"
              size={16}
              color={colors.text.secondary}
            />
          </Pressable>
        </View>
      </View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.railContent}
        onScroll={handleScroll}
        onLayout={event =>
          updateMetrics(
            event.nativeEvent.layout.width,
            scroll.contentWidth,
          )
        }
        onContentSizeChange={w =>
          updateMetrics(scroll.viewWidth, w)
        }
        scrollEventThrottle={16}
      >
        {articles.map(article => (
          <CompactRow
            key={article.id}
            article={article}
            onArticlePress={onArticlePress}
          />
        ))}
      </ScrollView>
      <View style={styles.railTrack} pointerEvents="none">
        <View
          style={[
            styles.railThumb,
            {
              width: thumbWidth,
              transform: [{ translateX: thumbX }],
            },
          ]}
        />
      </View>
    </View>
  );
});

/**
 * Featured selection: `featured`-flagged articles win for All/Space/
 * Astronomy. For Missions and Technology the filtered set can contain
 * articles that match the broad filter but are off-topic for the hero
 * (e.g. one article legitimately matching both categories), so candidates
 * are ranked by category-specific keyword relevance. Ties prefer a
 * `featured` flag, then feed order. No randomness, no data changes.
 */
export function pickFeaturedArticle(
  articles: Article[],
  category: ArticleCategory,
): Article {
  if (category !== 'missions' && category !== 'technology') {
    return articles.find(article => article.featured) ?? articles[0];
  }

  let best = articles[0];
  let bestScore = -1;
  let bestFlagged = best.featured;
  for (const article of articles) {
    const score = articleRelevanceScore(article, category);
    if (
      score > bestScore ||
      (score === bestScore && article.featured && !bestFlagged)
    ) {
      best = article;
      bestScore = score;
      bestFlagged = article.featured;
    }
  }
  return best;
}

/** Number of newest non-featured articles shown in the trending rail. */
const TRENDING_COUNT = 8;
// Minimum relevant articles before auto-paging resumes; low enough that
// a normal page never triggers it, high enough that a lesson-heavy page
// doesn't leave the feed looking empty.
const MIN_VISIBLE_ARTICLES = 4;

type FeedRow =
  | { key: string; kind: 'featured'; article: Article }
  | { key: string; kind: 'rail'; articles: Article[] }
  | { key: string; kind: 'section'; title: string }
  | { key: string; kind: 'article'; article: Article }
  | { key: string; kind: 'empty-category' };

/**
 * Maps the flat article list into editorial rows: one featured hero, a
 * trending rail, then the remaining articles as standard cards. The
 * featured article is removed from the rest so it renders exactly once;
 * ordering is otherwise preserved.
 */
function buildFeedRows(
  articles: Article[],
  category: ArticleCategory = 'all',
  featuredId?: number | null,
): FeedRow[] {
  if (articles.length === 0) {
    return [];
  }

  // A state-held random pick wins when it still exists in the filtered
  // set; otherwise fall back to the deterministic selector.
  const featured =
    (featuredId != null
      ? articles.find(article => article.id === featuredId)
      : undefined) ?? pickFeaturedArticle(articles, category);
  const rest = articles.filter(article => article.id !== featured.id);
  const trending = rest.slice(0, TRENDING_COUNT);
  const latest = rest.slice(TRENDING_COUNT);

  const rows: FeedRow[] = [
    { key: `featured-${featured.id}`, kind: 'featured', article: featured },
  ];

  if (trending.length > 0) {
    rows.push({ key: 'trending-rail', kind: 'rail', articles: trending });
  }
  if (latest.length > 0) {
    rows.push({
      key: 'section-latest',
      kind: 'section',
      title: 'Latest Discoveries',
    });
    for (const article of latest) {
      rows.push({ key: `article-${article.id}`, kind: 'article', article });
    }
  }

  return rows;
}

interface FeedHeaderProps {
  selectedCategory: ArticleCategory;
  onSelectCategory: (category: ArticleCategory) => void;
  searchQuery: string;
  onSearchChange: (text: string) => void;
}

function FeedHeader({
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
}: FeedHeaderProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View>
      <WelcomeHeader />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {CATEGORY_ORDER.map(category => (
          <CategoryChip
            key={category}
            label={CATEGORY_LABELS[category]}
            selected={category === selectedCategory}
            onPress={() => onSelectCategory(category)}
          />
        ))}
      </ScrollView>
      <View style={styles.searchWrap}>
        <SearchBar
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Search articles"
          accessibilityLabel="Search articles"
        />
      </View>
    </View>
  );
}

function WelcomeHeader() {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.welcome}>
      <View style={styles.welcomeIcon}>
        <Feather name="star" size={22} color={colors.primary.main} />
      </View>
      <View style={styles.welcomeText}>
        <Text style={styles.welcomeTitle}>AstroVista</Text>
        <Text style={styles.welcomeSubtitle}>
          Explore the latest in space &amp; science
        </Text>
      </View>
    </View>
  );
}

type HomeFeedScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function HomeFeedScreen({ navigation }: HomeFeedScreenProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const {
    status,
    articles,
    error,
    isRefreshing,
    hasMore,
    paginationStatus,
    paginationError,
  } = useAppSelector(state => state.homeFeed);

  const [selectedCategory, setSelectedCategory] =
    useState<ArticleCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  // Random featured pick — state only, so it stays stable across
  // re-renders/scrolls; Math.random never runs during render.
  const [featuredId, setFeaturedId] = useState<number | null>(null);

  useEffect(() => {
    dispatch(fetchHomeFeed());
  }, [dispatch]);

  const handleArticlePress = useCallback(
    (itemId: number) => {
      navigation.navigate('Details', { itemId });
    },
    [navigation],
  );

  // Filtering is a pure client-side view over the accumulated articles —
  // pagination state (nextOffset, hasMore) is untouched, so switching
  // categories never resets or corrupts the feed.
  // Relevance filter is also a pure view — the raw `articles` array in
  // Redux keeps every API result; excluded lesson content never mutates
  // pagination state (nextOffset, hasMore).
  const relevantArticles = React.useMemo(
    () => filterSpaceRelevantArticles(articles),
    [articles],
  );

  const visibleArticles = React.useMemo(
    () =>
      filterArticlesByCategory(relevantArticles, selectedCategory).filter(a =>
        articleMatchesQuery(a, searchQuery),
      ),
    [relevantArticles, selectedCategory, searchQuery],
  );

  // If relevance filtering leaves the feed too thin, keep paging through
  // the API until enough eligible articles exist. Dedup and offsets are
  // handled inside fetchNextPage, so this can't double-fetch or corrupt
  // pagination.
  React.useEffect(() => {
    if (
      relevantArticles.length < MIN_VISIBLE_ARTICLES &&
      hasMore &&
      paginationStatus === 'idle' &&
      !isRefreshing &&
      status === 'succeeded'
    ) {
      dispatch(fetchNextPage());
    }
  }, [
    relevantArticles.length,
    hasMore,
    paginationStatus,
    isRefreshing,
    status,
    dispatch,
  ]);

  // True while the relevance filter is thin and more API pages are
  // expected — keeps the footer spinner continuous across sequential
  // auto-fetches instead of blinking at every page boundary.
  const autoPaging =
    status === 'succeeded' &&
    hasMore &&
    !isRefreshing &&
    relevantArticles.length < MIN_VISIBLE_ARTICLES;

  const feedRows = React.useMemo(() => {
    if (visibleArticles.length === 0) {
      return [{ key: 'empty-category', kind: 'empty-category' } as FeedRow];
    }
    return buildFeedRows(visibleArticles, selectedCategory, featuredId);
  }, [visibleArticles, selectedCategory, featuredId]);

  // Re-pick the featured article only on: initial load, category change,
  // or a *successful* pull-to-refresh. A failed refresh keeps the same
  // `articles` reference, so the pick is preserved. Pagination appends
  // articles without touching isRefreshing, so it never re-picks.
  const prevCategoryRef = React.useRef(selectedCategory);
  const prevRefreshingRef = React.useRef(isRefreshing);
  const prevArticlesRef = React.useRef(articles);
  React.useEffect(() => {
    const categoryChanged =
      prevCategoryRef.current !== selectedCategory;
    const refreshSucceeded =
      prevRefreshingRef.current &&
      !isRefreshing &&
      articles !== prevArticlesRef.current;
    prevCategoryRef.current = selectedCategory;
    prevRefreshingRef.current = isRefreshing;
    prevArticlesRef.current = articles;

    if (categoryChanged || refreshSucceeded || featuredId === null) {
      setFeaturedId(prev =>
        pickRandomFeaturedId(visibleArticles, selectedCategory, prev),
      );
    }
  }, [
    selectedCategory,
    visibleArticles,
    articles,
    isRefreshing,
    featuredId,
  ]);

  const renderFeedRow = useCallback(
    ({ item }: { item: FeedRow }) => {
      switch (item.kind) {
        case 'featured':
          return (
            <FeaturedArticleCard
              article={item.article}
              onPress={() => handleArticlePress(item.article.id)}
              favorite={
                <FavouriteButton article={item.article} />
              }
            />
          );
        case 'rail':
          return (
            <TrendingRail
              articles={item.articles}
              onArticlePress={handleArticlePress}
            />
          );
        case 'section':
          return (
            <View style={styles.sectionHeader}>
              <SectionHeader title={item.title} />
            </View>
          );
        case 'empty-category': {
          const isSearching = searchQuery.trim().length > 0;
          return (
            <EmptyState
              title={
                isSearching
                  ? 'No articles match your search'
                  : 'No articles in this category'
              }
              message={
                isSearching
                  ? 'Try a different search or category.'
                  : 'Try another category or check back after the next page loads.'
              }
              style={styles.emptyCategory}
            />
          );
        }
        default:
          return (
            <ArticleRow
              article={item.article}
              onArticlePress={handleArticlePress}
            />
          );
      }
    },
    [handleArticlePress, styles, searchQuery],
  );

  const keyExtractor = useCallback((item: FeedRow) => item.key, []);

  // While auto-paging is still filling an empty Latest Discoveries feed
  // (first page(s) contained only filtered-out content), keep the
  // centered loader mounted instead of flashing the empty-category
  // EmptyState — the footer spinner only exists once the list renders,
  // so without this the indicator appears to blink between the two.
  const latestDiscoveriesLoading = autoPaging && visibleArticles.length === 0;

  if (
    status === 'loading' ||
    status === 'idle' ||
    latestDiscoveriesLoading
  ) {
    // Same native indicator as pull-to-refresh: a single continuously
    // rotating arc on a white disc, theme-accent colored, centered.
    return (
      <View
        style={[styles.screen, styles.initialLoading]}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading articles..."
      >
        <View style={styles.initialLoaderDisc}>
          <ActivityIndicator
            size={44}
            color={colors.primary.main}
          />
        </View>
        <Text style={[styles.initialLoadingText, { color: colors.text.secondary }]}>
          Loading articles...
        </Text>
      </View>
    );
  }

  if (status === 'failed' && articles.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title="Unable to load articles"
          message={error ?? 'Something went wrong.'}
          actionLabel="Retry"
          onAction={() => dispatch(fetchHomeFeed())}
          style={styles.flex}
        />
      </View>
    );
  }

  if (articles.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title="No articles yet"
          message="Check back soon for the latest space news."
          style={styles.flex}
        />
      </View>
    );
  }

  // 'succeeded' (and 'failed' with previously loaded articles) render the
  // list so a failed refresh never blanks visible content.

  const handleEndReached = () => {
    // Only auto-fetch from the idle state. When a page request has failed,
    // retrying here on every end-reached event caused an offline request
    // loop: the footer kept swapping spinner/error, which blinked the
    // message and made the scroll position jump. Retry is explicit via
    // the footer button instead.
    if (hasMore && paginationStatus === 'idle' && !isRefreshing) {
      dispatch(fetchNextPage());
    }
  };

  const renderListFooter = () => (
    <View>
      {error ? <Text style={styles.refreshError}>{error}</Text> : null}
      {paginationStatus === 'loading' ||
      (autoPaging && paginationStatus !== 'failed') ? (
        <ActivityIndicator
          size={36}
          color={colors.primary.main}
          style={styles.paginationLoader}
        />
      ) : null}
      {paginationStatus === 'failed' ? (
        <Pressable
          onPress={() => dispatch(fetchNextPage())}
          accessibilityRole="button"
          accessibilityLabel="Retry loading more articles"
          style={styles.paginationError}
        >
          <Text style={styles.paginationErrorText}>
            {paginationError ?? 'Failed to load more articles.'}
          </Text>
          <View style={styles.paginationRetryRow}>
            <Feather
              name="refresh-cw"
              size={14}
              color={colors.primary.main}
            />
            <Text style={styles.paginationRetry} numberOfLines={1}>
              Tap to retry
            </Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={feedRows}
        keyExtractor={keyExtractor}
        renderItem={renderFeedRow}
        ListHeaderComponent={
          <FeedHeader
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        }
        contentContainerStyle={[
          styles.listContent,
          // Extra bottom room so the last card clears the tab bar and
          // gesture inset without a large dead zone.
          { paddingBottom: spacing[8] + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        // The default windowSize (21 viewports ≈ 200+ image cards) made
        // every state update re-render the whole mounted window —
        // VirtualizedList logged "slow to update" at ~5s per update,
        // which is what made scrolling stutter and jump. A smaller
        // window plus batched rendering keeps the JS thread responsive.
        windowSize={7}
        maxToRenderPerBatch={5}
        updateCellsBatchingPeriod={50}
        initialNumToRender={8}
        // Android's clipped-subviews optimization mis-clips Pressable+Image
        // cells on Fabric, producing visible jumps/flicker while scrolling.
        removeClippedSubviews={false}
        // Pass a rendered element, not the function itself: a new function
        // identity each render would make VirtualizedList treat the footer
        // as a new component type, remounting it on every state change.
        // That remount changed the footer height, retriggered
        // onEndReached (chained page fetches + scroll jumps) and caused
        // the pull-to-refresh jump.
        ListFooterComponent={renderListFooter()}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              dispatch(refreshHomeFeed());
            }}
            // White circle backdrop with a light-blue spinner, matching
            // the loading indicators' white-disc treatment.
            tintColor="#55A9F5"
            colors={['#55A9F5']}
            progressBackgroundColor="#FFFFFF"
          />
        }
      />
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  initialLoading: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialLoaderDisc: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15, 23, 42, 0.12)',
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  initialLoadingText: {
    marginTop: spacing[4],
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    textAlign: 'center',
  },
  flex: {
    flex: 1,
  },
  listContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  welcome: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[5],
  },
  welcomeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
  },
  welcomeText: {
    flex: 1,
  },
  welcomeTitle: {
    fontSize: fontSizes['2xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights['2xl'],
    letterSpacing: letterSpacing.tight,
    color: colors.text.primary,
  },
  welcomeSubtitle: {
    marginTop: spacing[1],
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.tertiary,
  },
  searchWrap: {
    marginTop: spacing[3],
    // Breathing room between the search field and the first feed card.
    marginBottom: spacing[4],
  },
  chipRow: {
    gap: spacing[2],
    // Comfortable breathing room between the category chips and the
    // Featured hero card below.
    paddingBottom: spacing[5],
    paddingRight: spacing[4],
  },
  emptyCategory: {
    paddingVertical: spacing[12],
  },
  rail: {
    marginBottom: spacing[2],
  },
  railHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  railTitle: {
    flex: 1,
    marginRight: spacing[2],
  },
  railArrows: {
    flexDirection: 'row',
    flexShrink: 0,
    gap: spacing[1],
    marginBottom: spacing[3],
  },
  railArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.secondary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  railArrowDisabled: {
    opacity: 0.35,
  },
  railArrowPressed: {
    backgroundColor: colors.surface.tertiary,
  },
  railTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.surface.secondary,
    marginTop: spacing[2],
    marginHorizontal: spacing[1],
    overflow: 'hidden',
  },
  railThumb: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primary.main,
  },
  railContent: {
    paddingRight: spacing[4],
  },
  sectionHeader: {
    marginTop: spacing[5],
    marginBottom: spacing[3],
  },
  refreshError: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.error.main,
    textAlign: 'center',
    paddingVertical: spacing[3],
  },
  paginationLoader: {
    alignSelf: 'center',
    paddingVertical: spacing[4],
  },
  paginationError: {
    alignItems: 'center',
    paddingVertical: spacing[4],
  },
  paginationErrorText: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.error.main,
    textAlign: 'center',
  },
  paginationRetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
    marginTop: spacing[3],
    paddingHorizontal: spacing[4],
  },
  paginationRetry: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.primary.main,
    textAlign: 'center',
    flexShrink: 0,
  },
});
