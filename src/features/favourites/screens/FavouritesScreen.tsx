import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
                color={colors.accent.violet.light}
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
            <>
              <Text style={styles.railTitle}>Recent Discoveries</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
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
            </>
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
    backgroundColor: colors.accent.violet.dark,
    borderWidth: 1,
    borderColor: colors.accent.violet.main,
  },
  countText: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.bold,
    color: colors.accent.violet.light,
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
