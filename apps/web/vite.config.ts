import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  base: './', // relative paths, so the build works at any address
  envDir: '../..',
  server: { port: 5173, strictPort: true, host: true }, // host: phones on the same Wi-Fi can open it
  preview: { port: 4173, strictPort: true, host: true },
  build: {
    target: 'es2022',
    sourcemap: true,
    // Sounds stay files: pages with strict rules may not download from a data address
    assetsInlineLimit: (path) => (path.endsWith('.mp3') ? false : undefined),
    // Phaser alone is about 1.2 MB before compression. It is a separate file, loaded after the title.
    chunkSizeWarningLimit: 1300,
  },
});
