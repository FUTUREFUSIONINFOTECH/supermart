
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // GitHub Pages repository path
  base: '/supermart/',

  plugins: [
    react(),
    tailwindcss(),

    // Copy src/assets into dist/src/assets
    {
      name: 'copy-unbundled-src-assets',
      apply: 'build',

      closeBundle() {
        const distDir = path.resolve(rootDir, 'dist');
        const srcAssets = path.resolve(rootDir, 'src/assets');
        const distAssets = path.resolve(
          distDir,
          'src/assets'
        );

        if (fs.existsSync(srcAssets)) {
          fs.mkdirSync(distAssets, { recursive: true });

          fs.cpSync(srcAssets, distAssets, {
            recursive: true,
            force: true,
          });

          console.log('Successfully copied src/assets to dist/src/assets');
        }
      },
    },
  ],

  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'lucide-react',
    ],
  },

  resolve: {
    dedupe: ['react', 'react-dom'],

    alias: {
      '@': rootDir,
    },
  },

  server: {
    hmr: process.env.DISABLE_HMR !== 'true',

    watch:
      process.env.DISABLE_HMR === 'true'
        ? null
        : {},
  },
});
