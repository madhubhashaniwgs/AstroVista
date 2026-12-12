import { colors, getColors, lightColors } from './colors';

describe('lightColors palette', () => {
  it('uses a pale blue screen background coordinated with the header', () => {
    expect(lightColors.background.primary).toBe('#EAF4FF');
    // Slightly deeper than the page so the #DCEEFF header reads as a
    // cohesive band rather than a floating strip.
    expect(lightColors.background.secondary).toBe('#DCEAF8');
  });

  it('keeps cards and elevated surfaces clean white', () => {
    expect(lightColors.surface.primary).toBe('#FFFFFF');
    expect(lightColors.background.elevated).toBe('#FFFFFF');
  });

  it('uses blue-tinted secondary surfaces and borders', () => {
    expect(lightColors.surface.secondary).toBe('#F0F7FE');
    expect(lightColors.surface.tertiary).toBe('#E2EFFB');
    expect(lightColors.border.subtle).toBe('#D8E8F6');
    expect(lightColors.border.default).toBe('#C2D9EE');
  });

  it('keeps readable dark text on light surfaces', () => {
    expect(lightColors.text.primary).toBe('#0F172A');
    expect(lightColors.text.inverse).toBe('#F8FAFC');
  });

  it('does not alter the dark palette', () => {
    expect(getColors('dark')).toBe(colors);
    expect(colors.background.primary).toBe('#0B1120');
    expect(colors.surface.primary).toBe('#1E293B');
  });

  it('returns the light palette for light scheme', () => {
    expect(getColors('light')).toBe(lightColors);
  });
});
