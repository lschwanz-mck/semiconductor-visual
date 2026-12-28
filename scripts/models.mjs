// Compress Blender's exports for the web and zip the originals for download.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
const src = 'blender/out', web = 'src/models', dl = 'public/downloads';
for (const d of [web, dl]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
let total = 0;
for (const f of readdirSync(src).filter((f) => f.endsWith('.glb'))) {
  execFileSync('npx', ['gltf-transform', 'meshopt', `${src}/${f}`, `${web}/${f}`, '--level', 'medium'], { stdio: ['ignore', 'ignore', 'inherit'] });
  total += statSync(`${web}/${f}`).size;
}
execFileSync('python3', ['-c', `
import zipfile, pathlib
with zipfile.ZipFile('${dl}/semiconductor-3d-models.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted(pathlib.Path('${src}').iterdir()):
        if p.suffix in ('.glb', '.blend'): z.write(p, p.name)
`]);
console.log(`web models: ${(total / 1e6).toFixed(2)} MB`);
