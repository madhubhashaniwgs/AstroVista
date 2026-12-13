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
          <Text style={styles.source} numberOfLines={1}>
            {article.news_site}
          </Text>
          <Text style={styles.date}>
            {formatPublishedDate(article.published_at)}
          </Text>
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
    // Inner margin keeps the thumbnail off the card's left edge; the
    // vertical padding gives the 88dp image breathing room top and
    // bottom instead of touching the card edges.
    paddingLeft: spacing[3],
    paddingRight: spacing[1],
    paddingVertical: spacing[2],
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingLeft: spacing[2],
    paddingRight: spacing[1],
  },
  title: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sm,
    letterSpacing: letterSpacing.normal,
    color: colors.text.primary,
    marginBottom: spacing[1],
  },
  source: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.xs,
    letterSpacing: letterSpacing.normal,
    color: colors.text.secondary,
    marginTop: spacing[1],
  },
  date: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.xs,
    letterSpacing: letterSpacing.normal,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  favorite: {
    paddingRight: spacing[2],
  },
});
