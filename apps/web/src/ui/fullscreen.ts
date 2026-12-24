/** iPhones do not support this. There, adding the page to the Home Screen gives a full screen. */
export const canUseFullscreen = () => document.fullscreenEnabled;

export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    // The browser said no. The game works without full screen.
  }
}
