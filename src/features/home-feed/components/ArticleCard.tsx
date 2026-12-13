import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Feather from '@react-native-vector-icons/feather';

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
import { cleanSummary, formatPublishedDate } from '../articleFormat';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

export interface ArticleCardProps {
  article: Article;
  onPress: () => void;
  /** Optional overlay control (e.g. favourite toggle) rendered on the image. */
  favorite?: React.ReactNode;
}

export function ArticleCard({ article, onPress, favorite }: ArticleCardProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Card onPress={onPress} padding={0} style={styles.card}>
      <View style={styles.imageWrap}>
        <ArticleImage
          uri={article.image_url}
          title={article.title}
          style={styles.image}
        />
        {favorite ? (
          <View style={styles.favoriteOverlay}>{favorite}</View>
        ) : null}
      </View>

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

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  card: {
    overflow: 'hidden',
    // Replaces the FlatList contentContainer `gap`, which caused layout
    // instability/scroll jumping on the New Architecture.
    marginBottom: spacing[4],
  },
  imageWrap: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 160,
  },
  favoriteOverlay: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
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
