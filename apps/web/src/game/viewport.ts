/** The game is designed for these views, in logical pixels. */
export const LANDSCAPE = { width: 480, height: 270 } as const;
export const PORTRAIT = { width: 270, height: 400 } as const;

/** Whole-number zoom may show at most this much more than the base view. */
const MAX_EXTRA_VIEW = 1.35;
/** On dense phone screens uneven pixels are too small to see, and a bigger picture helps more. */
const MAX_EXTRA_VIEW_DENSE = 1.1;

export interface Viewport {
  /** Logical pixels to draw. */
  width: number;
  height: number;
  /** Size of one logical pixel in CSS pixels. */
  cssZoom: number;
}

/**
 * Fits the game to a screen. Works in real device pixels, so art stays sharp on phones.
 * - Every screen shows at least the base view. Wider or taller screens show more, never bars.
 * - The zoom is a whole number whenever possible. On screens where that would show much more of the
 *   world than others see, the zoom is exact instead and some pixels are slightly uneven.
 */
export function computeViewport(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
): Viewport {
  const deviceWidth = Math.max(1, cssWidth * devicePixelRatio);
  const deviceHeight = Math.max(1, cssHeight * devicePixelRatio);
  const base = cssHeight > cssWidth ? PORTRAIT : LANDSCAPE;
  const exact = Math.min(deviceWidth / base.width, deviceHeight / base.height);
  const whole = Math.floor(exact);
  const maxExtra = devicePixelRatio >= 2 ? MAX_EXTRA_VIEW_DENSE : MAX_EXTRA_VIEW;
  const zoom = whole >= 1 && exact / whole <= maxExtra ? whole : exact;
  // The margin stops 480.0000001 from becoming 481
  const cover = (size: number) => Math.ceil(size / zoom - 1e-6);
  return {
    width: cover(deviceWidth),
    height: cover(deviceHeight),
    cssZoom: zoom / devicePixelRatio,
  };
}
