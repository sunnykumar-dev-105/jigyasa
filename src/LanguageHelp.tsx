import { useEffect, useRef, useState } from "react";
import { Languages, ChevronDown, BookOpen, LoaderCircle } from "lucide-react";
import { languages, type Lang } from "./engine";
import { ask, message, type Session, type Translate } from "./study";

export function LanguageHelp({
  s,
  t,
  question,
}: {
  s: Session;
  t: Translate;
  question?: string;
}) {
  const [lang, setLang] = useState<Lang>(s.lang === "en" ? "hi" : s.lang);
  const [word, setWord] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const op = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      op.current?.abort();
    },
    [],
  );
  async function explain(term: string, mode: "question" | "word") {
    if (!term.trim() || busy) return;
    const req = new AbortController();
    op.current = req;
    setReply("");
    setBusy(true);
    const timer = setTimeout(() => req.abort(), 68000);
    try {
      const result = await ask(
        s.part.source,
        lang,
        s.grade,
        req.signal,
        term.slice(0, 350),
        mode,
      );
      if (!result.answer) throw Error("incomplete");
      setReply(result.answer);
    } catch (e) {
      setReply(message(t, e));
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  return (
    <aside className="languageHelp">
      <div className="flex flex-wrap items-center gap-2">
        <label className="picker">
          <Languages />
          {lang === "en" ? "Simple English" : languages[lang]}
          <ChevronDown />
          <select
            aria-label="Help language"
            value={lang}
            disabled={busy}
            onChange={(e) => {
              setLang(e.target.value as Lang);
              setReply("");
            }}
          >
            {Object.entries(languages).map(([k, v]) => (
              <option value={k} key={k}>
                {k === "en" ? "Simple English" : v}
              </option>
            ))}
          </select>
        </label>
        {question && (
          <button
            className="link"
            disabled={busy}
            onClick={() => explain(question, "question")}
          >
            {t("सवाल आसान करो", "Simplify question")}
          </button>
        )}
        <button
          className="link"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            setReply("");
          }}
        >
          <BookOpen />
          {t("शब्द का मतलब", "Word meaning")}
        </button>
      </div>
      {open && (
        <form
          className="flex mt-2 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void explain(word, "word");
          }}
        >
          <input
            aria-label="Word or phrase"
            maxLength={120}
            value={word}
            placeholder={t("शब्द या वाक्यांश लिखो…", "Type a word or phrase…")}
            onChange={(e) => {
              setWord(e.target.value);
              setReply("");
            }}
            disabled={busy}
          />
          <button className="primary" disabled={!word.trim() || busy}>
            {t("समझाओ", "Explain")}
          </button>
        </form>
      )}
      {busy && <LoaderCircle className="animate-spin mt-2" />}
      {reply && <p role="status">{reply}</p>}
    </aside>
  );
}
