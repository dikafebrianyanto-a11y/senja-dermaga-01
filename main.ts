// Senja Dermaga hand-in: copy the playable game and its screenshots to the
// output directory and write the dossier the judge reads, using the kit's
// own buildDossier so the bytes match the gate's rebuild exactly.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The caps this bounty publishes: dossier text, screenshot count and size,
// and the game tree's file, byte and path limits.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let files = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) files += copyTree(src, dst);
    else if (entry.isFile()) {
      cpSync(src, dst);
      files += 1;
    }
  }
  return files;
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  // Clear only the files inside the output directory, never the directory
  // itself: the grader mounts it, and removing the mount fails the run.
  for (const name of readdirSync(outputDir)) {
    rmSync(join(outputDir, name), { recursive: true, force: true });
  }
  const gameFiles = copyTree(join(here, 'game'), join(outputDir, 'game'));
  const shots = copyTree(join(here, 'screenshots'), join(outputDir, 'screenshots'));
  if (!existsSync(join(outputDir, 'game', 'index.html'))) {
    throw new Error('game/index.html missing from the hand-in');
  }
  const dossier = buildDossier(here, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`senja-dermaga: ${gameFiles} game files, ${shots} screenshots, dossier ${dossier.length} bytes -> ${outputDir}`);
}

main();
