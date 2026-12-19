import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => (f.parentPath + "/" + f.name).replace(/^dist/, ""))
  .sort();
const hash = createHash("sha256");
for (const file of files) hash.update(file).update(readFileSync("dist" + file));
const worker = readFileSync("worker.js", "utf8");
const key = "statforge-shell-" + hash.update(worker).digest("hex").slice(0, 20);
writeFileSync(
  "dist/sw.js",
  "const shell=" +
    JSON.stringify(key) +
    ",files=" +
    JSON.stringify(files) +
    ";\n" +
    worker,
);
console.log(key, files.length, "offline assets");
