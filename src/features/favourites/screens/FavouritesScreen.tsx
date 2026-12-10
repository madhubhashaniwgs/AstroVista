import React, { useCallback, useEffect, useMemo } from 'react';
import {
  FlatList,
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
import { LoadingState } from '../../../components/ui/LoadingState';
import { SectionHeader } from '../../../components/ui/SectionHeader';
import { colors } from '../../../theme/tokens/colors';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import {
  bestArticleTopic,
  TOPIC_LABELS,
  TOPIC_ORDER,
  type ArticleTopic,
} from '../../home-feed/articleCategories';
import { ArticleCard } from '../../home-feed/components/ArticleCard';
import { CompactArticleCard } from '../../home-feed/components/CompactArticleCard';
import type { Article } from '../../home-feed/types';
import FavouriteButton from '../components/FavouriteButton';
import {
  loadFavourites,
  selectFavouriteArticles,
  selectFavouritesError,
  selectFavouritesStatus,
} from '../favouritesSlice';

type FavouritesScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Favourites'>,
  NativeStackScreenProps<RootStackParamList>
>;

/** Number of newest saves showcased in the Recently Saved rail. */
const RECENT_COUNT = 6;

type SavedRow =
  | { key: string; kind: 'recent' }
  | { key: string; kind: 'topic-header'; topic: ArticleTopic }
  | { key: string; kind: 'article'; article: Article };

interface RecentRailProps {
  articles: Article[];
  onArticlePress: (itemId: number) => void;
}

const RecentRail = React.memo(function RecentRailComponent({
  articles,
  onArticlePress,
}: RecentRailProps) {
  return (
    <View style={styles.rail}>
      <SectionHeader title="Recently Saved" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.railContent}
      >
        {articles.map(article => (
          <CompactArticleCard
            key={article.id}
            article={article}
            onPress={() => onArticlePress(article.id)}
            favorite={<FavouriteButton article={article} size={28} />}
          />
        ))}
      </ScrollView>
    </View>
  );
});

interface SavedRowViewProps {
  row: SavedRow;
  recent: Article[];
  onArticlePress: (itemId: number) => void;
}

function SavedRowView({ row, recent, onArticlePress }: SavedRowViewProps) {
  switch (row.kind) {
    case 'recent':
      return (
        <RecentRail articles={recent} onArticlePress={onArticlePress} />
      );
    case 'topic-header':
      return (
        <View style={styles.topicHeader}>
          <SectionHeader title={TOPIC_LABELS[row.topic]} />
        </View>
      );
    default:
      return (
        <ArticleCard
          article={row.article}
          onPress={() => onArticlePress(row.article.id)}
          favorite={<FavouriteButton article={row.article} />}
        />
      );
  }
}

export function FavouritesScreen({ navigation }: FavouritesScreenProps) {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const articles = useAppSelector(selectFavouriteArticles);
  const status = useAppSelector(selectFavouritesStatus);
  const error = useAppSelector(selectFavouritesError);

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

  // Saved order is append-order (persistence model unchanged); the newest
  // saves sit at the end, so the rail shows the tail reversed.
  const recent = useMemo(
    () => articles.slice(-RECENT_COUNT).reverse(),
    [articles],
  );

  // Deterministic single-topic grouping: every saved article lands in
  // exactly one topic via bestArticleTopic; empty topics are omitted.
  const rows = useMemo<SavedRow[]>(() => {
    const result: SavedRow[] = [{ key: 'recent', kind: 'recent' }];
    const byTopic = new Map<ArticleTopic, Article[]>();
    for (const article of articles) {
      const topic = bestArticleTopic(article);
      const list = byTopic.get(topic) ?? [];
      list.push(article);
      byTopic.set(topic, list);
    }
    for (const topic of TOPIC_ORDER) {
      const group = byTopic.get(topic);
      if (!group || group.length === 0) {
        continue;
      }
      result.push({
        key: `topic-${topic}`,
        kind: 'topic-header',
        topic,
      });
      for (const article of group) {
        result.push({
          key: `article-${article.id}`,
          kind: 'article',
          article,
        });
      }
    }
    return result;
  }, [articles]);

  const renderRow = useCallback(
    ({ item }: { item: SavedRow }) => (
      <SavedRowView
        row={item}
        recent={recent}
        onArticlePress={handleArticlePress}
      />
    ),
    [recent, handleArticlePress],
  );

  const keyExtractor = useCallback((item: SavedRow) => item.key, []);

  if (status === 'loading' && articles.length === 0) {
    return (
      <View style={styles.screen}>
        <LoadingState message="Loading favourites..." />
      </View>
    );
  }

  if (status === 'failed' && articles.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title="Unable to load favourites"
          message={error ?? 'Something went wrong.'}
          actionLabel="Retry"
          onAction={() => {
            dispatch(loadFavourites());
          }}
        />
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
      }
      showsVerticalScrollIndicator={false}
      initialNumToRender={8}
      maxToRenderPerBatch={5}
      windowSize={7}
      updateCellsBatchingPeriod={50}
      removeClippedSubviews={false}
    />
  );
}

const styles = StyleSheet.create({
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
    marginBottom: spacing[4],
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
    borderRadius: 999,
    backgroundColor: colors.accent.violet.dark,
    borderWidth: 1,
    borderColor: colors.accent.violet.main,
  },
  countText: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.bold,
    color: colors.accent.violet.light,
  },
  rail: {
    marginBottom: spacing[2],
  },
  railContent: {
    gap: spacing[3],
    paddingRight: spacing[4],
  },
  topicHeader: {
    marginTop: spacing[5],
    marginBottom: spacing[3],
  },
});
