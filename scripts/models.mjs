// Compress Blender's exports for the web and zip the originals for download.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
const dl = 'public/downloads';
const SETS = [
  { src: 'blender/out', web: 'src/models', zip: 'semiconductor-3d-models.zip' },
  { src: 'blender/out/sarcomere', web: 'src/sarcomere/models', zip: 'sarcomere-3d-models.zip' },
];
mkdirSync(dl, { recursive: true });
for (const { src, web, zip } of SETS) {
  // Blender writes each set separately, so a run that built only one set leaves the other alone.
  if (!existsSync(src) || !readdirSync(src).some((f) => f.endsWith('.glb'))) { console.log(`${web}: not rebuilt`); continue; }
  rmSync(web, { recursive: true, force: true });
  mkdirSync(web, { recursive: true });
  let total = 0;
  for (const f of readdirSync(src).filter((f) => f.endsWith('.glb'))) {
    execFileSync('npx', ['gltf-transform', 'meshopt', `${src}/${f}`, `${web}/${f}`, '--level', 'medium'], { stdio: ['ignore', 'ignore', 'inherit'] });
    total += statSync(`${web}/${f}`).size;
  }
  execFileSync('python3', ['-c', `
import zipfile, pathlib
with zipfile.ZipFile('${dl}/${zip}', 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted(pathlib.Path('${src}').iterdir()):
        if p.suffix in ('.glb', '.blend'): z.write(p, p.name)
`]);
  console.log(`${web}: ${(total / 1e6).toFixed(2)} MB`);
}
