// Build the offline copy first so the hosted site can offer it as a download.
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
const { slug } = JSON.parse(readFileSync('site.json', 'utf8'));
const vite = (...a) => execFileSync('npx', ['vite', 'build', ...a], { stdio: 'inherit' });
execFileSync('npx', ['tsc'], { stdio: 'inherit' });
vite('--mode', 'offline');
copyFileSync('blender/out/offline/index.html', `public/downloads/${slug}.html`);
vite();
writeFileSync('docs/.nojekyll', '');
