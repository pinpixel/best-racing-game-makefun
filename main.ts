// Velocity Vale GP — hand-in program for make.fun's best racing game bounty.
// Node 22, standard library only. Copies game/ and screenshots/ from beside
// this file into the output directory (MAKEFUN_OUTPUT_DIR, or /output in the
// grader) and writes dossier.json there with the vendored make.fun library,
// exactly as the gate expects to rebuild it.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps: dossier text cut at 160 KiB, at most 4 screenshots of
// 256 KiB each, game/ at most 993 entries and 48 MiB with paths of 1,000
// bytes at most. Refuse locally what the scorer would refuse on the server.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main.ts: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error('main.ts: fix the file it names (cap or rule above) and run again.');
  process.exitCode = 1;
}
