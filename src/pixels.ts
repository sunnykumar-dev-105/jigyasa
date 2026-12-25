// Estimate skew from the concentration of dark strokes in projected text lines.
// Work at thumbnail scale so searching angles is independent of camera resolution.
export function tilt(thumb: Uint8ClampedArray, w: number, h: number) {
  const xs: number[] = [],
    ys: number[] = [];
  const gray = (i: number) => thumb[i * 4 + 1];
  for (let y = 5; y < h - 5; y++)
    for (let x = 5; x < w - 5; x++) {
      const i = y * w + x;
      const local =
        gray(i - 4) + gray(i + 4) + gray(i - 4 * w) + gray(i + 4 * w);
      if (local - 4 * gray(i) > 124) {
        xs.push(x - w / 2);
        ys.push(y);
      }
    }
  if (xs.length < 60) return 0;
  const rows = new Uint32Array(w + h + 4),
    stride = Math.max(1, Math.floor(xs.length / 14000));
  function score(angle: number) {
    const m = Math.tan((angle * Math.PI) / 180);
    rows.fill(0);
    let total = 0;
    for (let j = 0; j < xs.length; j += stride) {
      const row = Math.floor(ys[j] - m * xs[j] + w / 2);
      total += 2 * rows[row]++ + 1;
    }
    return total;
  }
  const flat = score(0);
  let best = flat,
    angle = 0;
  for (let a = -18; a <= 18; a += 0.75) {
    const n = score(a);
    if (n > best) {
      best = n;
      angle = a;
    }
  }
  const coarse = angle;
  for (let j = -7; j <= 7; j++) {
    const a = coarse + j * 0.1,
      n = score(a);
    if (n > best) {
      best = n;
      angle = a;
    }
  }
  return best > flat * 1.045 && Math.abs(angle) > 0.24 ? angle : 0;
}

// A sliding local mean separates ink from page shadows without turning
// every small variation of the paper into a black pixel.
export function clean(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  detail: boolean,
) {
  const gray = new Uint8Array(w * h);
  let dark = 0;
  for (let i = 0; i < gray.length; i++) {
    const v =
      (rgba[i * 4] * 77 + rgba[i * 4 + 1] * 150 + rgba[i * 4 + 2] * 29) >> 8;
    gray[i] = v;
    if (v < 76) dark++;
  }
  if (dark > gray.length * 0.63)
    for (let i = 0; i < gray.length; i++) gray[i] = 255 - gray[i];
  const r = Math.max(12, Math.round(Math.max(w, h) / 65));
  const columns = new Int32Array(w);
  for (let y = 0; y < h; y++) {
    if (y === 0)
      for (let j = 0; j < Math.min(r, h); j++)
        for (let x = 0; x < w; x++) columns[x] += gray[j * w + x];
    const top = Math.max(0, y - r),
      bottom = Math.min(h, y + r + 1);
    const offset = y * w;
    let sum = 0;
    for (let x = 0; x < w; x++) {
      if (y + r < h) columns[x] += gray[offset + r * w + x];
      if (y > r) columns[x] -= gray[offset - (r + 1) * w + x];
      if (x < r) sum += columns[x];
    }
    for (let x = 0; x < w; x++) {
      if (x + r < w) sum += columns[x + r];
      if (x > r) sum -= columns[x - r - 1];
      const area =
        (bottom - top) * (Math.min(w, x + r + 1) - Math.max(0, x - r));
      const mean = sum / area;
      const i = offset + x;
      let v = gray[i];
      // A little local sharpening on the second pass helps defocused strokes.
      if (detail && x >= 2 && x < w - 2 && y >= 2 && y < h - 2) {
        const around =
          (gray[i - 2] + gray[i + 2] + gray[i - 2 * w] + gray[i + 2 * w]) / 4;
        v += Math.min(30, Math.max(-30, (v - around) * 1.25));
      }
      const contrast = (mean - v) / Math.max(45, mean);
      const value = detail ? (contrast > 0.13 ? 0 : 255) : 300 - contrast * 620;
      rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = value;
    }
  }
}
