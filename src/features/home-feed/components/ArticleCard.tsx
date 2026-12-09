import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { Card } from '../../../components/ui/Card';
import { colors } from '../../../theme/tokens/colors';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import type { Article } from '../types';

export interface ArticleCardProps {
  article: Article;
  onPress: () => void;
}

const INVALID_DATE_LABEL = 'Date unavailable';

// Spaceflight News API appends an attribution line to many summaries, e.g.
// "…content…\nThe post <title> appeared first on <site>." Strip only that
// exact trailing boilerplate; legitimate summary text is untouched.
const ATTRIBUTION_PATTERN =
  /\s*The post\s+.+?\s+appeared first on\s+.+?\.?\s*$/;

function cleanSummary(summary: string): string {
  return summary.replace(ATTRIBUTION_PATTERN, '').trim();
}

function formatPublishedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return INVALID_DATE_LABEL;
  }
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function ArticleCard({ article, onPress }: ArticleCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = article.image_url !== null && !imageFailed;

  return (
    <Card onPress={onPress} padding={0} style={styles.card}>
      {showImage ? (
        <Image
          source={{ uri: article.image_url ?? undefined }}
          style={styles.image}
          resizeMode="cover"
          // No cross-fade: the default 300ms fade re-decodes and
          // repaints every image as cells mount during scroll, which
          // contributes to visible jank in image-heavy lists.
          fadeDuration={0}
          accessibilityLabel={article.title}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Feather name="image" size={28} color={colors.text.tertiary} />
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {article.title}
        </Text>
        <Text style={styles.summary} numberOfLines={3}>
          {cleanSummary(article.summary)}
        </Text>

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
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    // Replaces the FlatList contentContainer `gap`, which caused layout
    // instability/scroll jumping on the New Architecture.
    marginBottom: spacing[4],
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: colors.surface.secondary,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: spacing[4],
  },
  title: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.md,
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
    marginBottom: spacing[2],
  },
  summary: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
    marginBottom: spacing[3],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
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
});
