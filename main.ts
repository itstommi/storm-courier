// Storm Courier hand-in program (Node 22, standard library only).
// Copies the static game and its screenshots beside this file into the
// output directory and writes dossier.json with the kit's buildDossier,
// exactly as the competition requires. Outside the grader, the
// MAKEFUN_OUTPUT_DIR environment variable stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const entryRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outputDir, { recursive: true });
cpSync(join(entryRoot, "game"), join(outputDir, "game"), { recursive: true });

const screenshotsDir = join(entryRoot, "screenshots");
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
if (existsSync(screenshotsDir)) {
  cpSync(screenshotsDir, join(outputDir, "screenshots"), { recursive: true });
}

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log("storm-courier: game, screenshots and dossier.json written to", outputDir);
} catch (error) {
  console.error("storm-courier: dossier refused:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
