import { clean } from "./pixels";
self.onmessage = ({ data }) => {
  const { pixels, w, h, detail } = data;
  clean(pixels, w, h, detail);
  self.postMessage(pixels, { transfer: [pixels.buffer] });
};
