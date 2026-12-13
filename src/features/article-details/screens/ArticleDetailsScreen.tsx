import React, { useMemo, useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  Share,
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * The API returns launches/events as opaque reference objects — e.g.
 * `{ launch_id, provider }` and `{ event_id, provider }` — with no
 * titles or dates. Only the provider name is displayable real data, so
 * sections summarize count + unique providers and hide when empty.
 */
function relatedSummary(items: unknown[]): {
  count: number;
  providers: string[];
} {
  const providers: string[] = [];
  let count = 0;
  for (const item of items) {
    if (!isRecord(item)) {
      continue;
    }
    count += 1;
    const provider = item.provider;
    if (
      typeof provider === 'string' &&
      provider.trim().length > 0 &&
      !providers.includes(provider)
    ) {
      providers.push(provider);
    }
  }
  return { count, providers };
}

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
  const [summaryExpanded, setSummaryExpanded] = useState(false);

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

  const shareArticle = async () => {
    if (!article) {
      return;
    }
    setLinkError(null);
    // Same http(s)-only rule as the external link — never hand the OS
    // a malformed or unsupported URL.
    if (!/^https?:\/\//i.test(article.url)) {
      setLinkError('This article link is unavailable.');
      return;
    }
    try {
      await Share.share({
        title: article.title,
        message: `${article.title}\n${article.url}`,
      });
    } catch {
      setLinkError('Unable to share this article.');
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

  const launches = relatedSummary(article.launches);
  const events = relatedSummary(article.events);

  const cleanedSummary = cleanSummary(article.summary);
  const isLongSummary = cleanedSummary.length > 320;
  const isShortSummary = cleanedSummary.length > 0 && cleanedSummary.length < 120;
  // Only surface "Updated" when it carries a different calendar day
  // than the publish date — identical labels add noise, not info.
  const updatedLabel =
    formatPublishedDate(article.updated_at) !==
    formatPublishedDate(article.published_at)
      ? formatPublishedDate(article.updated_at)
      : null;
  const launchLabel = `${launches.count === 1 ? '1 launch' : `${launches.count} launches`}${
    launches.providers.length > 0 ? ` · ${launches.providers.join(', ')}` : ''
  }`;
  const eventLabel = `${events.count === 1 ? '1 event' : `${events.count} events`}${
    events.providers.length > 0 ? ` · ${events.providers.join(', ')}` : ''
  }`;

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

      {article.featured ? (
        <View style={styles.featuredBadge}>
          <Text style={styles.featuredBadgeText}>Featured</Text>
        </View>
      ) : null}

      <View style={styles.titleRow}>
        <Text style={styles.title}>{article.title}</Text>
        <Pressable
          onPress={shareArticle}
          accessibilityRole="button"
          accessibilityLabel="Share article"
          hitSlop={8}
          style={styles.shareButton}
        >
          <Feather name="share-2" size={18} color={colors.text.secondary} />
        </Pressable>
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
        {updatedLabel ? (
          <View style={styles.metaItem}>
            <Feather name="clock" size={12} color={colors.text.tertiary} />
            <Text style={styles.metaText}>Updated {updatedLabel}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Summary</Text>
        <Text
          style={styles.summary}
          numberOfLines={summaryExpanded ? undefined : 5}
        >
          {cleanedSummary}
        </Text>
        {isLongSummary ? (
          <Pressable
            onPress={() => setSummaryExpanded(prev => !prev)}
            accessibilityRole="button"
            accessibilityLabel={
              summaryExpanded ? 'Show less of the summary' : 'Read more of the summary'
            }
            hitSlop={8}
            style={styles.summaryToggle}
          >
            <Text style={styles.summaryToggleText}>
              {summaryExpanded ? 'Show less' : 'Read more'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {launches.count > 0 ? (
        <View style={styles.relatedCard}>
          <Text style={styles.summaryLabel}>Related launches</Text>
          <View style={styles.relatedRow}>
            <Feather
              name="send"
              size={14}
              color={colors.accent.violet.light}
            />
            <Text style={styles.relatedText}>{launchLabel}</Text>
          </View>
        </View>
      ) : null}

      {events.count > 0 ? (
        <View style={styles.relatedCard}>
          <Text style={styles.summaryLabel}>Related events</Text>
          <View style={styles.relatedRow}>
            <Feather
              name="calendar"
              size={14}
              color={colors.accent.violet.light}
            />
            <Text style={styles.relatedText}>{eventLabel}</Text>
          </View>
        </View>
      ) : null}

      {isShortSummary ? (
        <Text style={styles.shortHint}>
          {`This story is brief — the full article is on ${article.news_site}.`}
        </Text>
      ) : null}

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
  featuredBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    backgroundColor: colors.accent.violet.main,
    marginBottom: spacing[3],
  },
  featuredBadgeText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.wide,
    textTransform: 'uppercase',
    color: colors.text.inverse,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  shareButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.secondary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginTop: 2,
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
  summaryToggle: {
    marginTop: spacing[2],
    alignSelf: 'flex-start',
  },
  summaryToggleText: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.primary.main,
  },
  shortHint: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing[4],
  },
  relatedCard: {
    backgroundColor: colors.surface.secondary,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing[4],
    marginBottom: spacing[4],
  },
  relatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  relatedText: {
    flex: 1,
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.sm,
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
