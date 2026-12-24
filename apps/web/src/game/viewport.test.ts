import { describe, expect, it } from 'vitest';
import { computeViewport, LANDSCAPE, PORTRAIT } from './viewport';

const SCREENS: [name: string, width: number, height: number, ratio: number][] = [
  ['Full HD monitor', 1920, 1080, 1],
  ['small laptop', 1366, 768, 1],
  ['1280 x 720 window', 1280, 720, 1],
  ['ultrawide monitor', 3440, 1440, 1],
  ['iPhone landscape', 844, 390, 3],
  ['iPhone landscape in Safari', 750, 340, 3],
  ['small iPhone landscape', 667, 375, 2],
  ['Android landscape', 915, 412, 2.625],
  ['iPad landscape', 1180, 820, 2],
  ['iPhone portrait', 390, 844, 3],
  ['small Android portrait', 360, 640, 2],
  ['iPad portrait', 820, 1180, 2],
];

describe('computeViewport', () => {
  it.each(SCREENS)('fits %s', (_name, width, height, ratio) => {
    const view = computeViewport(width, height, ratio);
    const base = height > width ? PORTRAIT : LANDSCAPE;
    // Shows at least the base view, but not far more in both directions
    expect(view.width).toBeGreaterThanOrEqual(base.width);
    expect(view.height).toBeGreaterThanOrEqual(base.height);
    expect(Math.min(view.width / base.width, view.height / base.height)).toBeLessThan(1.36);
    // Covers the whole screen, without more than one extra pixel
    expect(view.width * view.cssZoom).toBeGreaterThanOrEqual(width - 0.01);
    expect(view.height * view.cssZoom).toBeGreaterThanOrEqual(height - 0.01);
    expect((view.width - 1) * view.cssZoom).toBeLessThan(width);
  });

  it('shows exactly 480 x 270 with whole pixels on Full HD', () => {
    expect(computeViewport(1920, 1080, 1)).toEqual({ width: 480, height: 270, cssZoom: 4 });
  });

  it('uses whole device pixels on an iPhone', () => {
    const { cssZoom } = computeViewport(844, 390, 3);
    expect(cssZoom * 3).toBe(4);
  });

  it('prefers a bigger picture over whole pixels on a dense screen', () => {
    expect(computeViewport(750, 340, 3).height).toBe(LANDSCAPE.height);
    expect(computeViewport(1280, 720, 1)).toMatchObject({ height: 360, cssZoom: 2 });
  });

  it('survives a hidden, zero-size screen', () => {
    const view = computeViewport(0, 0, 1);
    expect(Number.isFinite(view.width) && Number.isFinite(view.cssZoom)).toBe(true);
  });
});
