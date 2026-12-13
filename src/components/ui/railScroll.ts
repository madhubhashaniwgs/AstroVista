export const RAIL_CARD_STEP = 272; // CompactArticleCard width (260) + margin (12)

/**
 * Computes the target scroll offset for a rail arrow press. Pure so the
 * boundary/step behaviour is unit-testable without a native ScrollView.
 */
export function nextRailOffset(
  currentX: number,
  direction: 1 | -1,
  maxX: number,
): number {
  const next = currentX + direction * RAIL_CARD_STEP;
  return Math.min(Math.max(0, next), Math.max(0, maxX));
}
