// Skyfall Lake — Anti-Gravity Fishing (make.fun entry, Node 22, standard library only).
//
// The playable game is the static site in game/ beside this file: game/index.html plus
// plain ES modules and one stylesheet, painted entirely with canvas paths and WebAudio
// synth — no libraries, no image or audio assets, no network requests, so a desktop
// browser can play it offline straight from disk. This program hands the entry in: it
// copies game/ and screenshots/ next to itself into the output directory and writes
// dossier.json there with the vendored make.fun library in vendor/makefun-game.ts.
//
// Run it the way the grader does (MAKEFUN_OUTPUT_DIR stands in for /output locally):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it by opening game/index.html, or serve the folder with any static server.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps mirror the standard make.fun game gate: dossier text budget, at most 4
// screenshots of at most 256 KiB each, and the game-tree file/byte/path limits.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
console.log(`dossier.json written to ${out}`);
