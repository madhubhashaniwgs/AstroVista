import React, { useMemo, useCallback  } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';
import type { Article } from '../../home-feed/types';
import {
  addFavourite,
  removeFavourite,
  selectIsFavourite,
} from '../favouritesSlice';

type FavouriteButtonProps = {
  article: Article;
  /** Button diameter in px — smaller for compact cards. Default 36. */
  size?: number;
};

/**
 * Heart toggle bound to the favourites slice. State changes only after the
 * AsyncStorage write succeeds; a rejected thunk surfaces an alert and leaves
 * the previous favourite state untouched.
 */
export default function FavouriteButton({
  article,
  size = 36,
}: FavouriteButtonProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const dispatch = useAppDispatch();
  const isFavourite = useAppSelector(selectIsFavourite(article.id));

  const handlePress = useCallback(async () => {
    const result = isFavourite
      ? await dispatch(removeFavourite(article.id))
      : await dispatch(addFavourite(article));

    if (
      addFavourite.rejected.match(result) ||
      removeFavourite.rejected.match(result)
    ) {
      const message =
        typeof result.payload === 'string'
          ? result.payload
          : 'Please try again.';
      Alert.alert('Unable to update favourites', message);
    }
  }, [article, dispatch, isFavourite]);

  // Filled heart uses the same fixed deep purple as the saved-count
  // badge in both themes; the dark palette's violet.main (#A78BFA) is
  // too pale. The unfilled outline keeps the theme accent so it stays
  // visible on dark cards.
  const filledColor = '#7C3AED';
  const outlineColor = colors.accent.violet.main;

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={
        isFavourite
          ? `Remove article "${article.title}" from favourites`
          : `Add article "${article.title}" to favourites`
      }
      accessibilityState={{ selected: isFavourite }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.buttonPressed,
      ]}
    >
      {isFavourite ? (
        // Feather ships no filled-heart glyph; the unicode heart is the
        // filled indicator, the Feather outline is the unfilled one.
        <Text
          style={{
            color: filledColor,
            fontSize: size * 0.85,
          }}
        >
          {'♥\uFE0E'}
        </Text>
      ) : (
        <Feather
          name="heart"
          size={size * 0.5}
          color={outlineColor}
        />
      )}
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.secondary,
  },
  buttonPressed: {
    opacity: 0.7,
  },
});
