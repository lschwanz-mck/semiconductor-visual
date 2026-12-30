import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode offline` writes one self-contained HTML file with the models inlined,
// for the page named in PAGE. A normal build writes both pages into docs/.
const PAGES = ['index', 'sarcomere'];

export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  const page = process.env.PAGE ?? 'index';
  if (!PAGES.includes(page)) throw new Error(`PAGE must be one of ${PAGES.join(', ')}`);
  return {
    base: './',
    publicDir: offline ? false : 'public',
    assetsInclude: ['**/*.glb'],
    define: { __OFFLINE__: JSON.stringify(offline) },
    plugins: offline ? [viteSingleFile()] : [],
    build: {
      outDir: offline ? `blender/out/offline/${page}` : 'docs',
      rollupOptions: { input: offline ? `${page}.html` : Object.fromEntries(PAGES.map((p) => [p, `${p}.html`])) },
      emptyOutDir: true,
      chunkSizeWarningLimit: 900,
      assetsInlineLimit: offline ? 1e8 : 0,
    },
  };
});
