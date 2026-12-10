import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../../app/navigation/types';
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
import {
  cleanSummary,
  formatPublishedDate,
} from '../../home-feed/articleFormat';
import { fetchArticleDetails } from '../articleDetailsSlice';
import FavouriteButton from '../../favourites/components/FavouriteButton';

type ArticleDetailsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Details'
>;

export function ArticleDetailsScreen({
  route,
}: ArticleDetailsScreenProps) {
  const { itemId } = route.params;
  const dispatch = useAppDispatch();
  const { article, status, error, articleId } =
    useAppSelector(state => state.articleDetails);

  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchArticleDetails(itemId));
  }, [dispatch, itemId]);

  const openArticle = async () => {
    if (!article) {
      return;
    }
    setLinkError(null);
    try {
      await Linking.openURL(article.url);
    } catch {
      setLinkError('Unable to open the article link.');
    }
  };

  // The slice clears `article` on pending and tags state with the
  // requested id, so a mismatch can only happen mid-switch — treat it as
  // loading rather than showing stale content.
  const isCurrent = articleId === itemId;

  if (status === 'loading' || status === 'idle' || !isCurrent) {
    return (
      <View style={styles.screen}>
        <LoadingState message="Loading article..." fullScreen />
      </View>
    );
  }

  if (status === 'failed' || !article) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title="Unable to load article"
          message={error ?? 'This article could not be loaded.'}
          actionLabel="Retry"
          onAction={() => dispatch(fetchArticleDetails(itemId))}
          style={styles.flex}
        />
      </View>
    );
  }

  const authorNames = article.authors
    .map(author => author.name)
    .filter(Boolean)
    .join(', ');

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {article.image_url ? (
        <Image
          source={{ uri: article.image_url }}
          style={styles.heroImage}
          resizeMode="cover"
          accessibilityLabel={article.title}
          fadeDuration={0}
        />
      ) : (
        <View style={[styles.heroImage, styles.heroPlaceholder]}>
          <Feather name="image" size={32} color={colors.text.tertiary} />
        </View>
      )}

      <View style={styles.titleRow}>
        <Text style={styles.title}>{article.title}</Text>
        <FavouriteButton article={article} />
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Feather name="globe" size={12} color={colors.text.tertiary} />
          <Text style={styles.metaText} numberOfLines={1}>
            {article.news_site}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Feather name="calendar" size={12} color={colors.text.tertiary} />
          <Text style={styles.metaText}>
            {formatPublishedDate(article.published_at)}
          </Text>
        </View>
      </View>

      {authorNames ? (
        <View style={styles.metaItem}>
          <Feather name="users" size={12} color={colors.text.tertiary} />
          <Text style={styles.metaText} numberOfLines={2}>
            {authorNames}
          </Text>
        </View>
      ) : null}

      <Text style={styles.summary}>{cleanSummary(article.summary)}</Text>

      {linkError ? <Text style={styles.error}>{linkError}</Text> : null}

      <Button
        title="Read full article"
        variant="primary"
        onPress={openArticle}
      />
    </ScrollView>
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
  content: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  heroImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: spacing[4],
    backgroundColor: colors.surface.secondary,
  },
  heroPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  title: {
    flex: 1,
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.xl,
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    marginBottom: spacing[2],
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    flexShrink: 1,
    marginBottom: spacing[2],
  },
  metaText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.xs,
    letterSpacing: letterSpacing.normal,
    color: colors.text.tertiary,
    flexShrink: 1,
  },
  summary: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
    marginTop: spacing[3],
    marginBottom: spacing[6],
  },
  error: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.error.main,
    textAlign: 'center',
    marginBottom: spacing[3],
  },
});
