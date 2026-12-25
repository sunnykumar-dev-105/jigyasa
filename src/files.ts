import workerURL from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { scan, entire, type Crop, type ScanInfo } from "./scanner";
export type ScanSource = { image: Blob; info: ScanInfo; language: string };
export async function readPhoto(
  image: Blob,
  signal: AbortSignal,
  notify: (s: string) => void,
  crop: Crop = entire,
  detail = false,
  language = "eng",
) {
  const bitmap = await createImageBitmap(image);
  try {
    const run = (fine: boolean) =>
      scan(
        bitmap,
        signal,
        (p) => notify("OCR · " + p + "%"),
        crop,
        fine,
        language,
      );
    const result = await run(detail);
    if (!detail && (!result.text || result.info.confidence < 52)) {
      signal.throwIfAborted();
      notify("OCR · 2 / 2");
      try {
        const retry = await run(true);
        const score = (r: typeof result) =>
          (r.info.confidence + 1) *
          Math.sqrt(
            Math.min(110, r.text.replace(/[^\p{L}\p{N}]/gu, "").length),
          );
        if (retry.text && (!result.text || score(retry) > score(result)))
          return retry;
      } catch {
        signal.throwIfAborted();
      }
    }
    return result;
  } finally {
    bitmap.close();
  }
}
export async function readPages(
  files: File[],
  notify: (msg: string) => void,
  signal: AbortSignal,
  language = "eng",
) {
  if (files.length === 0 || files.length > 10) throw Error("limit");
  const pages: string[] = [],
    scans: Record<number, ScanSource> = {};
  async function append(image: Blob, backup = "") {
    signal.throwIfAborted();
    try {
      const result = await readPhoto(
        image,
        signal,
        notify,
        entire,
        false,
        language,
      );
      scans[pages.length] = { image, info: result.info, language };
      pages.push(result.text || backup);
    } catch {
      signal.throwIfAborted();
      scans[pages.length] = {
        image,
        language,
        info: { angle: 0, uncertain: [], confidence: 0 },
      };
      pages.push(backup);
    }
  }
  for (const file of files) {
    signal.throwIfAborted();
    if (file.size > 50 * 1024 * 1024) throw Error("size");
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
      if (pages.length >= 10) throw Error("limit");
      notify("OCR · " + (pages.length + 1) + " / " + files.length);
      await append(file);
      continue;
    }
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = workerURL;
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      useSystemFonts: true,
      stopAtErrors: true,
    });
    try {
      const doc = await task.promise;
      if (doc.numPages + pages.length > 10) throw Error("limit");
      for (let n = 1; n <= doc.numPages; n++) {
        signal.throwIfAborted();
        notify("PDF · " + n + " / " + doc.numPages);
        const p = await doc.getPage(n);
        const content = await p.getTextContent();
        const text = content.items
          .map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : " ") : ""))
          .join("")
          .trim();
        if (text.length >= 32) pages.push(text);
        else {
          const v = p.getViewport({ scale: 1 });
          const viewport = p.getViewport({
            scale: Math.min(3, 2200 / Math.max(v.width, v.height)),
          });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await p.render({ canvas, viewport }).promise;
          notify("OCR · " + n + " / " + doc.numPages);
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/png"),
          );
          canvas.width = canvas.height = 1;
          if (blob) await append(blob, text);
          else pages.push(text);
        }
        p.cleanup();
      }
    } finally {
      await task.destroy();
    }
  }
  signal.throwIfAborted();
  return { pages, scans };
}
