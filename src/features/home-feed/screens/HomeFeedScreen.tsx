import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type {
  MainTabParamList,
  RootStackParamList,
} from '../../../app/navigation/types';
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingState } from '../../../components/ui/LoadingState';
import { colors } from '../../../theme/tokens/colors';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import { logoutUser } from '../../authentication/authSlice';
import {
  fetchHomeFeed,
  fetchNextPage,
  refreshHomeFeed,
} from '../homeFeedSlice';
import type { Article } from '../types';
import { ArticleCard } from '../components/ArticleCard';
import FavouriteButton from '../../favourites/components/FavouriteButton';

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

type HomeFeedScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function HomeFeedScreen({ navigation }: HomeFeedScreenProps) {
  const dispatch = useAppDispatch();
  const {
    status,
    articles,
    error,
    isRefreshing,
    hasMore,
    paginationStatus,
    paginationError,
  } = useAppSelector(state => state.homeFeed);

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchHomeFeed());
  }, [dispatch]);

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      // On success the auth slice resets state and declarative navigation
      // returns to the Login screen automatically.
      await dispatch(logoutUser()).unwrap();
    } catch (err) {
      // Secure token deletion failed — warn without claiming the stored
      // credentials were removed.
      setLogoutError(
        typeof err === 'string' ? err : 'Logout failed. Please try again.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleArticlePress = useCallback(
    (itemId: number) => {
      navigation.navigate('Details', { itemId });
    },
    [navigation],
  );

  const renderArticle = useCallback(
    ({ item }: { item: Article }) => (
      <ArticleRow article={item} onArticlePress={handleArticlePress} />
    ),
    [handleArticlePress],
  );

  const renderFooter = () => (
    <View style={styles.footer}>
      {logoutError ? (
        <Text style={styles.logoutError}>{logoutError}</Text>
      ) : null}
      <Button
        title="Log out"
        variant="outline"
        onPress={handleLogout}
        loading={isLoggingOut}
        disabled={isLoggingOut}
      />
    </View>
  );

  if (status === 'loading' || status === 'idle') {
    return (
      <View style={styles.screen}>
        <LoadingState message="Loading articles..." fullScreen />
        {renderFooter()}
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
        {renderFooter()}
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
        {renderFooter()}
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
      {paginationStatus === 'loading' ? (
        <ActivityIndicator
          size="small"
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
          <Text style={styles.paginationRetry}>Tap to retry</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={articles}
        keyExtractor={item => String(item.id)}
        renderItem={renderArticle}
        contentContainerStyle={styles.listContent}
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
            tintColor={colors.primary.main}
            colors={[colors.primary.main]}
          />
        }
      />
      {renderFooter()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  flex: {
    flex: 1,
  },
  listContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  footer: {
    alignItems: 'center',
    padding: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.background.secondary,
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
  paginationRetry: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.primary.main,
    textAlign: 'center',
    marginTop: spacing[1],
  },
  logoutError: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.error.main,
    textAlign: 'center',
    marginBottom: spacing[3],
  },
});
