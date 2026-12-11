import React, { useMemo, useEffect, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../../../app/navigation/types';
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingState } from '../../../components/ui/LoadingState';
import { ArticleImage } from '../../home-feed/components/ArticleImage';
import { radius } from '../../../theme/tokens/radius';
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
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

type ArticleDetailsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Details'
>;

const HERO_HEIGHT = 300;

export function ArticleDetailsScreen({
  route,
}: ArticleDetailsScreenProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { itemId } = route.params;
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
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
    // Only http(s) URLs may be handed to the OS — anything else is
    // treated as an unavailable link rather than risking a crash.
    if (!/^https?:\/\//i.test(article.url)) {
      setLinkError('This article link is unavailable.');
      return;
    }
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
      contentContainerStyle={[
        styles.content,
        { paddingBottom: spacing[10] + insets.bottom },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Immersive hero: shared ArticleImage gives the branded loading
          placeholder and instant error fallback — never a blank box. */}
      <View style={styles.heroWrap}>
        <ArticleImage
          uri={article.image_url}
          title={article.title}
          style={styles.heroImage}
          iconSize={44}
        />
        <View style={styles.heroScrim} pointerEvents="none" />
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText} numberOfLines={1}>
            {article.news_site}
          </Text>
        </View>
      </View>

      <View style={styles.titleRow}>
        <Text style={styles.title}>{article.title}</Text>
        <FavouriteButton article={article} />
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Feather name="calendar" size={12} color={colors.text.tertiary} />
          <Text style={styles.metaText}>
            {formatPublishedDate(article.published_at)}
          </Text>
        </View>
        {authorNames ? (
          <View style={styles.metaItem}>
            <Feather name="users" size={12} color={colors.text.tertiary} />
            <Text style={styles.metaText} numberOfLines={1}>
              {authorNames}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Summary</Text>
        <Text style={styles.summary}>
          {cleanSummary(article.summary)}
        </Text>
      </View>

      {linkError ? <Text style={styles.error}>{linkError}</Text> : null}

      <Button
        title="Read full article"
        variant="primary"
        onPress={openArticle}
      />
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
  },
  heroWrap: {
    height: HERO_HEIGHT,
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    marginBottom: spacing[5],
  },
  heroImage: {
    width: '100%',
    height: HERO_HEIGHT,
  },
  heroScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    // Short, light scrim: enough contrast for the badge without
    // obscuring the photo's main subject.
    height: '30%',
    backgroundColor: 'rgba(11, 17, 32, 0.4)',
  },
  heroBadge: {
    position: 'absolute',
    left: spacing[4],
    bottom: spacing[4],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    backgroundColor: colors.overlay.glassStrong,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  heroBadgeText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.wide,
    textTransform: 'uppercase',
    color: colors.text.primary,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  title: {
    flex: 1,
    fontSize: fontSizes['2xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights['2xl'],
    letterSpacing: letterSpacing.tight,
    color: colors.text.primary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing[4],
    marginBottom: spacing[5],
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    flexShrink: 1,
  },
  metaText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.xs,
    letterSpacing: letterSpacing.normal,
    color: colors.text.tertiary,
    flexShrink: 1,
  },
  summaryCard: {
    backgroundColor: colors.surface.secondary,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing[4],
    marginBottom: spacing[6],
  },
  summaryLabel: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.wide,
    textTransform: 'uppercase',
    color: colors.accent.violet.light,
    marginBottom: spacing[2],
  },
  summary: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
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
