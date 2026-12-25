import { LanguageHelp } from "./LanguageHelp";
import { Visual, FlowIcon } from "./Visual";
import { figureFor, revisionPack, values } from "./figures";
import { useEffect, useState, useRef, lazy, Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  HelpCircle,
  Layers,
  Lightbulb,
  LoaderCircle,
  Network,
  NotebookPen,
  Printer,
  RotateCcw,
  Save,
  Send,
  Volume2,
} from "lucide-react";
import { path, tests, type Pack, type Quiz } from "./engine";
import { localize } from "./locale";
import { ask, message, type Session, type Translate } from "./study";
const Formula = lazy(() => import("./Formula"));
function Text({ value }: { value: string }) {
  return (
    <>
      {value.split(/(\$[^$\n]+\$)/g).map((s, i) =>
        i % 2 ? (
          <Suspense key={i} fallback={s}>
            <Formula value={s.slice(1, -1)} />
          </Suspense>
        ) : (
          s
        ),
      )}
    </>
  );
}
function Speak({ value }: { value: string }) {
  if (!("speechSynthesis" in window)) return null;
  return (
    <button
      className="listen"
      aria-label={"Listen to " + value}
      onClick={() => {
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(value);
        utterance.lang = "en-IN";
        utterance.rate = 0.85;
        speechSynthesis.speak(utterance);
      }}
    >
      <Volume2 />
    </button>
  );
}
function Choices({
  s,
  quiz,
  answer,
  t,
}: {
  s: Session;
  quiz: Quiz;
  answer: (n: number) => void;
  t: Translate;
}) {
  const [flip] = useState(() => Math.random() < 0.5);
  return (
    <>
      <h2>
        <Text value={quiz.question} />
      </h2>
      <LanguageHelp key={s.lang} s={s} t={t} question={quiz.question} />
      {[flip ? 1 : 0, flip ? 0 : 1].map((n, i) => (
        <button className="row" key={i} onClick={() => answer(n)}>
          <span>{i ? "B" : "A"}</span>
          <div>
            <Text value={n ? quiz.correct : quiz.distractor} />
          </div>
          <ChevronRight />
        </button>
      ))}
      <button className="quiet mt-3" onClick={() => answer(2)}>
        <HelpCircle />
        {t("अभी पता नहीं", "Not sure yet")}
      </button>
    </>
  );
}
function Flow({ p }: { p: Pack }) {
  const [active, open] = useState(0);
  return (
    <div className="flow">
      {p.steps.map((s, i) => (
        <button key={i} aria-pressed={active === i} onClick={() => open(i)}>
          <b>
            <FlowIcon index={i} />
            {i + 1}
          </b>
          <strong>
            <Text value={s.label} />
          </strong>
          <span>
            <Text value={s.detail} />
          </span>
        </button>
      ))}
    </div>
  );
}
function Terms({ p }: { p: Pack }) {
  return (
    <div className="terms">
      {p.words.map((w, i) => (
        <div key={i}>
          <strong>
            <Text value={w.english} />
            <Speak value={w.english} />
          </strong>
          <span>
            <Text value={w.meaning} />
          </span>
        </div>
      ))}
    </div>
  );
}
function AskAgain({ s, t }: { s: Session; t: Translate }) {
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const op = useRef<AbortController | null>(null);
  useEffect(() => () => op.current?.abort(), []);
  async function send() {
    if (!question.trim() || busy) return;
    setReply("");
    setBusy(true);
    const controller = new AbortController();
    op.current = controller;
    const timer = setTimeout(() => controller.abort(), 70000);
    try {
      const data = await ask(
        s.part.source,
        s.lang,
        s.grade,
        controller.signal,
        question,
      );
      if (typeof data.answer !== "string") throw Error("incomplete");
      setReply(data.answer);
    } catch (e) {
      setReply(message(t, e));
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  return (
    <form
      className="doubt"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <label htmlFor="doubt">{t("अभी भी उलझन है?", "Still unclear?")}</label>
      <div className="flex gap-2 mt-2">
        <input
          id="doubt"
          value={question}
          maxLength={350}
          disabled={busy}
          placeholder={t("इसी पाठ से कुछ पूछो…", "Ask about this lesson…")}
          onChange={(e) => {
            setQuestion(e.target.value);
            setReply("");
          }}
        />
        <button
          className="primary"
          aria-label="Ask"
          disabled={busy || !question.trim()}
        >
          {busy ? <LoaderCircle className="animate-spin" /> : <Send />}
        </button>
      </div>
      {reply && (
        <p role="status">
          <Text value={reply} />
        </p>
      )}
    </form>
  );
}
function Notes({
  s,
  t,
  save,
}: {
  s: Session;
  t: Translate;
  save?: (s: Session) => boolean;
}) {
  const [notice, setNotice] = useState("");
  const p = revisionPack(s.part.source, s.pack, s.lang);
  const bullets = p.takeaways ?? [
    p.foundation,
    ...p.explain.split(/(?<=[।!?]|\.(?=\s+[A-Z]))\s+/u).filter(Boolean),
  ];
  const figure = figureFor(s.part.source, p, s.picture);
  let worked = "";
  if (figure.kind === "motion") {
    const { velocity, distance } = values(figure.a, figure.seconds);
    worked = "v = at = " + velocity + " m/s · s = ½at² = " + distance + " m";
  }
  if (figure.kind === "parallel") worked = "V₁ = V₂ · I = I₁ + I₂";
  const pitfalls =
    p.pitfall ||
    (figure.kind === "motion"
      ? t(
          "त्वरण वेग में बदलाव की दर है। दिशा बदलने पर चाल समान रहते हुए भी त्वरण हो सकता है।",
          "Acceleration measures change in velocity. Turning can cause acceleration even at constant speed.",
        )
      : figure.kind === "parallel"
        ? t(
            "समान वोल्टेज का अर्थ समान शक्ति नहीं है। स्थिर प्रतिरोध के लिए P = V²/R है।",
            "Equal voltage does not imply equal power. For a resistor, P = V²/R.",
          )
        : "");
  const content = [
    p.title,
    worked,
    p.example,
    ...bullets.map((b) => "• " + b),
    ...p.steps.map((a, i) => i + 1 + ". " + a.label + " — " + a.detail),
    ...p.words.map((a) => a.english + " — " + a.meaning),
    p.bridge,
    p.simpleEnglish,
    p.write,
    p.modelAnswer,
    pitfalls,
    p.transfer.question,
    p.transfer.correct,
    p.englishCheck.question,
    p.englishCheck.correct,
  ]
    .filter(Boolean)
    .join("\n\n");
  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setNotice(t("नोट्स कॉपी हो गए।", "Copied."));
    } catch {
      setNotice(
        t(
          "कॉपी की अनुमति नहीं मिली। प्रिंट से PDF बनाओ।",
          "Copy unavailable. Use Print to save a PDF.",
        ),
      );
    }
  }
  return (
    <div className="notes">
      {save && (
        <div className="tools">
          <button
            className="primary"
            onClick={() =>
              setNotice(
                save(s)
                  ? t("इस ब्राउज़र में सेव हो गया।", "Saved on this browser.")
                  : t(
                      "जगह नहीं मिली। PDF सेव करो।",
                      "Storage unavailable. Save a PDF instead.",
                    ),
              )
            }
          >
            <Save />
            {t("सेव करो", "Save")}
          </button>
          <button className="quiet" onClick={() => void copy()}>
            <Copy />
            {t("कॉपी", "Copy")}
          </button>
          <button className="quiet" onClick={() => window.print()}>
            <Printer />
            Print / PDF
          </button>
          <small>
            {t(
              "सेव करने पर इस डिवाइस में पाठ, चुना टेक्स्ट और जवाब रहेंगे।",
              "Saving keeps this section and your answers on this device.",
            )}
          </small>
        </div>
      )}
      {notice && (
        <p role="status" className="accent">
          {notice}
        </p>
      )}
      <div className="noteHeading">
        <img src="/logo.svg" alt="" />
        Jigyasa ·{" "}
        {s.grade
          ? t("कक्षा ", "Class ") + s.grade
          : t("रिविज़न", "Revision")}{" "}
        <span>
          {t("पेज", "Page")} {s.part.page}
        </span>
      </div>
      <h3>{t("याद रखने की बातें", "Key ideas")}</h3>
      <ul>
        {bullets.map((s, i) => (
          <li key={i}>
            <Text value={s} />
          </li>
        ))}
      </ul>
      <Visual s={s} t={t} />
      <h3>{t("एक नज़र में", "Steps")}</h3>
      <Flow p={p} />
      <div className="worked">
        <strong>{t("उदाहरण से समझो", "Example")}</strong>
        <p>
          <Text value={p.example} />
        </p>
      </div>
      {pitfalls && (
        <div className="pitfall">
          <b>{t("यह गलती मत करना", "Watch out")}</b>
          <p>
            <Text value={pitfalls} />
          </p>
        </div>
      )}
      <div className="revisionPractice">
        <div className="noteHeading">
          <img src="/logo.svg" alt="" />
          {t("अभ्यास पत्र", "Practice sheet")}
          <span>{p.title}</span>
        </div>
        <h3>{t("ज़रूरी शब्द", "Words")}</h3>
        <Terms p={p} />
        <div className="box">
          <p>
            <Text value={p.bridge} />
          </p>
          <strong>
            <Text value={p.simpleEnglish} />
          </strong>
        </div>
        <h3>{t("बिना देखे हल करो", "Check your understanding")}</h3>
        {[p.transfer, p.englishCheck].map((q, i) => (
          <div key={i} className="quickTest">
            <b>{i + 1}. </b>
            <Text value={q.question} />
            <div>
              {(i === 0
                ? [q.distractor, q.correct]
                : [q.correct, q.distractor]
              ).map((text, k) => (
                <span key={k}>
                  {k === 0 ? "A" : "B"} · <Text value={text} />
                </span>
              ))}
            </div>
          </div>
        ))}
        <div className="exam">
          <h3>{t("लिखकर देखो", "Write it out")}</h3>
          <strong>
            <Text value={p.write} />
          </strong>
          <div className="writingLines" aria-hidden="true" />
        </div>
        <div className="solutions">
          <b>{t("उत्तर मिलाओ", "Compare answers")}</b>
          <p>
            1. <Text value={p.transfer.correct} /> · 2.{" "}
            <Text value={p.englishCheck.correct} />
          </p>
          <p>
            <Text value={p.modelAnswer} />
          </p>
        </div>
      </div>
    </div>
  );
}
export function Revision({
  sessions,
  t,
  back,
}: {
  sessions: Session[];
  t: Translate;
  back: () => void;
}) {
  return (
    <section className="study">
      <div className="crumb">
        <button className="link" onClick={back}>
          <ArrowLeft />
          {t("सभी हिस्से", "All sections")}
        </button>
        <button className="quiet" onClick={() => window.print()}>
          <Printer />
          Print / PDF
        </button>
      </div>
      {sessions.map((s) => (
        <article key={s.id} className="card lesson revision">
          <h2>{s.pack.title}</h2>
          <Notes s={s} t={t} />
        </article>
      ))}
    </section>
  );
}
type Props = {
  session: Session;
  update: (s: Session) => void;
  save: (s: Session) => boolean;
  saved: boolean;
  back: () => void;
  count: number;
  index: number;
  next: () => void;
  busy: boolean;
};
export function Lesson({
  session: s,
  update,
  save,
  saved,
  back,
  count,
  index,
  next,
  busy,
}: Props) {
  const t: Translate = (hi, en) =>
    s.lang === "hi" ? hi : localize(s.lang, en);
  const p = s.pack;
  const a = s.answers;
  const route = path(a);
  const view = s.view ?? (saved ? 3 : 0),
    tab = s.tab ?? route.tab,
    stage = s.stage ?? route.stage;
  const setView = (view: number) => update({ ...s, view });
  const setTab = (tab: number) => update({ ...s, tab });
  const setStage = (stage: number) => update({ ...s, stage });
  const [compare, setCompare] = useState(false);
  const [basic, setBasic] = useState(route.idea);
  const tabs = [
    t("चित्र और क्रम", "Diagram and steps"),
    t("कहानी या उदाहरण", "Story or example"),
    t("शब्द और अर्थ", "Words and meanings"),
  ];
  const views = [
    t("समझो", "Learn"),
    "English",
    t("अभ्यास", "Practice"),
    t("नोट्स", "Notes"),
  ];
  const navIcons = [BookOpen, Layers, Check, NotebookPen];
  const bridge = [p.bridge, p.simpleEnglish, p.modelAnswer];
  useEffect(() => {
    window.scrollTo({ top: 0 });
    window.speechSynthesis?.cancel();
  }, [view, a.length]);
  function answer(n: number) {
    const answers = [...a, n];
    if (answers.length === 5) {
      const profile = path(answers);

      setBasic(profile.idea);
    }
    update({ ...s, answers, tab: undefined, stage: undefined, view: 0 });
  }
  const feedback = route.idea
    ? t("पहले बुनियाद समझते हैं।", "Let’s start with the basics.")
    : route.words || route.line
      ? t(
          "अब शब्दों को पूरे वाक्य से जोड़ते हैं।",
          "Let's connect the words to a complete sentence.",
        )
      : t(
          "अब इसे नई स्थिति में इस्तेमाल करके देखो।",
          "Try applying the idea in a new situation.",
        );
  return (
    <section className="study">
      <div className="crumb">
        <button className="link" onClick={back}>
          <ArrowLeft />
          {saved
            ? t("मेरे नोट्स", "My notes")
            : count > 1
              ? t("सभी हिस्से", "All sections")
              : t("वापस", "Back")}
        </button>
        {count > 1 && (
          <span>
            {index + 1} / {count}
          </span>
        )}
      </div>
      {a.length < 5 ? (
        <div className="card question">
          <div className="flex gap-3 items-center mb-4">
            <img src="/owl.svg" width="82" alt="" />
            <div className="grow">
              <div className="flex items-center justify-between gap-3">
                <strong>{t("कहाँ से शुरू करें?", "How should we start?")}</strong>
                <b>{a.length + 1} / 5</b>
              </div>
              <progress value={a.length + 1} max={5} />
            </div>
          </div>
          <small>
            {p.title} ·{" "}
            {
              [
                t("बुनियाद", "Basics"),
                t("प्रयोग", "Application"),
                "English words",
                "English sentence",
                t("तुम्हारी पसंद", "Preference"),
              ][a.length]
            }
          </small>
          {a.length === 4 ? (
            <>
              <h2>{t("पहले कैसे समझना चाहोगे?", "How should we start?")}</h2>
              {tabs.map((name, i) => (
                <button className="row" key={i} onClick={() => answer(i)}>
                  <span>
                    {i === 0 ? (
                      <Network />
                    ) : i === 1 ? (
                      <Lightbulb />
                    ) : (
                      <BookOpen />
                    )}
                  </span>
                  {name}
                  <ChevronRight />
                </button>
              ))}
            </>
          ) : (
            <Choices
              s={s}
              key={a.length}
              t={t}
              quiz={p[tests[a.length]]}
              answer={answer}
            />
          )}
          {a.length > 0 && (
            <button
              className="link block mt-4"
              onClick={() => update({ ...s, answers: a.slice(0, -1) })}
            >
              <ArrowLeft />
              {t("पिछला सवाल", "Previous")}
            </button>
          )}
        </div>
      ) : (
        <>
          <h2>{p.title}</h2>
          <div className="studyProgress">
            <span>{t("शुरुआती जाँच पूरी", "Check complete")}</span>
            <progress value={5 + s.practice.length} max={7} />
            <span>
              {t("अभ्यास", "Practice")} {s.practice.length}/2
            </span>
          </div>
          <div className="tabs mainTabs">
            {views.map((name, i) => {
              const Icon = navIcons[i];
              return (
                <button
                  key={name}
                  aria-pressed={view === i}
                  onClick={() => setView(i)}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </div>
          <article className="card lesson">
            {(view === 0 || view === 1) && (
              <LanguageHelp s={s} t={t} key={s.lang} />
            )}
            {view === 0 && (
              <>
                <div className="intro">
                  <img src="/owl.svg" alt="" width="84" />
                  <div>
                    <strong>{feedback}</strong>
                    {s.inherited ? (
                      <small>
                        {t(
                          "पिछले हिस्से की समझ के आधार पर। चाहो तो फिर से जाँचो।",
                          "Based on the earlier check. Restart for a fresh check.",
                        )}
                      </small>
                    ) : (
                      <small>
                        {t("समझ", "Concepts")}{" "}
                        {a.slice(0, 2).filter((n) => n === 1).length}/2 ·
                        English {a.slice(2, 4).filter((n) => n === 1).length}/2
                      </small>
                    )}
                  </div>
                </div>
                <Visual s={s} t={t} interactive />
                <details
                  open={basic}
                  onToggle={(e) => setBasic(e.currentTarget.open)}
                >
                  <summary>{t("बुनियाद से समझो", "Start from basics")}</summary>
                  <p>
                    <Text value={p.foundation} />
                  </p>
                </details>
                {a[0] !== 1 && !s.inherited && (
                  <div className="hintLine">
                    <b>{t("पहला सुराग", "A clue")}</b>{" "}
                    <Text value={p.basics.hint} />
                  </div>
                )}
                <p className="lead">
                  <Text value={p.explain} />
                </p>
                <div className="tabs">
                  {[
                    t("क्रम", "Steps"),
                    t("उदाहरण", "Example"),
                    t("शब्द", "Words"),
                  ].map((label, i) => (
                    <button
                      key={i}
                      aria-pressed={tab === i}
                      onClick={() => setTab(i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {tab === 0 ? (
                  <>
                    <Flow p={p} />
                  </>
                ) : tab === 1 ? (
                  <div className="box">
                    <p>
                      <Text value={p.example} />
                    </p>
                  </div>
                ) : (
                  <Terms p={p} />
                )}
                {(route.words || route.line) && (
                  <div className="box">
                    {route.words && tab !== 2 && <Terms p={p} />}
                    <Text value={p.bridge} />
                  </div>
                )}
                {a[1] !== 1 && tab !== 1 && (
                  <div className="box">
                    <strong>{t("इसे ज़िंदगी से जोड़ो", "Example")}</strong>
                    <p>
                      <Text value={p.example} />
                    </p>
                  </div>
                )}
                {!s.inherited && (
                  <details>
                    <summary>
                      {t("पहले चार सवालों के जवाब", "Review first four questions")}
                    </summary>
                    {tests.slice(0, 4).map((key, i) => (
                      <div className="review" key={key}>
                        <strong>
                          {a[i] === 1 ? "✓ " : "↻ "}
                          <Text value={p[key].question} />
                        </strong>
                        <p>
                          <Text value={p[key].correct} />
                        </p>
                        {a[i] !== 1 && (
                          <small>
                            <Text value={p[key].hint} />
                          </small>
                        )}
                      </div>
                    ))}
                  </details>
                )}
                {p.pitfall && (
                  <div className="pitfall">
                    <b>{t("ध्यान रखो", "Watch out")}</b>{" "}
                    <Text value={p.pitfall} />
                  </div>
                )}
                <AskAgain key={s.lang} s={s} t={t} />
              </>
            )}
            {view === 1 && (
              <>
                <h3>{t("तीन ज़रूरी शब्द", "Three key terms")}</h3>
                <Terms p={p} />
                <div className="tabs">
                  {[
                    s.lang === "en" ? "Key idea" : "Mix",
                    "Simple English",
                    "Exam English",
                  ].map((label, i) => (
                    <button
                      key={i}
                      aria-pressed={stage === i}
                      onClick={() => setStage(i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="box">
                  {stage === 2 && (
                    <strong>
                      <Text value={p.write} />
                    </strong>
                  )}
                  <p className="lead">
                    <Text value={bridge[stage]} />
                    {stage > 0 && <Speak value={bridge[stage]} />}
                  </p>
                  {stage < 2 && (
                    <button
                      className="link"
                      onClick={() => setStage(stage + 1)}
                    >
                      {t("अगला वाक्य", "Next sentence")}
                      <ArrowRight />
                    </button>
                  )}
                </div>
                <details>
                  <summary>
                    {t("मूल टेक्स्ट से मिलाओ", "Compare with your text")}
                  </summary>
                  <p className="whitespace-pre-wrap">{s.part.source}</p>
                </details>
              </>
            )}
            {view === 2 && (
              <>
                {s.practice.length < 2 ? (
                  <>
                    <small>{s.practice.length + 1} / 2</small>
                    <Choices
                      s={s}
                      key={s.practice.length}
                      quiz={s.practice.length ? p.englishCheck : p.transfer}
                      t={t}
                      answer={(n) =>
                        update({ ...s, practice: [...s.practice, n] })
                      }
                    />
                  </>
                ) : (
                  <>
                    <h3>
                      {s.practice.filter((n) => n === 1).length} / 2 ·{" "}
                      {t("अब मिलाकर देखो", "Check your answers")}
                    </h3>
                    {[p.transfer, p.englishCheck].map((q, i) => (
                      <div className="review" key={i}>
                        <strong>
                          {s.practice[i] === 1 ? "✓ " : "↻ "}
                          <Text value={q.question} />
                        </strong>
                        <p>
                          <Text value={q.correct} />
                        </p>
                        <small>
                          <Text value={q.hint} />
                        </small>
                      </div>
                    ))}
                    <button
                      className="link"
                      onClick={() => update({ ...s, practice: [] })}
                    >
                      <RotateCcw />
                      {t("फिर कोशिश करो", "Try again.")}
                    </button>
                    <h3 className="mt-6">
                      <Text value={p.write} />
                    </h3>
                    <textarea
                      rows={3}
                      aria-label="Your English answer"
                      placeholder="Write one sentence in English…"
                      value={s.draft}
                      maxLength={900}
                      onChange={(e) => update({ ...s, draft: e.target.value })}
                    />
                    <button
                      className="quiet"
                      onClick={() => setCompare(!compare)}
                    >
                      {t("उत्तर मिलाओ", "Compare answers")}
                    </button>
                    {compare && (
                      <div className="box">
                        <Text value={p.modelAnswer} />
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {view === 3 && <Notes s={s} t={t} save={save} />}
            <div className="foot">
              <button
                className="link"
                onClick={() => {
                  setCompare(false);
                  update({
                    ...s,
                    view: 0,
                    tab: undefined,
                    stage: undefined,
                    answers: [],
                    practice: [],
                    inherited: undefined,
                  });
                }}
              >
                <RotateCcw />
                {t("फिर से जाँचो", "Restart check")}
              </button>
              {view < 3 ? (
                <button className="primary" onClick={() => setView(view + 1)}>
                  {views[view + 1]}
                  <ArrowRight />
                </button>
              ) : count > index + 1 ? (
                <button disabled={busy} className="primary" onClick={next}>
                  {t("अगला हिस्सा", "Next section")}
                  <ArrowRight />
                </button>
              ) : (
                <button className="primary" onClick={back}>
                  {t("वापस", "Back")}
                  <ArrowRight />
                </button>
              )}
            </div>
          </article>
        </>
      )}
    </section>
  );
}
