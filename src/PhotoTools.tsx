import { useEffect, useRef, useState, type PointerEvent } from "react";
import { RotateCw, ScanLine, ScanText, Undo2 } from "lucide-react";
import type { Translate } from "./study";
import type { ScanSource } from "./files";
import { entire, scripts, type Crop } from "./scanner";
import { languages } from "./engine";

export function SourceLanguage({
  language,
  set,
  t,
  disabled,
}: {
  language: string;
  set: (v: string) => void;
  t: Translate;
  disabled: boolean;
}) {
  return (
    <label className="sourceLanguage">
      <ScanText />
      {t("फोटो की भाषा", "Photo language")}
      <select
        aria-label="Photo language"
        value={language}
        disabled={disabled}
        onChange={(e) => set(e.target.value)}
      >
        {(Object.keys(scripts) as (keyof typeof scripts)[]).map((lang) => (
          <option key={lang} value={scripts[lang]}>
            {languages[lang]}
          </option>
        ))}
      </select>
    </label>
  );
}
export function PhotoTools({
  source,
  t,
  again,
  busy,
  undo,
}: {
  source: ScanSource;
  t: Translate;
  again: (c: Crop) => void;
  busy: boolean;
  undo?: () => void;
}) {
  const [crop, setCrop] = useState<Crop>(entire);
  const [preview, setPreview] = useState("");
  const [show, expand] = useState(
    !source.info.confidence || source.info.confidence < 68,
  );
  const origin = useRef<[number, number] | null>(null);
  const low = source.info.confidence < 75;
  useEffect(() => {
    const url = URL.createObjectURL(source.image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [source.image]);
  function point(e: PointerEvent<HTMLDivElement>): [number, number] {
    const box = e.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    return [
      clamp((e.clientX - box.left) / box.width),
      clamp((e.clientY - box.top) / box.height),
    ];
  }
  function draw(e: PointerEvent<HTMLDivElement>) {
    if (!origin.current) return;
    const [a, b] = origin.current,
      [x, y] = point(e);
    setCrop({
      ...crop,
      x: Math.min(a, x),
      y: Math.min(b, y),
      w: Math.abs(a - x),
      h: Math.abs(b - y),
    });
  }
  return (
    <div className={"reviewScan " + (low ? "unclear" : "")}>
      <div className="quality">
        <span>
          {low
            ? t("कुछ शब्द साफ़ नहीं हैं।", "Some words are unclear.")
            : t("फोटो से टेक्स्ट मिलाओ।", "Check against the photo.")}
        </span>
        <button
          className="link"
          onClick={() => expand(!show)}
          aria-expanded={show}
        >
          <ScanLine />
          {show ? t("छिपाओ", "Hide") : t("फोटो व क्रॉप", "Review & crop")}
        </button>
      </div>
      {source.info.uncertain.length > 0 && (
        <small>
          {t("ये शब्द जाँचो", "Check these words")} ·{" "}
          {source.info.uncertain.join(" · ")}
        </small>
      )}
      {show && (
        <>
          <p>
            {t(
              "फोटो पर उँगली खींचकर एक पैराग्राफ चुनो। छाया या पन्ने का किनारा बाहर रखो।",
              "Drag across one paragraph. Leave out page edges and shadows.",
            )}
          </p>
          <div
            className="photoFrame"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              origin.current = point(e);
            }}
            onPointerMove={draw}
            onPointerUp={(e) => {
              draw(e);
              origin.current = null;
              setCrop((c) =>
                c.w < 0.03 || c.h < 0.015 ? { ...entire, turn: c.turn } : c,
              );
            }}
            onPointerCancel={() => {
              origin.current = null;
              setCrop(entire);
            }}
          >
            <img
              src={preview}
              draggable={false}
              alt={t("मूल फोटो", "Original photo")}
            />
            <i
              style={{
                left: crop.x * 100 + "%",
                top: crop.y * 100 + "%",
                width: crop.w * 100 + "%",
                height: crop.h * 100 + "%",
              }}
            />
          </div>
          <div className="tools">
            <button
              disabled={busy}
              className="quiet"
              onClick={() => setCrop(entire)}
            >
              {t("पूरा पेज", "Full page")}
            </button>
            <button
              className="quiet"
              disabled={busy}
              aria-label="Rotate scan clockwise"
              onClick={() => setCrop({ ...crop, turn: (crop.turn + 1) % 4 })}
            >
              <RotateCw />
              {90 * crop.turn}°
            </button>
            <button
              className="primary"
              disabled={busy || crop.w < 0.03 || crop.h < 0.015}
              onClick={() => again(crop)}
            >
              <ScanText />
              {t("फिर से पढ़ो", "Read selection")}
            </button>
          </div>
        </>
      )}
      {undo && (
        <button disabled={busy} className="link" onClick={undo}>
          <Undo2 />
          {t("पुराना टेक्स्ट वापस लाओ", "Restore previous text")}
        </button>
      )}
    </div>
  );
}
