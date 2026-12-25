import workerURL from "pdfjs-dist/build/pdf.worker.min.mjs?url";
async function scanner() {
  const { createWorker } = await import("tesseract.js");
  return createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    workerBlobURL: false,
    corePath: "/ocr/tesseract-core-lstm.wasm.js",
    langPath: "/ocr",
    cacheMethod: "none",
    errorHandler: () => {},
  });
}
export async function readPages(
  files: File[],
  notify: (msg: string) => void,
  signal: AbortSignal,
) {
  if (files.length > 10 || files.length === 0) throw Error("limit");
  const pages: string[] = [];
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d")!;
  let worker: Awaited<ReturnType<typeof scanner>> | undefined;
  const scan = async () => {
    signal.throwIfAborted();
    try {
      worker ??= await scanner();
      signal.throwIfAborted();
      return (await worker.recognize(canvas)).data.text.trim();
    } catch {
      return "";
    } finally {
      canvas.width = canvas.height = 1;
    }
  };
  try {
    for (const file of files) {
      signal.throwIfAborted();
      if (file.size > 50 * 1024 * 1024) throw Error("size");
      if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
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
              .map((it) =>
                "str" in it ? it.str + (it.hasEOL ? "\n" : " ") : "",
              )
              .join("")
              .trim();
            if (text.length >= 32) {
              pages.push(text);
            } else {
              const v = p.getViewport({ scale: 1 });
              const viewport = p.getViewport({
                scale: Math.min(3, 2050 / Math.max(v.width, v.height)),
              });
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              await p.render({ canvas, viewport }).promise;
              notify("OCR · " + n + " / " + doc.numPages);
              pages.push((await scan()) || text);
            }
            p.cleanup();
          }
        } finally {
          await task.destroy();
        }
      } else {
        notify("OCR · " + (pages.length + 1) + " / " + files.length);
        const img = await createImageBitmap(file);
        const ratio = Math.min(2, 2000 / Math.max(img.width, img.height));
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        img.close();
        pages.push(await scan());
      }
    }
    signal.throwIfAborted();
    return pages;
  } finally {
    await worker?.terminate();
    canvas.width = canvas.height = 1;
  }
}
