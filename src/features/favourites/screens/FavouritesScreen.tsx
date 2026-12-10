import React, { useCallback, useEffect } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type {
  MainTabParamList,
  RootStackParamList,
} from '../../../app/navigation/types';
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingState } from '../../../components/ui/LoadingState';
import { colors } from '../../../theme/tokens/colors';
import { spacing } from '../../../theme/tokens/spacing';
import { ArticleCard } from '../../home-feed/components/ArticleCard';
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

interface FavouriteRowProps {
  article: Article;
  onArticlePress: (itemId: number) => void;
}

const FavouriteRow = React.memo(function FavouriteRowComponent({
  article,
  onArticlePress,
}: FavouriteRowProps) {
  return (
    <ArticleCard
      article={article}
      onPress={() => onArticlePress(article.id)}
      favorite={<FavouriteButton article={article} />}
    />
  );
});

export function FavouritesScreen({ navigation }: FavouritesScreenProps) {
  const dispatch = useAppDispatch();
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

  const renderArticle = useCallback(
    ({ item }: { item: Article }) => (
      <FavouriteRow
        article={item}
        onArticlePress={handleArticlePress}
      />
    ),
    [handleArticlePress],
  );

  const keyExtractor = useCallback(
    (item: Article) => String(item.id),
    [],
  );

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
          title="No favourites yet"
          message="Tap the heart on an article to save it here."
        />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={articles}
      keyExtractor={keyExtractor}
      renderItem={renderArticle}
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
    backgroundColor: colors.background.secondary,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
});
