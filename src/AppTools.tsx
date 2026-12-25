import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Translate } from "./study";
interface Installer extends Event {
  prompt: () => Promise<{ outcome: string }>;
}
let pending: Installer | undefined;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  pending = e as Installer;
});
window.addEventListener("appinstalled", () => {
  pending = undefined;
});

export function AppTools({ t }: { t: Translate }) {
  const [notice, set] = useState("");
  const [installed, done] = useState(
    () =>
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone,
  );
  useEffect(() => {
    const finish = () => {
      done(true);
      set("");
    };
    window.addEventListener("appinstalled", finish);
    return () => window.removeEventListener("appinstalled", finish);
  }, []);
  async function install() {
    if (pending) {
      const event = pending;
      pending = undefined;
      try {
        await event.prompt();
        return;
      } catch {}
    }
    const ios =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    set(
      ios
        ? t(
            "Safari में खोलो → शेयर → होम स्क्रीन पर जोड़ो → Open as Web App",
            "Safari → Share → Add to Home Screen → Open as Web App",
          )
        : t(
            "Chrome या Edge में खोलो। मेन्यू में Install app या होम स्क्रीन पर जोड़ें चुनो।",
            "Open in Chrome or Edge. Use Install app or Add to Home Screen in the menu.",
          ),
    );
  }
  async function share() {
    const url = location.origin + "/";
    try {
      if (navigator.share) {
        await navigator.share({ title: "Jigyasa", url });
        return;
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      set(t("ऐप का लिंक कॉपी हो गया।", "App link copied."));
    } catch {
      set(url);
    }
  }
  return (
    <div className="appTools">
      {!installed && (
        <button className="link" onClick={install}>
          <Download />
          {t("ऐप इंस्टॉल करो", "Install Jigyasa")}
        </button>
      )}
      <button className="link" onClick={share}>
        <Share2 />
        {t("लिंक शेयर करो", "Share app")}
      </button>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}

export function Loading({
  text,
  t,
  cancel,
}: {
  text: string;
  t: Translate;
  cancel: () => void;
}) {
  const [time, elapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(
      () => elapsed(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, []);
  const pct = text.match(/(\d+)%/);
  return (
    <div className="status" role="status">
      <div className="grow">
        {text}
        <progress max={100} value={pct ? Number(pct[1]) : undefined} />
        {time >= 7 && (
          <small>
            {time}s ·{" "}
            {t(
              "काम जारी है। पेज खुला रखो।",
              "Still working. Keep this page open.",
            )}
          </small>
        )}
      </div>
      <button onClick={cancel}>{t("रुको", "Cancel")}</button>
    </div>
  );
}
