import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  Pressable,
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
import { CategoryChip } from '../../../components/ui/CategoryChip';
import { SearchBar } from '../../../components/ui/SearchBar';
import { articleMatchesQuery } from '../../../components/ui/searchUtils';
import { nextRailOffset } from '../../../components/ui/railScroll';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingState } from '../../../components/ui/LoadingState';
import { ArticleImage } from '../../home-feed/components/ArticleImage';
import { CompactArticleCard } from '../../home-feed/components/CompactArticleCard';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  filterArticlesByCategory,
  type ArticleCategory,
} from '../../home-feed/articleCategories';
import { formatPublishedDate } from '../../home-feed/articleFormat';
import type { Article } from '../../home-feed/types';
import { radius } from '../../../theme/tokens/radius';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import FavouriteButton from '../components/FavouriteButton';
import {
  loadFavourites,
  selectFavouriteArticles,
  selectFavouritesError,
  selectFavouritesStatus,
} from '../favouritesSlice';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

type FavouritesScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Favourites'>,
  NativeStackScreenProps<RootStackParamList>
>;

const THUMB_SIZE = 88;

/** True when published between start of yesterday and start of tomorrow (local time). */
function isRecentArticle(article: Article): boolean {
  const published = new Date(article.published_at).getTime();
  if (Number.isNaN(published)) {
    return false;
  }
  const startOfYesterday = new Date();
  startOfYesterday.setHours(0, 0, 0, 0);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const startOfTomorrow = new Date(startOfYesterday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 2);
  return published >= startOfYesterday.getTime() && published < startOfTomorrow.getTime();
}

type SavedRow =
  | { key: string; kind: 'article'; article: Article }
  | { key: string; kind: 'empty-filter' };

interface SavedArticleRowProps {
  article: Article;
  onArticlePress: (itemId: number) => void;
}

/** Compact saved-article row: thumbnail, title, meta, heart. */
const SavedArticleRow = React.memo(function SavedArticleRowComponent({
  article,
  onArticlePress,
}: SavedArticleRowProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.rowCard}>
      <Pressable
        style={({ pressed }) => [
          styles.rowPressable,
          pressed && styles.rowPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={article.title}
        onPress={() => onArticlePress(article.id)}
      >
        <ArticleImage
          uri={article.image_url}
          title={article.title}
          style={styles.thumb}
          iconSize={22}
        />
        <View style={styles.rowText}>
          <Text style={styles.rowTitle} numberOfLines={2}>
            {article.title}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {article.news_site} ·{' '}
            {formatPublishedDate(article.published_at)}
          </Text>
        </View>
      </Pressable>
      <FavouriteButton article={article} size={30} />
    </View>
  );
});

export function FavouritesScreen({ navigation }: FavouritesScreenProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const articles = useAppSelector(selectFavouriteArticles);
  const status = useAppSelector(selectFavouritesStatus);
  const error = useAppSelector(selectFavouritesError);
  const [selectedCategory, setSelectedCategory] =
    useState<ArticleCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // AppProviders already loads persisted favourites at startup; the thunk
  // condition makes this a no-op unless the initial load failed or has not
  // run yet, so there are no duplicate initialization requests.
  useEffect(() => {
    dispatch(loadFavourites());
  }, [dispatch]);

  const handleArticlePress = useCallback(
    (itemId: number) => {
      navigation.navigate('Details', { itemId });
    },
    [navigation],
  );

  // Category filter applies to both sections. Recent Discoveries shows up to
  // 6 articles published today or yesterday (newest first); rail IDs are
  // excluded from the main compact list so nothing repeats. Older saves
  // stay exclusively in the main list.
  const filteredArticles = useMemo(
    () =>
      filterArticlesByCategory(articles, selectedCategory).filter(a =>
        articleMatchesQuery(a, searchQuery),
      ),
    [articles, selectedCategory, searchQuery],
  );

  const recentArticles = useMemo(
    () =>
      filteredArticles
        .filter(isRecentArticle)
        .sort(
          (a, b) =>
            new Date(b.published_at).getTime() -
            new Date(a.published_at).getTime(),
        )
        .slice(0, 6),
    [filteredArticles],
  );
  const recentIds = useMemo(
    () => new Set(recentArticles.map(a => a.id)),
    [recentArticles],
  );

  const visibleArticles = useMemo(
    () => filteredArticles.filter(a => !recentIds.has(a.id)),
    [filteredArticles, recentIds],
  );

  const rows = useMemo<SavedRow[]>(() => {
    if (visibleArticles.length === 0) {
      return [{ key: 'empty-filter', kind: 'empty-filter' }];
    }
    return visibleArticles.map(article => ({
      key: `article-${article.id}`,
      kind: 'article' as const,
      article,
    }));
  }, [visibleArticles]);

  const renderRow = useCallback(
    ({ item }: { item: SavedRow }) => {
      if (item.kind === 'empty-filter') {
        const isSearching = searchQuery.trim().length > 0;
        return (
          <EmptyState
            icon="star"
            title={
              isSearching
                ? 'No saved articles match your search'
                : recentArticles.length > 0
                  ? 'Everything is featured above'
                  : 'Nothing saved in this topic'
            }
            message={
              isSearching
                ? 'Try a different search or category.'
                : recentArticles.length > 0
                  ? 'All matching saves are in Recent Discoveries.'
                  : 'Try another category or save more discoveries from Home.'
            }
            style={styles.emptyFilter}
          />
        );
      }
      return (
        <SavedArticleRow
          article={item.article}
          onArticlePress={handleArticlePress}
        />
      );
    },
    [handleArticlePress, recentArticles.length, searchQuery, styles],
  );

  const keyExtractor = useCallback((item: SavedRow) => item.key, []);

  // Recent Discoveries rail arrows — same pattern as the Home trending
  // rail: live offset in a ref, metrics in state for arrow enablement.
  const railScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const railScrollXRef = useRef(0);
  const [railScroll, setRailScroll] = useState({
    x: 0,
    viewWidth: 0,
    contentWidth: 0,
  });

  const railCanScrollLeft = railScroll.x > 4;
  const railCanScrollRight =
    railScroll.contentWidth === 0 ||
    railScroll.x + railScroll.viewWidth < railScroll.contentWidth - 4;

  const scrollRailBy = (direction: 1 | -1) => {
    const target = nextRailOffset(
      railScrollXRef.current,
      direction,
      Number.MAX_SAFE_INTEGER,
    );
    railScrollRef.current?.scrollTo({ x: target, animated: true });
  };

  const handleRailScroll = (event: {
    nativeEvent: {
      contentOffset: { x: number };
      layoutMeasurement: { width: number };
      contentSize: { width: number };
    };
  }) => {
    const { contentOffset, layoutMeasurement, contentSize } =
      event.nativeEvent;
    railScrollXRef.current = contentOffset.x;
    setRailScroll({
      x: contentOffset.x,
      viewWidth: layoutMeasurement.width,
      contentWidth: contentSize.width,
    });
  };

  const railThumbWidth =
    railScroll.contentWidth > 0 && railScroll.viewWidth > 0
      ? Math.max(
          24,
          (railScroll.viewWidth / railScroll.contentWidth) *
            railScroll.viewWidth,
        )
      : railScroll.viewWidth;
  const railThumbX =
    railScroll.contentWidth > railScroll.viewWidth
      ? ((railScroll.x /
          (railScroll.contentWidth - railScroll.viewWidth)) ||
          0) *
        (railScroll.viewWidth - railThumbWidth)
      : 0;

  if (status === 'loading' && articles.length === 0) {
    return (
      <View style={styles.screen}>
        <LoadingState message="Loading favourites..." fullScreen />
      </View>
    );
  }

  if (status === 'failed' && articles.length === 0) {
    return (
      <View style={styles.screen}>
        <View style={styles.errorContainer}>
          <View style={styles.errorIconBadge}>
            <Feather
              name="wifi-off"
              size={26}
              color={colors.error.main}
            />
          </View>
          <Text style={styles.errorTitle}>Unable to load favourites</Text>
          <Text style={styles.errorMessage}>
            {error ?? 'Something went wrong.'}
          </Text>
          <Pressable
            onPress={() => {
              dispatch(loadFavourites());
            }}
            accessibilityRole="button"
            accessibilityLabel="Tap to retry"
            style={({ pressed }) => [
              styles.retryRow,
              pressed && styles.retryRowPressed,
            ]}
          >
            <Feather
              name="refresh-cw"
              size={14}
              color={colors.primary.main}
            />
            <Text style={styles.retryText} numberOfLines={1}>
              Tap to retry
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (articles.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="star"
          title="Your universe is waiting"
          message="Save interesting discoveries from the Home feed and they'll appear here."
        />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: spacing[8] + insets.bottom },
      ]}
      data={rows}
      keyExtractor={keyExtractor}
      renderItem={renderRow}
      ListHeaderComponent={
        <View>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>Saved Universe</Text>
              <Text style={styles.subtitle}>
                Your personal collection of cosmic discoveries.
              </Text>
            </View>
            <View style={styles.countBadge}>
              <Feather
                name="star"
                size={14}
                color="#FFFFFF"
              />
              <Text style={styles.countText}>{articles.length}</Text>
            </View>
          </View>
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
                onPress={() => setSelectedCategory(category)}
              />
            ))}
          </ScrollView>
          <View style={styles.searchWrap}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search saved articles"
              accessibilityLabel="Search saved articles"
            />
          </View>
          {recentArticles.length > 0 ? (
            <View style={styles.rail}>
              <Text style={styles.railTitle}>Recent Discoveries</Text>
              <View style={styles.railArrowsRow}>
                <View style={styles.railArrows}>
                  <Pressable
                    onPress={() => scrollRailBy(-1)}
                    disabled={!railCanScrollLeft}
                    accessibilityRole="button"
                    accessibilityLabel="Scroll recent discoveries left"
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.railArrow,
                      !railCanScrollLeft && styles.railArrowDisabled,
                      pressed && railCanScrollLeft && styles.railArrowPressed,
                    ]}
                  >
                    <Feather
                      name="chevron-left"
                      size={16}
                      color={colors.text.secondary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => scrollRailBy(1)}
                    disabled={!railCanScrollRight}
                    accessibilityRole="button"
                    accessibilityLabel="Scroll recent discoveries right"
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.railArrow,
                      !railCanScrollRight && styles.railArrowDisabled,
                      pressed && railCanScrollRight && styles.railArrowPressed,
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
                ref={railScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
                onScroll={handleRailScroll}
                onContentSizeChange={w =>
                  setRailScroll(prev => ({
                    ...prev,
                    contentWidth: w,
                  }))
                }
                scrollEventThrottle={16}
              >
                {recentArticles.map(article => (
                  <CompactArticleCard
                    key={article.id}
                    article={article}
                    onPress={() => handleArticlePress(article.id)}
                    favorite={
                      <FavouriteButton article={article} size={28} />
                    }
                  />
                ))}
              </ScrollView>
              <View style={styles.railFooter}>
                <View style={styles.railTrack} pointerEvents="none">
                  <View
                    style={[
                      styles.railThumb,
                      {
                        width: railThumbWidth,
                        transform: [{ translateX: railThumbX }],
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      }
      showsVerticalScrollIndicator={false}
      initialNumToRender={10}
      maxToRenderPerBatch={8}
      windowSize={7}
      updateCellsBatchingPeriod={50}
      removeClippedSubviews={false}
    />
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  content: {
    padding: spacing[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[3],
  },
  headerText: {
    flex: 1,
    marginRight: spacing[3],
  },
  title: {
    fontSize: fontSizes['2xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights['2xl'],
    letterSpacing: letterSpacing.tight,
    color: colors.text.primary,
  },
  subtitle: {
    marginTop: spacing[1],
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    // Fixed deep purple in both themes — the dark palette's violet.main
    // (#A78BFA) is too pale for the badge; #7C3AED matches light mode.
    backgroundColor: '#7C3AED',
  },
  countText: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: '#FFFFFF',
  },
  searchWrap: {
    marginTop: spacing[3],
    // Breathing room between the search field and the rail/list below.
    marginBottom: spacing[4],
  },
  chipRow: {
    gap: spacing[2],
    paddingBottom: spacing[3],
    paddingRight: spacing[4],
  },
  rail: {
    marginBottom: spacing[2],
  },
  railArrowsRow: {
    alignItems: 'flex-end',
    marginBottom: spacing[2],
  },
  railFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[2],
  },
  railArrows: {
    flexDirection: 'row',
    flexShrink: 0,
    gap: spacing[1],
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
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.surface.secondary,
    overflow: 'hidden',
  },
  railThumb: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primary.main,
  },
  railTitle: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.wide,
    color: colors.text.secondary,
    textTransform: 'uppercase',
    marginBottom: spacing[3],
  },
  emptyFilter: {
    paddingVertical: spacing[10],
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
  },
  errorIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    marginBottom: spacing[4],
  },
  errorTitle: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.lg,
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
    textAlign: 'center',
  },
  errorMessage: {
    marginTop: spacing[2],
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  retryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
    marginTop: spacing[5],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[6],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.secondary,
    minWidth: 140,
  },
  retryRowPressed: {
    opacity: 0.75,
  },
  retryText: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.primary.main,
    flexShrink: 0,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface.secondary,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing[3],
    marginBottom: spacing[3],
    gap: spacing[3],
  },
  rowPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  rowPressed: {
    opacity: 0.75,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.lg,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
    marginBottom: spacing[1],
  },
  rowMeta: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.xs,
    letterSpacing: letterSpacing.normal,
    color: colors.text.tertiary,
  },
});
