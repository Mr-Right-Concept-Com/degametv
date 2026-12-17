import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const root = process.cwd();
const sourceRoot = join(root, "src");
const extensions = new Set([".ts", ".tsx", ".js", ".jsx"]);
const matches = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
    } else if (extensions.has(path.slice(path.lastIndexOf(".")))) {
      const source = await readFile(path, "utf8");
      if (/from\\s*["']react-router-dom["']|import\\s*\\(["']react-router-dom["']\\)|require\\(["']react-router-dom["']\\)/.test(source)) {
        matches.push(relative(root, path));
      }
    }
  }
}

await walk(sourceRoot);
if (matches.length) {
  console.log("Remaining direct React Router imports:");
  for (const path of matches.sort()) console.log(` - ${path}`);
} else {
  console.log("No direct React Router imports remain under src/.");
}
