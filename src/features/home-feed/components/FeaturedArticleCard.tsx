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
import { formatPublishedDate } from '../articleFormat';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

export interface FeaturedArticleCardProps {
  article: Article;
  onPress: () => void;
  /** Optional overlay control (favourite toggle) rendered top-right. */
  favorite?: React.ReactNode;
}

const HERO_HEIGHT = 240;

/**
 * Editorial hero card: full-width photography with a bottom scrim and
 * overlaid title/meta. Used for the feed's featured article.
 */
export function FeaturedArticleCard({
  article,
  onPress,
  favorite,
}: FeaturedArticleCardProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Card onPress={onPress} padding={0} style={styles.card}>
      <View style={styles.imageWrap}>
        <ArticleImage
          uri={article.image_url}
          title={article.title}
          style={styles.image}
          iconSize={40}
        />

        {/* Bottom scrim keeps overlaid text readable over photography. */}
        <View style={styles.scrim} pointerEvents="none" />

        {favorite ? (
          <View style={styles.favoriteOverlay}>{favorite}</View>
        ) : null}

        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={3}>
            {article.title}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Feather
                name="globe"
                size={12}
                color='rgba(248, 250, 252, 0.8)'
              />
              <Text style={styles.metaText} numberOfLines={1}>
                {article.news_site}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Feather
                name="calendar"
                size={12}
                color='rgba(248, 250, 252, 0.8)'
              />
              <Text style={styles.metaText}>
                {formatPublishedDate(article.published_at)}
              </Text>
            </View>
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
    marginBottom: spacing[4],
  },
  imageWrap: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: HERO_HEIGHT,
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
    backgroundColor: colors.overlay.scrim,
  },
  favoriteOverlay: {
    position: 'absolute',
    top: spacing[3],
    right: spacing[3],
  },
  content: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing[4],
    paddingTop: spacing[8],
  },
  title: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.xl,
    letterSpacing: letterSpacing.tight,
    color: '#F8FAFC',
    marginBottom: spacing[2],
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
    color: 'rgba(248, 250, 252, 0.85)',
    flexShrink: 1,
  },
});
