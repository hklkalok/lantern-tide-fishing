// Hands the game in: copies game/ and screenshots/ to the output directory
// and writes dossier.json with the kit library. If the screenshot PNGs are
// missing from the repository, they are restored from the embedded copies in
// screenshots-data.ts so the hand-in is identical either way.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { SHOT_1, SHOT_2, SHOT_3, SHOT_4 } from './screenshots-data.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });

const shotsOut = join(outputDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
const shotsIn = join(here, 'screenshots');
let copied = 0;
if (existsSync(shotsIn)) {
  for (const name of readdirSync(shotsIn)) {
    if (/\.(png|jpe?g)$/i.test(name)) {
      cpSync(join(shotsIn, name), join(shotsOut, name));
      copied++;
    }
  }
}
if (copied === 0) {
  for (const embedded of [SHOT_1, SHOT_2, SHOT_3, SHOT_4]) {
    const sep = embedded.indexOf(':');
    if (sep <= 0) continue;
    const name = embedded.slice(0, sep);
    const bytes = Buffer.from(embedded.slice(sep + 1), 'base64');
    if (bytes.length > 0) writeFileSync(join(shotsOut, name), bytes);
  }
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`dossier.json written (${dossier.length} bytes) to ${outputDir}`);
