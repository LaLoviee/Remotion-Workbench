import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'remotion',
      '@remotion/media-utils',
      '@remotion/player',
      '@remotion/shapes',
      '@remotion/transitions',
      'lucide-react',
      'mediabunny',
      'three',
    ],
  },
});
