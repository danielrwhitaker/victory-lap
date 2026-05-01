import { config as loadEnv } from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);

const candidateEnvPaths = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "../../.env"),
  path.resolve(currentDir, "../../../../../.env"),
  path.resolve(currentDir, "../../../../.env")
];

const envPath = candidateEnvPaths.find((candidatePath) => fs.existsSync(candidatePath));

if (envPath) {
  loadEnv({
    path: envPath
  });
}
