import React, { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import Feather from '@react-native-vector-icons/feather';

import { useAppDispatch, useAppSelector } from '../../../app/store/hooks';
import { colors } from '../../../theme/tokens/colors';
import { radius } from '../../../theme/tokens/radius';
import { fontSizes } from '../../../theme/tokens/typography';
import {
  addFavourite,
  removeFavourite,
  selectIsFavourite,
} from '../favouritesSlice';
import type { Article } from '../../home-feed/types';

type FavouriteButtonProps = {
  article: Article;
};

/**
 * Heart toggle bound to the favourites slice. State changes only after the
 * AsyncStorage write succeeds; a rejected thunk surfaces an alert and leaves
 * the previous favourite state untouched.
 */
export default function FavouriteButton({
  article,
}: FavouriteButtonProps) {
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

  const iconColor = isFavourite
    ? colors.primary.main
    : colors.text.secondary;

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
        pressed && styles.buttonPressed,
      ]}
    >
      {isFavourite ? (
        // Feather ships no filled-heart glyph; the unicode heart is the
        // filled indicator, the Feather outline is the unfilled one.
        <Text style={[styles.filledHeart, { color: iconColor }]}>♥</Text>
      ) : (
        <Feather name="heart" size={18} color={iconColor} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.secondary,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  filledHeart: {
    fontSize: fontSizes.lg,
    lineHeight: fontSizes.lg,
  },
});
