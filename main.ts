// Bamboo Market — The Little Black Cat
// Hand-in program for the make.fun maze bounty (Node 22, standard library
// only, no build step). It copies game/ and screenshots/ from beside this
// file into the output directory (/output in the grader, or
// MAKEFUN_OUTPUT_DIR when set) and writes dossier.json there using
// buildDossier from the vendored kit library. Running it twice produces
// byte-identical output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

if (!existsSync(join(root, 'game', 'index.html'))) fail('game/index.html is missing');
if (!existsSync(join(root, 'screenshots'))) fail('screenshots/ is missing');
const shots = readdirSync(join(root, 'screenshots')).filter((n) => /\.(png|jpe?g)$/i.test(n));
if (shots.length < 3 || shots.length > 4) fail(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
for (const name of shots) {
  const size = statSync(join(root, 'screenshots', name)).size;
  if (size > 262144) fail(`screenshots/${name} is ${size} bytes, over the 256 KiB cap`);
}

// Empty the output directory's contents but never remove the directory
// itself: in the grader /output is a mount point this program may write
// inside but must not delete or rename.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Copies may inherit read-only modes; normalise them so the grader's
// reader can read everything and a second run can clear the output.
function chmodTree(path: string): void {
  if (statSync(path).isDirectory()) {
    chmodSync(path, 0o755);
    for (const entry of readdirSync(path)) chmodTree(join(path, entry));
  } else {
    chmodSync(path, 0o644);
  }
}
chmodTree(join(out, 'game'));
chmodTree(join(out, 'screenshots'));

// The bounty's caps: only text_max_bytes shapes the dossier bytes; the
// rest make this program refuse exactly what the scorer would refuse.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
chmodSync(join(out, 'dossier.json'), 0o644);

console.log(`main.ts: wrote ${out} (game/, screenshots/ x${shots.length}, dossier.json ${dossier.length} bytes)`);
