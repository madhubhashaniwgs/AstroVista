import { useWindowDimensions } from 'react-native';

export const breakpoints = {
  small: 375,
  tablet: 768,
  desktop: 1024,
} as const;

export interface ResponsiveInfo {
  width: number;
  height: number;
  isSmallDevice: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isLandscape: boolean;
}

export function useResponsive(): ResponsiveInfo {
  const { width, height } = useWindowDimensions();

  return {
    width,
    height,
    isSmallDevice: width > 0 && width < breakpoints.small,
    isTablet: width >= breakpoints.tablet && width < breakpoints.desktop,
    isDesktop: width >= breakpoints.desktop,
    isLandscape: width > height,
  };
}
