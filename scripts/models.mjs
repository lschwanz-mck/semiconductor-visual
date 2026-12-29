// Build the models in Blender, compress them for the web, and zip the originals for download.
// Usage: npm run models [-- stop ...]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
const { slug } = JSON.parse(readFileSync('site.json', 'utf8'));
const src = 'blender/out', web = 'src/models', dl = 'public/downloads', python = 'blender/.venv/bin/python';
execFileSync(python, ['blender/build.py', ...process.argv.slice(2)], { stdio: 'inherit' });
for (const d of [web, dl]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
let total = 0;
for (const f of readdirSync(src).filter((f) => f.endsWith('.glb'))) {
  execFileSync('npx', ['gltf-transform', 'meshopt', `${src}/${f}`, `${web}/${f}`, '--level', 'medium'], { stdio: ['ignore', 'ignore', 'inherit'] });
  total += statSync(`${web}/${f}`).size;
}
execFileSync(python, ['-c', `
import zipfile, pathlib
with zipfile.ZipFile('${dl}/${slug}-3d-models.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted(pathlib.Path('${src}').iterdir()):
        if p.suffix == '.glb' or p.name == '${slug}.blend': z.write(p, p.name)
`]);
console.log(`web models: ${(total / 1e6).toFixed(2)} MB`);
