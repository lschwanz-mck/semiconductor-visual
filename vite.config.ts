import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode offline` writes one self-contained HTML file with the models inlined.
export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  return {
    base: './',
    publicDir: offline ? false : 'public',
    assetsInclude: ['**/*.glb'],
    define: { __OFFLINE__: JSON.stringify(offline) },
    plugins: offline ? [viteSingleFile()] : [],
    build: {
      outDir: offline ? 'blender/out/offline' : 'docs',
      emptyOutDir: true,
      chunkSizeWarningLimit: 900,
      assetsInlineLimit: offline ? 1e8 : 0,
    },
  };
});
