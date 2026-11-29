import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output = path.join(root, "public");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(path.join(root, "index.html"), path.join(output, "index.html"));
for (const directory of ["audio", "artists", "covers"]) {
  await cp(path.join(root, directory), path.join(output, directory), { recursive: true });
}
await writeFile(path.join(output, ".nojekyll"), "", "utf8");
