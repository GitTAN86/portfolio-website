// node scripts/check-out.mjs (after npm run build) : out/ holds exactly this build, so what is deployed is what was tested.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const stale = walk('dist').map((f) => path.relative('dist', f)).filter((f) => !existsSync(path.join('../out', f)) || !readFileSync(path.join('dist', f)).equals(readFileSync(path.join('../out', f))));
if (stale.length) { console.error(`out/ is not the current build. Run "npm run release" in site/ and commit out/.\nDiffers: ${stale.slice(0, 20).join(', ')}`); process.exit(1); }
console.log('out/ matches the build');
