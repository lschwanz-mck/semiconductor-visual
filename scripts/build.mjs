// Build the offline copy first so the hosted site can offer it as a download.
import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
const vite = (...a) => execFileSync('npx', ['vite', 'build', ...a], { stdio: 'inherit' });
execFileSync('npx', ['tsc'], { stdio: 'inherit' });
// The sources page is written as markdown and published as a page beside the guide.
execFileSync('node', ['scripts/page.mjs', 'SARCOMERE_SOURCES.md', 'public/sarcomere-sources.html',
  'Inside a Sarcomere: sources and limits', './sarcomere.html'], { stdio: 'inherit' });
const offline = (page, to) => {
  execFileSync('npx', ['vite', 'build', '--mode', 'offline'], { stdio: 'inherit', env: { ...process.env, PAGE: page } });
  copyFileSync(`blender/out/offline/${page}/${page}.html`, to);
};
offline('index', 'public/downloads/inside-a-chip.html');
offline('sarcomere', 'public/downloads/inside-a-sarcomere.html');
vite();
writeFileSync('docs/.nojekyll', '');
