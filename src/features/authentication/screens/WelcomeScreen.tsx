import React, { useMemo, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Feather from '@react-native-vector-icons/feather';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AuthStackParamList } from '../../../app/navigation/types';
import { Button } from '../../../components/ui/Button';
import { spacing } from '../../../theme/tokens/spacing';
import {
  fontSizes,
  fontWeights,
  letterSpacing,
  lineHeights,
} from '../../../theme/tokens/typography';
import { useThemeColors } from '../../../theme/ThemeContext';
import type { Colors } from '../../../theme/tokens/colors';

// Real deep-space photography — APOD "Deep Andromeda" star field,
// bundled locally so the hero never depends on a remote fetch.
// Source: https://www.nasa.gov/image-article/ (NASA Image and Video Library,
// public domain).
const HERO_IMAGE = require('../../../assets/images/deep-space.jpg');

type WelcomeScreenProps = NativeStackScreenProps<
  AuthStackParamList,
  'Welcome'
>;

const TWINKLE_STARS = [
  { top: '14%', left: '18%', size: 10, delay: 0 },
  { top: '22%', left: '72%', size: 8, delay: 400 },
  { top: '34%', left: '30%', size: 6, delay: 900 },
  { top: '12%', left: '55%', size: 7, delay: 1300 },
  { top: '46%', left: '82%', size: 9, delay: 600 },
  { top: '58%', left: '12%', size: 6, delay: 1100 },
  { top: '66%', left: '64%', size: 8, delay: 300 },
];

/**
 * Cinematic welcome/landing screen: full-bleed NASA photography with a
 * slow Ken Burns drift, twinkling star particles, an occasional shooting
 * star, and staggered entrance motion for the brand block. All motion
 * uses RN's built-in Animated API — no extra dependencies.
 */
export function WelcomeScreen({ navigation }: WelcomeScreenProps) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  // Ken Burns: gentle scale + drift over ~20s, alternating direction.
  const kenBurns = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(kenBurns, {
          toValue: 1,
          duration: 20000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(kenBurns, {
          toValue: 0,
          duration: 20000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [kenBurns]);

  const scale = kenBurns.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });
  const translateX = kenBurns.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });

  // Shooting star: sweeps diagonally every ~7s.
  const shootX = useRef(new Animated.Value(-320)).current;
  const shootOpacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const timer = setInterval(() => {
      shootOpacity.setValue(0);
      shootX.setValue(-320);
      Animated.parallel([
        Animated.timing(shootX, {
          toValue: 420,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(shootOpacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(shootOpacity, {
            toValue: 0,
            duration: 1100,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }, 7000);
    return () => clearInterval(timer);
  }, [shootX, shootOpacity]);

  // Entrance: staggered fade + rise for brand, headline, CTA.
  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  const entranceStyle = () => ({
    opacity: entrance.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
    }),
    transform: [
      {
        translateY: entrance.interpolate({
          inputRange: [0, 1],
          outputRange: [24, 0],
        }),
      },
    ],
  });

  return (
    <View style={styles.screen}>
      <ImageBackground
        source={HERO_IMAGE}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ scale }, { translateX }] },
          ]}
        >
          <ImageBackground
            source={HERO_IMAGE}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        </Animated.View>
      </ImageBackground>

      {/* Cinematic scrims: top for status legibility, bottom for text. */}
      <View style={styles.topScrim} pointerEvents="none" />
      <View style={styles.bottomScrim} pointerEvents="none" />

      {/* Twinkling stars. */}
      {TWINKLE_STARS.map((star, i) => (
        <TwinkleStar key={i} spec={star} />
      ))}

      {/* Shooting star. */}
      <Animated.View
        style={[
          styles.shootingStar,
          {
            opacity: shootOpacity,
            transform: [{ translateX: shootX }, { rotate: '18deg' }],
          },
        ]}
        pointerEvents="none"
      />

      {/* Content. */}
      <View
        style={[styles.content, { paddingTop: insets.top + spacing[10] }]}
      >
        <Animated.View style={entranceStyle()}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <Feather name="star" size={22} color={colors.primary.main} />
            </View>
            <Text style={styles.brandName}>AstroVista</Text>
          </View>
        </Animated.View>

        <View style={styles.spacer} />

        <Animated.View style={entranceStyle()}>
          <Text style={styles.headline}>The Universe Awaits</Text>
          <Text style={styles.description}>
            Discover the latest in space exploration, astronomy and
            science curated for the endlessly curious.
          </Text>
        </Animated.View>

        <Animated.View style={entranceStyle()}>
          <Button
            title="Explore the Universe"
            onPress={() => navigation.navigate('Login')}
            fullWidth
          />
          <View style={styles.linksRow}>
            <Pressable
              onPress={() => navigation.navigate('Login')}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              hitSlop={8}
              style={({ pressed }) => [
                styles.linkButton,
                pressed && styles.linkPressed,
              ]}
            >
              <Text style={styles.linkText}>Sign In</Text>
            </Pressable>
            <Text style={styles.linkDivider}>·</Text>
            <Pressable
              onPress={() => navigation.navigate('Register')}
              accessibilityRole="button"
              accessibilityLabel="Create account"
              hitSlop={8}
              style={({ pressed }) => [
                styles.linkButton,
                pressed && styles.linkPressed,
              ]}
            >
              <Text style={styles.linkText}>Create Account</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

function TwinkleStar({ spec }: { spec: (typeof TWINKLE_STARS)[number] }) {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const opacity = useRef(new Animated.Value(0.25)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 1800,
          delay: spec.delay,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.25,
          duration: 1800,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity, spec.delay]);

  return (
    <Animated.View
      style={[
        styles.twinkle,
        {
          top: spec.top,
          left: spec.left,
          width: spec.size,
          height: spec.size,
          borderRadius: spec.size / 2,
          opacity,
        },
      ]}
      pointerEvents="none"
    />
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    backgroundColor: 'rgba(11, 17, 32, 0.45)',
  },
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    // Shorter, lighter scrim — the photograph stays the hero; the scrim
    // only guarantees text legibility behind the content block.
    height: '48%',
    backgroundColor: 'rgba(11, 17, 32, 0.62)',
  },
  twinkle: {
    position: 'absolute',
    backgroundColor: colors.primary.light,
  },
  shootingStar: {
    position: 'absolute',
    top: '16%',
    left: 0,
    width: 90,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.text.primary,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing[6],
    paddingBottom: spacing[10],
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent.violet.dark,
    borderWidth: 1,
    borderColor: colors.accent.violet.main,
  },
  brandName: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.xl,
    letterSpacing: letterSpacing.tight,
    color: '#F8FAFC',
  },
  spacer: {
    flex: 1,
  },
  headline: {
    fontSize: fontSizes['3xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights['3xl'],
    letterSpacing: letterSpacing.tight,
    color: '#F8FAFC',
    marginBottom: spacing[3],
  },
  description: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.lg,
    letterSpacing: letterSpacing.normal,
    color: 'rgba(248, 250, 252, 0.85)',
    marginBottom: spacing[6],
    maxWidth: 340,
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing[4],
    gap: spacing[2],
  },
  linkButton: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[2],
  },
  linkPressed: {
    opacity: 0.6,
  },
  linkText: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    color: '#BAE6FD',
  },
  linkDivider: {
    fontSize: fontSizes.sm,
    color: 'rgba(248, 250, 252, 0.5)',
  },
});
