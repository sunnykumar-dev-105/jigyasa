import { SourceLanguage, PhotoTools } from "./PhotoTools";
import { AppTools, Loading } from "./AppTools";
import { warm, type Crop } from "./scanner";
import type { ScanSource } from "./files";
import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowLeft,
  Camera,
  Images,
  FileText,
  ChevronDown,
  Languages,
  BookMarked,
  GraduationCap,
  Trash2,
  X,
  ShieldCheck,
  BookOpen,
  ChevronRight,
  NotebookPen,
  CheckCircle2,
} from "lucide-react";
import {
  languages,
  chunkPages,
  preview,
  isPack,
  type Lang,
  type Part,
} from "./engine";
import { localize } from "./locale";
import {
  ask,
  begin,
  guided,
  loadNotes,
  message,
  storageKey,
  pictures,
  type Session,
} from "./study";
import { Lesson, Revision } from "./Lesson";
import "./style.css";

type Screen = "start" | "map" | "study" | "saved" | "revision";
function App() {
  const [lang, setLang] = useState<Lang>("hi");
  const [grade, setGrade] = useState(0);
  const [pages, setPages] = useState([""]);
  const [page, setPage] = useState(0);
  const [photoLang, setPhotoLang] = useState("eng");
  const [scans, setScans] = useState<Record<number, ScanSource>>({});
  const [previous, remember] = useState<{
    index: number;
    text: string;
    source: ScanSource;
  }>();
  const [file, setFile] = useState(false);
  const [screen, setScreen] = useState<Screen>("start");
  const [parts, setParts] = useState<Part[]>([]);
  const [sessions, setSessions] = useState<Record<number, Session>>({});
  const [current, setCurrent] = useState(0);
  const [notes, setNotes] = useState(loadNotes);
  const [opened, setOpened] = useState<Session>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [carry, setCarry] = useState(true);
  const completed = Object.values(sessions).filter(
    (s) => s.answers.length === 5,
  );
  const profile = completed.find((s) => !s.inherited)?.answers;
  const [shelf, setShelf] = useState(false);
  const [remove, setRemove] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AbortController | null>(null);
  const t = (hi: string, en: string) =>
    lang === "hi" ? hi : localize(lang, en);
  const length = pages.reduce((n, p) => n + p.length, 0);
  const session = screen === "saved" ? opened : sessions[current];
  useEffect(() => {
    document.documentElement.lang = session?.lang ?? lang;
  }, [session?.lang, lang]);
  useEffect(() => {
    if (error)
      document
        .querySelector("[role=alert]")
        ?.scrollIntoView({ block: "center" });
  }, [error]);
  useEffect(() => {
    window.scrollTo(0, 0);
    window.speechSynthesis?.cancel();
  }, [screen, current]);
  useEffect(() => {
    if (shelf) dialog.current?.showModal();
    else dialog.current?.close();
    setRemove("");
  }, [shelf]);
  function store(items: Session[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
      setNotes(items);
      return true;
    } catch {
      return false;
    }
  }
  function go(s: Screen) {
    controller.current?.abort();
    setError("");
    setBusy("");
    setScreen(s);
    setShelf(false);
  }
  function change(next: string[]) {
    setCarry(true);
    setPages(next);
    setError("");
    setParts([]);
    setSessions({});
  }
  async function using(
    label: string,
    fn: (signal: AbortSignal) => Promise<void>,
  ) {
    if (busy) return;
    const op = new AbortController();
    controller.current = op;
    setBusy(label);
    setError("");
    const timer = setTimeout(
      () => op.abort("timeout"),
      label.includes("OCR") ? 240000 : 75000,
    );
    try {
      await fn(op.signal);
    } catch (e) {
      if (!op.signal.aborted) setError(message(t, e));
    } finally {
      clearTimeout(timer);
      if (controller.current === op) {
        if (op.signal.reason === "timeout")
          setError(
            t(
              "समय ज़्यादा लग रहा है। छोटे हिस्से के साथ फिर कोशिश करो।",
              "That took too long. Try a smaller section.",
            ),
          );
        setBusy("");
      }
    }
  }
  async function again(crop: Crop) {
    const source = scans[page];
    if (!source) return;
    await using(
      "OCR · " + t("दोबारा पढ़ रहे हैं…", "Reading again…"),
      async (signal) => {
        try {
          const { readPhoto } = await import("./files");
          const result = await readPhoto(
            source.image,
            signal,
            (msg) => {
              if (!signal.aborted) setBusy(msg);
            },
            crop,
            true,
            photoLang,
          );
          signal.throwIfAborted();
          if (!result.text) throw Error("empty");
          remember({ index: page, text: pages[page], source });
          setScans({
            ...scans,
            [page]: { ...source, language: photoLang, info: result.info },
          });
          change(pages.map((v, i) => (i === page ? result.text : v)));
        } catch {
          if (!signal.aborted)
            setError(
              t(
                "यह हिस्सा साफ़ नहीं दिखा। दूसरी जगह चुनो।",
                "Could not read that selection. Try another area.",
              ),
            );
        }
      },
    );
  }
  async function upload(files: File[]) {
    if (!files.length) return;
    await using(
      "OCR · " + t("पेज पढ़ रहे हैं…", "Reading pages…"),
      async (signal) => {
        try {
          const { readPages } = await import("./files");
          const { pages: result, scans: images } = await readPages(
            files,
            (msg) => {
              if (!signal.aborted) setBusy(msg);
            },
            signal,
            photoLang,
          );
          signal.throwIfAborted();
          setScans(images);
          remember(undefined);
          change(result);
          setPage(0);
          setFile(true);
          if (result.some((s) => !s))
            setError(
              t(
                "कुछ पेज पढ़ नहीं पाए। खाली पेज पर टेक्स्ट लिखो या साफ़ फोटो लो।",
                "Some pages were unreadable. Fill empty pages or retake the photo.",
              ),
            );
        } catch (e) {
          if (!signal.aborted)
            setError(
              e instanceof Error && ["limit", "size"].includes(e.message)
                ? t(
                    "कुल 10 पेज और हर फ़ाइल 50 MB तक रखो।",
                    "Use up to 10 pages, 50 MB per file.",
                  )
                : t(
                    "फ़ाइल पढ़ नहीं पाए। साफ़ फोटो या बिना पासवर्ड वाली PDF चुनो।",
                    "Try a clear photo or an unlocked PDF.",
                  ),
            );
        }
      },
    );
  }
  function pick(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    void upload(files);
  }
  async function learn(list: Part[], index: number) {
    const part = list[index];
    function show() {
      setCurrent(index);
      go("study");
    }
    if (sessions[index]) {
      show();
      return;
    }
    await using(
      t("तुम्हारे लिए सवाल बना रहे हैं…", "Preparing your questions…"),
      async (signal) => {
        const pack = await ask(part.source, lang, grade, signal);
        signal.throwIfAborted();
        if (!isPack(pack)) throw Error("incomplete");
        const session = begin(part, pack, lang, grade);
        if (carry && profile && list.length > 1) {
          session.inherited = profile;
          session.answers = profile;
        }
        setSessions((old) => ({ ...old, [index]: session }));
        show();
      },
    );
  }
  function start() {
    if (!pages.some((p) => p.trim())) {
      setError(
        t(
          "पहले कोई सवाल लिखो या फ़ाइल चुनो।",
          "Type a topic or choose a file first.",
        ),
      );
      return;
    }
    if (length > 100000) {
      setError(
        t(
          "एक बार में 1 लाख अक्षर तक पढ़ सकते हैं।",
          "Use up to 100,000 characters at a time.",
        ),
      );
      return;
    }
    const list = chunkPages(pages, !file && length < 160);
    setParts(list);
    if (list.length > 1) go("map");
    else void learn(list, 0);
  }
  function openGuided(i: number) {
    const { part, pack, picture } = guided(lang, i);
    setSessions({ 0: begin(part, pack, lang, grade, picture) });
    setParts([]);
    setCurrent(0);
    go("study");
  }
  function home() {
    if (!parts.length) setSessions({});
    go("start");
  }
  function update(s: Session) {
    if (screen === "saved") setOpened(s);
    else setSessions((old) => ({ ...old, [current]: s }));
  }
  const uploaders = [
    { id: "camera", label: t("कैमरा", "Camera"), icon: Camera },
    { id: "images", label: t("फ़ोटो", "Photos"), icon: Images },
    { id: "pdf", label: "PDF", icon: FileText },
  ];
  return (
    <>
      <header>
        <nav className="wrap flex items-center justify-between gap-2">
          <button onClick={home} className="brand">
            <img src="/logo.svg" alt="" />
            Jigyasa
          </button>
          <div className="flex gap-2 items-center">
            {screen === "start" && (
              <label className="picker">
                <Languages />
                {languages[lang]}
                <ChevronDown />
                <select
                  aria-label="Language"
                  value={lang}
                  disabled={!!busy}
                  onChange={(e) => {
                    setLang(e.target.value as Lang);
                    setSessions({});
                    setError("");
                  }}
                >
                  {Object.entries(languages).map(([k, name]) => (
                    <option key={k} value={k}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              className="quiet"
              onClick={() => setShelf(true)}
              disabled={!!busy}
            >
              <BookMarked />
              {t("मेरे नोट्स", "My notes")}
              {notes.length > 0 && <b className="count">{notes.length}</b>}
            </button>
          </div>
        </nav>
      </header>
      <main className="wrap">
        {screen === "start" && (
          <>
            <section className="hero">
              <div>
                <div className="eyebrow">
                  <span /> {t("कक्षा 6 से 12", "CLASSES 6 – 12")}
                </div>
                <h1>{t("आज क्या समझना है?", "What shall we explore?")}</h1>
                <p>
                  {t(
                    "अपनी भाषा में समझो। फिर वही बात English में कहना सीखो।",
                    "Start with a topic, a question or a chapter.",
                  )}
                </p>
              </div>
              <img src="/owl.svg" alt="" />
            </section>
            <section
              className="composer card"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void upload(Array.from(e.dataTransfer.files));
              }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <strong className="flex gap-2 items-center">
                  <NotebookPen className="accent" />
                  {file
                    ? t("टेक्स्ट जाँच लो", "Review your material")
                    : t("अपना सवाल", "Your material")}
                </strong>
                <label className="picker level">
                  <GraduationCap />
                  {grade
                    ? t("कक्षा ", "Class ") + grade
                    : t("कक्षा वैकल्पिक", "Class · optional")}
                  <ChevronDown />
                  <select
                    disabled={!!busy}
                    aria-label="Class"
                    value={grade}
                    onChange={(e) => {
                      setGrade(Number(e.target.value));
                      setSessions({});
                    }}
                  >
                    <option value={0}>{t("खुद चुनने दो", "Automatic")}</option>
                    {[6, 7, 8, 9, 10, 11, 12].map((i) => (
                      <option key={i} value={i}>
                        {t("कक्षा ", "Class ") + i}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {file && (
                <div className="pages">
                  {pages.map((s, i) => (
                    <button
                      disabled={!!busy}
                      className={page === i ? "active" : ""}
                      key={i}
                      onClick={() => setPage(i)}
                    >
                      {t("पेज", "Page")} {i + 1}
                      {!s.trim() ? " !" : ""}
                    </button>
                  ))}
                </div>
              )}
              {(!file || scans[page]) && (
                <SourceLanguage
                  language={photoLang}
                  set={setPhotoLang}
                  disabled={!!busy}
                  t={t}
                />
              )}
              {file && scans[page] && (
                <PhotoTools
                  key={page}
                  source={scans[page]}
                  t={t}
                  busy={!!busy}
                  again={again}
                  undo={
                    previous?.index === page
                      ? () => {
                          setScans({ ...scans, [page]: previous.source });
                          change(
                            pages.map((v, i) =>
                              i === page ? previous.text : v,
                            ),
                          );
                          remember(undefined);
                        }
                      : undefined
                  }
                />
              )}
              <textarea
                aria-label="Study material"
                disabled={!!busy}
                value={pages[page]}
                onPaste={(e) => {
                  if (e.clipboardData.files.length) {
                    e.preventDefault();
                    void upload(Array.from(e.clipboardData.files));
                  }
                }}
                onChange={(e) =>
                  change(pages.map((s, i) => (i === page ? e.target.value : s)))
                }
                placeholder={t(
                  "कोई टॉपिक लिखो, सवाल पूछो या किताब का पैराग्राफ यहाँ पेस्ट करो…",
                  "Type any topic, ask a question or paste your chapter…",
                )}
                rows={file ? 7 : 4}
              />
              {(file || length > 0) && (
                <div className="flex justify-between items-center mb-3">
                  <small>
                    {file
                      ? t(
                          "गलत शब्द ठीक करो। खाली पेज छोड़ देंगे।",
                          "Correct errors. Empty pages will be skipped.",
                        )
                      : length.toLocaleString()}
                  </small>
                  <button
                    disabled={!!busy}
                    className="link"
                    onClick={() => {
                      change([""]);
                      setPage(0);
                      setScans({});
                      remember(undefined);
                      setFile(false);
                    }}
                  >
                    <X />
                    {t("हटाओ", "Clear")}
                  </button>
                </div>
              )}
              <div className="bar">
                <div className="uploads">
                  {uploaders.map(({ id, label, icon: Icon }) => (
                    <div key={id}>
                      <input
                        id={id}
                        type="file"
                        hidden
                        multiple={id !== "camera"}
                        accept={
                          id === "pdf" ? "application/pdf,.pdf" : "image/*"
                        }
                        capture={id === "camera" ? "environment" : undefined}
                        onChange={pick}
                      />
                      <button
                        className={id}
                        disabled={!!busy}
                        onClick={() => {
                          if (id !== "pdf") {
                            void warm(photoLang).catch(() => {});
                            void import("./files").catch(() => {});
                          }
                          document.getElementById(id)?.click();
                        }}
                      >
                        <Icon />
                        {label}
                      </button>
                    </div>
                  ))}
                </div>
                <button className="primary" disabled={!!busy} onClick={start}>
                  {pages.filter((p) => p.trim()).length > 1 || length > 3400
                    ? t("हिस्से देखो", "Show learning plan")
                    : t("मुझे समझाओ", "Teach me")}
                  <ArrowRight />
                </button>
              </div>
            </section>
            <AppTools t={t} />
            <div className="fine">
              <ShieldCheck />
              {t(
                "10 पेज तक · फोटो इसी डिवाइस पर पढ़ी जाएगी। चुना हुआ टेक्स्ट AI को जाएगा। नाम और निजी जानकारी हटा दो।",
                "Up to 10 pages · On-device OCR. Selected text goes to AI. Remove names and private details.",
              )}
            </div>
          </>
        )}
        {screen === "map" && (
          <section className="study">
            <button className="link" onClick={home}>
              <ArrowLeft />
              {t("टेक्स्ट बदलो", "Edit material")}
            </button>
            <h2>{t("कौन सा हिस्सा समझना है?", "Your learning plan")}</h2>
            <p>
              {t(
                "एक बार में एक हिस्सा पढ़ो। किसी भी पेज से शुरू कर सकते हो।",
                "Learn one section at a time. Start on any page.",
              )}
            </p>
            {profile && (
              <label className="preference">
                <input
                  type="checkbox"
                  checked={carry}
                  onChange={(e) => setCarry(e.currentTarget.checked)}
                />
                {t(
                  "अगले हिस्सों में भी इसी तरह समझाओ",
                  "Reuse my learning preferences for new sections",
                )}
              </label>
            )}
            {completed.length > 0 && (
              <button
                className="quiet mt-3"
                disabled={!!busy}
                onClick={() => go("revision")}
              >
                <BookMarked />
                {t("पढ़े हुए हिस्सों के नोट्स", "Notes for studied sections")} ·{" "}
                {completed.length} / {parts.length}
              </button>
            )}
            <div className="grid md:grid-cols-2 gap-3 mt-5">
              {parts.map((p, i) => (
                <button
                  key={i}
                  disabled={!!busy}
                  className="row"
                  onClick={() => learn(parts, i)}
                >
                  <span>{sessions[i] ? <CheckCircle2 /> : i + 1}</span>
                  <div>
                    <small>
                      {t("पेज", "Page")} {p.page}
                    </small>
                    {sessions[i]?.pack.title ?? preview(p.source)}
                  </div>
                  <ChevronRight />
                </button>
              ))}
            </div>
          </section>
        )}
        {screen === "revision" && (
          <Revision sessions={completed} t={t} back={() => go("map")} />
        )}
        {busy && <Loading text={busy} cancel={() => go(screen)} t={t} />}
        {error && (
          <div className="warning" role="alert">
            {error}
          </div>
        )}
        {screen === "start" && (
          <section className="suggestions">
            <div className="flex items-center justify-between mb-4">
              <h3>
                <BookOpen />
                {t("इनसे शुरू करके देखो", "Try a guided lesson")}
              </h3>
              <small>{t("ऑफ़लाइन भी", "Offline too")}</small>
            </div>
            <div className="tiles">
              {pictures.slice(0, lang === "hi" ? 4 : 1).map((pic, i) => (
                <button
                  key={pic}
                  className={"tile " + pic}
                  disabled={!!busy}
                  onClick={() => openGuided(i)}
                >
                  <img src={"/" + pic + ".svg"} alt="" />
                  <span>
                    <small>
                      {
                        [
                          "Evaporation",
                          "Photosynthesis",
                          "Light & sound",
                          "Opportunity cost",
                        ][i]
                      }
                    </small>
                    {lang === "hi"
                      ? [
                          "कपड़े कैसे सूखते हैं?",
                          "पौधे खाना कैसे बनाते हैं?",
                          "गरज बाद में क्यों सुनाई देती है?",
                          "चुनने की कीमत क्या है?",
                        ][i]
                      : guided(lang, 0).pack.title}
                  </span>
                  <ArrowRight />
                </button>
              ))}
            </div>
          </section>
        )}
        {(screen === "study" || screen === "saved") && session && (
          <Lesson
            key={screen + session.id}
            session={session}
            update={update}
            save={(s) => store([s, ...notes.filter((n) => n.id !== s.id)])}
            saved={screen === "saved"}
            back={() => {
              if (screen === "saved") {
                home();
                setShelf(true);
              } else if (parts.length > 1) go("map");
              else home();
            }}
            count={screen === "saved" ? 1 : parts.length}
            index={current}
            next={() => learn(parts, current + 1)}
            busy={!!busy}
          />
        )}
      </main>
      <footer className="wrap">
        {t(
          "AI के जवाब में गलती हो सकती है। ज़रूरी बातें अपनी किताब से मिलाओ।",
          "AI can make mistakes. Check important details against your textbook.",
        )}
      </footer>
      <dialog ref={dialog} onClose={() => setShelf(false)}>
        <div className="flex justify-between gap-4 items-center">
          <h2>{t("मेरे नोट्स", "My notes")}</h2>
          <button
            className="quiet"
            aria-label="Close"
            onClick={() => setShelf(false)}
          >
            <X />
          </button>
        </div>
        <p>
          {t(
            "सिर्फ़ इस ब्राउज़र में सेव किए गए पाठ।",
            "Lessons saved in this browser only.",
          )}
        </p>
        {!notes.length && (
          <div className="empty">
            <BookMarked />
            {t(
              "पाठ में “नोट्स” खोलकर सेव करो।",
              "Open Notes in a lesson to save it.",
            )}
          </div>
        )}
        {notes.map((n) => (
          <div className="flex gap-2 mt-3" key={n.id}>
            <button
              className="row grow"
              onClick={() => {
                setOpened(n);
                go("saved");
              }}
            >
              {n.pack.title}
              <ChevronRight />
            </button>
            <button
              className="quiet"
              aria-label="Delete"
              onClick={() => {
                if (n.id === remove) {
                  if (!store(notes.filter((s) => s.id !== n.id)))
                    window.alert(t("हटा नहीं पाए", "Could not delete"));
                  setRemove("");
                } else setRemove(n.id);
              }}
            >
              <Trash2 />
              {remove === n.id && t("हटाएँ?", "Delete?")}
            </button>
          </div>
        ))}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
