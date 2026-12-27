// Build the offline copy first so the hosted site can offer it as a download.
import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
const vite = (...a) => execFileSync('npx', ['vite', 'build', ...a], { stdio: 'inherit' });
execFileSync('npx', ['tsc'], { stdio: 'inherit' });
vite('--mode', 'offline');
copyFileSync('blender/out/offline/index.html', 'public/downloads/inside-a-chip.html');
vite();
writeFileSync('docs/.nojekyll', '');
