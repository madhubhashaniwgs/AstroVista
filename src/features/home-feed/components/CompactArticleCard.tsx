import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/ui/Card';
import { ArticleImage } from './ArticleImage';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import type { Article } from '../types';
import { formatPublishedDate } from '../articleFormat';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

export interface CompactArticleCardProps {
  article: Article;
  onPress: () => void;
  /** Optional favourite control rendered beside the thumbnail. */
  favorite?: React.ReactNode;
}

const THUMB_SIZE = 88;

/**
 * Compact horizontal card — thumbnail left, title/meta right. Used in the
 * "Trending in Space" rail where many stories share limited vertical space.
 */
export function CompactArticleCard({
  article,
  onPress,
  favorite,
}: CompactArticleCardProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Card onPress={onPress} padding={0} style={styles.card}>
      <View style={styles.row}>
        <ArticleImage
          uri={article.image_url}
          title={article.title}
          style={styles.thumb}
          iconSize={20}
        />

        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>
            {article.title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText} numberOfLines={1}>
              {article.news_site}
            </Text>
            <Text style={styles.metaDot}>•</Text>
            <Text style={styles.metaText}>
              {formatPublishedDate(article.published_at)}
            </Text>
          </View>
        </View>

        {favorite ? (
          <View style={styles.favorite}>{favorite}</View>
        ) : null}
      </View>
    </Card>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  card: {
    overflow: 'hidden',
    width: 260,
    marginRight: spacing[3],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
  },
  body: {
    flex: 1,
    padding: spacing[3],
    paddingRight: spacing[2],
  },
  title: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
    marginBottom: spacing[1],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.xs,
    letterSpacing: letterSpacing.normal,
    color: colors.text.tertiary,
    flexShrink: 1,
  },
  metaDot: {
    fontSize: fontSizes.xs,
    color: colors.text.tertiary,
    marginHorizontal: spacing[1],
  },
  favorite: {
    paddingRight: spacing[2],
  },
});
