import { colors, type Colors } from './tokens/colors';
import { radius, type Radius } from './tokens/radius';
import { spacing, type Spacing } from './tokens/spacing';
import { typography, type Typography } from './tokens/typography';

export const theme = {
  colors,
  typography,
  spacing,
  radius,
} as const;

export type Theme = typeof theme;

export { colors, typography, spacing, radius };
export type { Colors, Typography, Spacing, Radius };
