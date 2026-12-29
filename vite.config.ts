import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const site = JSON.parse(readFileSync('site.json', 'utf8')) as { title: string; description: string };
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const names = {
  name: 'site-names',
  transformIndexHtml: (html: string) => html.replaceAll('%TITLE%', () => escape(site.title)).replaceAll('%DESCRIPTION%', () => escape(site.description)),
};

// `--mode offline` writes one self-contained HTML file with the models inlined.
export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  return {
    base: './',
    publicDir: offline ? false : 'public',
    assetsInclude: ['**/*.glb'],
    define: { __OFFLINE__: JSON.stringify(offline) },
    plugins: offline ? [names, viteSingleFile()] : [names],
    build: {
      outDir: offline ? 'blender/out/offline' : 'docs',
      emptyOutDir: true,
      chunkSizeWarningLimit: 900,
      assetsInlineLimit: offline ? 1e8 : 0,
    },
  };
});
