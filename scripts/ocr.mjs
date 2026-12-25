import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public/ocr", { recursive: true });
for (const path of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
]) {
  copyFileSync("node_modules/" + path, "public/ocr/" + path.split("/").pop());
}
import sharp from "sharp";
for (const size of [192, 512])
  await sharp("public/logo.svg", { density: 768 })
    .resize(size)
    .png()
    .toFile("public/icon-" + size + ".png");
