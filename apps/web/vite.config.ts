import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { isSecretKey } from './src/network/cloud-config.ts';

const envDir = '../..';

/** Everything that begins with VITE_ is in the page for everyone to read. */
const noSecrets: Plugin = {
  name: 'no-secrets',
  config(_config, { mode }) {
    for (const [name, value] of Object.entries(loadEnv(mode, envDir, 'VITE_'))) {
      if (isSecretKey(value)) throw new Error(`${name} holds a secret key. Never give it to Vite.`);
    }
  },
};

export default defineConfig({
  plugins: [react(), noSecrets],
  base: './', // relative paths, so the build works at any address
  envDir,
  server: { port: 5173, strictPort: true, host: true }, // host: phones on the same Wi-Fi can open it
  preview: { port: 4173, strictPort: true, host: true },
  build: {
    target: 'es2022',
    sourcemap: true,
    // Sounds stay files: pages with strict rules may not download from a data address
    assetsInlineLimit: (path) => (path.endsWith('.mp3') ? false : undefined),
    // Phaser alone is about 1.2 MB before compression. It is a separate file: browsers keep it when
    // only the game changes
    chunkSizeWarningLimit: 1300,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'phaser', test: /node_modules[\\/]phaser/ }] } },
    },
  },
});
