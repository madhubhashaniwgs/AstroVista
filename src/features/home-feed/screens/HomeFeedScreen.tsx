import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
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
import { fetchHomeFeed } from '../homeFeedSlice';
import type { Article } from '../types';
import { ArticleCard } from '../components/ArticleCard';

type HomeFeedScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function HomeFeedScreen({ navigation }: HomeFeedScreenProps) {
  const dispatch = useAppDispatch();
  const { status, articles, error } = useAppSelector(
    state => state.homeFeed,
  );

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

  const renderArticle = ({ item }: { item: Article }) => (
    <ArticleCard
      article={item}
      onPress={() =>
        navigation.navigate('Details', { itemId: item.id })
      }
    />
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

  return (
    <View style={styles.screen}>
      <FlatList
        data={articles}
        keyExtractor={item => String(item.id)}
        renderItem={renderArticle}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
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
    gap: spacing[4],
    paddingBottom: spacing[8],
  },
  footer: {
    alignItems: 'center',
    padding: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.background.secondary,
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
