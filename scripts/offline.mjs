import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const diskFiles = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && !["_headers", "sw.js"].includes(e.name))
  .map((e) =>
    (e.parentPath + "/" + e.name).replaceAll("\\", "/").replace(/^dist/, ""),
  )
  .sort();
const hash = createHash("sha256");
for (const path of diskFiles)
  hash.update(path).update(readFileSync("dist" + path));
const worker = readFileSync("scripts/cache.js", "utf8");
hash.update(worker);
const files = diskFiles.map((path) => (path === "/index.html" ? "/" : path));
const assets = files.filter(
  (p) =>
    !p.startsWith("/ocr/") &&
    !/pdf\.worker|\/pdf-|KaTeX|tesseract|\.ttf$/.test(p),
);
writeFileSync(
  "dist/sw.js",
  "const version='jigyasa-" +
    hash.digest("hex").slice(0, 12) +
    "', shell=" +
    JSON.stringify(assets) +
    ", files=" +
    JSON.stringify(files) +
    ";\n" +
    worker,
);
