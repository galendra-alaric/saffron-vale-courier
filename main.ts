// Saffron Vale Courier — hand-in program for the make.fun open-world bounty.
//
// The game itself is a static canvas open world under game/: a courier crosses
// a handcrafted vale of harbor town, market village, windmill hill, lighthouse
// point, pine forest, river bridges, a rowboat lake, saffron terraces, castle
// ruins, a volcano and a desert road, delivering ten parcels by foot, scooter
// and boat, with a route-dotted minimap, a parchment world map, villagers, a
// day cycle and passing rain. This program copies game/ and screenshots/ to
// the output directory and writes dossier.json with the kit's buildDossier.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("Saffron Vale Courier handed in: game/, screenshots/ and dossier.json written.");
