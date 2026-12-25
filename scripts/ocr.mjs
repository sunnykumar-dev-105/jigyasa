import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public/ocr", { recursive: true });
for (const path of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js",
  ...["eng", "hin", "ben", "mar", "tam", "tel"].map(
    (code) =>
      "@tesseract.js-data/" +
      code +
      "/4.0.0_best_int/" +
      code +
      ".traineddata.gz",
  ),
]) {
  copyFileSync("node_modules/" + path, "public/ocr/" + path.split("/").pop());
}
import sharp from "sharp";
for (const size of [192, 512])
  await sharp("public/logo.svg", { density: 768 })
    .resize(size)
    .png()
    .toFile("public/icon-" + size + ".png");
