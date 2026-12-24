/** iPhones do not support this. There, adding the page to the Home Screen gives a full screen. */
export const canUseFullscreen = () => document.fullscreenEnabled;

export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    // Works on Android only; TypeScript does not know it because Safari lacks it
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape') => Promise<void>;
    };
    await orientation.lock?.('landscape');
  } catch {
    // The browser said no. The game works without full screen.
  }
}
