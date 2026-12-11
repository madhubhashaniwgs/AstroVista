import React, { useMemo, useState  } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

export interface ArticleImageProps {
  /** Remote image URL; null/empty renders the branded placeholder. */
  uri: string | null;
  /** Accessibility label for the loaded image. */
  title: string;
  style?: StyleProp<ViewStyle>;
  /** Icon size inside the placeholder. */
  iconSize?: number;
}

/**
 * Article imagery with a branded placeholder that is always mounted behind
 * the image. While the remote image loads (or if it fails), users see the
 * placeholder instead of a blank rectangle. `fadeDuration={0}` avoids the
 * repaint cost of the default cross-fade in image-heavy lists.
 */
export function ArticleImage({
  uri,
  title,
  style,
  iconSize = 28,
}: ArticleImageProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [failed, setFailed] = useState(false);
  const hasUri = typeof uri === 'string' && uri.trim().length > 0;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.placeholder} pointerEvents="none">
        <Feather name="image" size={iconSize} color={colors.text.tertiary} />
      </View>
      {hasUri && !failed ? (
        <Image
          source={{ uri }}
          style={styles.image as StyleProp<ImageStyle>}
          resizeMode="cover"
          fadeDuration={0}
          accessibilityLabel={title}
          onError={() => setFailed(true)}
        />
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: colors.surface.secondary,
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
