import { clean, tilt } from "./pixels";
import type { Worker as OCRWorker } from "tesseract.js";
export type Crop = { x: number; y: number; w: number; h: number; turn: number };
export type ScanInfo = {
  confidence: number;
  uncertain: string[];
  angle: number;
};
export const entire: Crop = { x: 0, y: 0, w: 1, h: 1, turn: 0 };

export const scripts = {
  en: "eng",
  hi: "hin",
  bn: "ben",
  mr: "mar",
  ta: "tam",
  te: "tel",
};
let script = "eng";
let engine: Promise<OCRWorker> | undefined;
let idle: number | undefined;
let report: ((p: number) => void) | undefined;

function stop() {
  clearTimeout(idle);
  const previous = engine;
  engine = undefined;
  report = undefined;
  previous?.then((w) => w.terminate()).catch(() => {});
}
function release() {
  clearTimeout(idle);
  idle = window.setTimeout(stop, 90000);
}
export function warm(language = "eng") {
  if (language !== script) {
    stop();
    script = language;
  }
  if (!engine) {
    const request = import("tesseract.js").then(({ createWorker }) =>
      createWorker(language, 1, {
        workerPath: "/ocr/worker.min.js",
        workerBlobURL: false,
        corePath: "/ocr",
        langPath: "/ocr",
        cacheMethod: "none",
        logger: (m) => {
          if (m.status === "recognizing text")
            report?.(Math.round(m.progress * 100));
        },
        errorHandler: () => {},
      }),
    );
    engine = request;
    request.catch(() => {
      if (engine === request) engine = undefined;
    });
  }
  release();
  return engine;
}
function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = Math.max(1, Math.round(w));
  el.height = Math.max(1, Math.round(h));
  return el;
}
async function normalize(img: ImageData, detail: boolean, signal: AbortSignal) {
  const { width: w, height: h } = img;
  const pixels = img.data;
  if (typeof Worker === "undefined") {
    clean(pixels, w, h, detail);
    return img;
  }
  const task = new Worker(new URL("./scan.worker.ts", import.meta.url), {
    type: "module",
  });
  try {
    return await new Promise<ImageData>((resolve, reject) => {
      signal.throwIfAborted();
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      task.onmessage = (e) => resolve(new ImageData(e.data, w, h));
      task.onerror = () => reject(Error("filter"));
      task.postMessage({ pixels, w, h, detail }, [pixels.buffer]);
    });
  } finally {
    task.terminate();
  }
}
export async function prepare(
  input: ImageBitmap | HTMLCanvasElement,
  crop: Crop,
  detail: boolean,
  signal: AbortSignal,
) {
  const { width: iw, height: ih } = input;
  const sx = crop.x * iw,
    sy = crop.y * ih,
    sw = crop.w * iw,
    sh = crop.h * ih;
  const turn = (crop.turn * Math.PI) / 2;
  const max = Math.max(sw, sh);
  const ratio = Math.min(
    2.4,
    (detail ? 2580 : 1970) / max,
    Math.max(1, 1440 / max) * (detail ? 1.45 : 1),
  );
  const w = sw * ratio,
    h = sh * ratio;
  const tiny = canvas(
    ((crop.turn % 2 ? sh : sw) * 600) / max,
    ((crop.turn % 2 ? sw : sh) * 600) / max,
  );
  const ctx = tiny.getContext("2d")!;
  ctx.translate(tiny.width / 2, tiny.height / 2);
  ctx.rotate(turn);
  ctx.drawImage(
    input,
    sx,
    sy,
    sw,
    sh,
    (-sw * 300) / max,
    (-sh * 300) / max,
    (sw * 600) / max,
    (sh * 600) / max,
  );
  const angle = tilt(
    ctx.getImageData(0, 0, tiny.width, tiny.height).data,
    tiny.width,
    tiny.height,
  );
  const rotation = turn - (angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rotation)),
    sin = Math.abs(Math.sin(rotation));
  const out = canvas(w * cos + h * sin + 24, w * sin + h * cos + 24);
  const target = out.getContext("2d", { willReadFrequently: true })!;
  target.fillStyle = "white";
  target.fillRect(0, 0, out.width, out.height);
  target.translate(out.width / 2, out.height / 2);
  target.rotate(rotation);
  target.imageSmoothingQuality = "high";
  target.drawImage(input, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  const pixels = target.getImageData(0, 0, out.width, out.height);
  try {
    target.putImageData(await normalize(pixels, detail, signal), 0, 0);
  } catch {
    signal.throwIfAborted();
    const copy = target.getImageData(0, 0, out.width, out.height);
    clean(copy.data, out.width, out.height, detail);
    target.putImageData(copy, 0, 0);
  }
  return { out, angle };
}
export async function scan(
  input: ImageBitmap | HTMLCanvasElement,
  signal: AbortSignal,
  progress: (percent: number) => void,
  crop = entire,
  detail = false,
  language = "eng",
) {
  signal.throwIfAborted();
  const pending = warm(language);
  clearTimeout(idle);
  const abort = () => stop();
  signal.addEventListener("abort", abort, { once: true });
  let out: HTMLCanvasElement | undefined;
  try {
    const frame = await prepare(input, crop, detail, signal);
    out = frame.out;
    const worker = await pending;
    signal.throwIfAborted();
    report = progress;
    await worker.setParameters({
      user_defined_dpi: "300",
      tessedit_pageseg_mode: (detail ? "6" : "3") as import("tesseract.js").PSM,
    });
    const result = worker.recognize(out, {}, { text: true, tsv: true });
    const { data } = await new Promise<Awaited<typeof result>>(
      (resolve, reject) => {
        const cancel = () => reject(signal.reason);
        signal.addEventListener("abort", cancel, { once: true });
        result
          .then(resolve, reject)
          .finally(() => signal.removeEventListener("abort", cancel));
      },
    );
    const uncertain = new Set<string>();
    for (const row of (data.tsv || "").split("\n")) {
      const values = row.split("\t");
      if (values[0] === "5" && Number(values[10]) < 65 && values[11]?.trim())
        uncertain.add(values[11].trim());
    }
    return {
      text: data.text.trim(),
      info: {
        confidence: data.confidence,
        uncertain: [...uncertain].slice(0, 12),
        angle: frame.angle,
      },
    };
  } finally {
    if (out) out.width = out.height = 1;
    signal.removeEventListener("abort", abort);
    if (engine === pending) {
      report = undefined;
      release();
    }
  }
}
