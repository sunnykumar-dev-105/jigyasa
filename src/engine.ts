export const languages = {
  hi: "हिन्दी",
  hinglish: "Hinglish",
  bn: "বাংলা",
  mr: "मराठी",
  ta: "தமிழ்",
  te: "తెలుగు",
  en: "English",
};
export type Lang = keyof typeof languages;
export type Quiz = {
  question: string;
  correct: string;
  distractor: string;
  hint: string;
};
export type Part = {
  heading?: string;
  page: number;
  source: string;
  topic: boolean;
};
export const tests = [
  "basics",
  "application",
  "term",
  "sentence",
  "transfer",
  "englishCheck",
] as const;
export type Pack = Record<(typeof tests)[number], Quiz> & {
  takeaways?: string[];
  pitfall?: string;
  title: string;
  foundation: string;
  explain: string;
  example: string;
  steps: { label: string; detail: string }[];
  words: { english: string; meaning: string }[];
  bridge: string;
  simpleEnglish: string;
  write: string;
  modelAnswer: string;
};
export function valid(q: unknown): q is Quiz {
  const x = q as Quiz;
  return (
    !!x &&
    ["question", "correct", "distractor", "hint"].every((k) =>
      good(x[k as keyof Quiz]),
    ) &&
    x.correct.trim().toLowerCase() !== x.distractor.trim().toLowerCase()
  );
}
const good = (x: any) =>
  typeof x === "string" &&
  x.trim().length > 0 &&
  x.length < 3500 &&
  !x.includes("NEED_CONTEXT");
export function isPack(x: any): x is Pack {
  return (
    !!x &&
    [
      "title",
      "foundation",
      "explain",
      "example",
      "bridge",
      "simpleEnglish",
      "write",
      "modelAnswer",
    ].every((k) => good(x[k])) &&
    (x.takeaways === undefined ||
      (Array.isArray(x.takeaways) &&
        x.takeaways.length === 3 &&
        x.takeaways.every(good))) &&
    (x.pitfall === undefined || good(x.pitfall)) &&
    tests.every((k) => valid(x[k])) &&
    Array.isArray(x.steps) &&
    x.steps.length === 3 &&
    x.steps.every((v: any) => good(v?.label) && good(v?.detail)) &&
    Array.isArray(x.words) &&
    x.words.length === 3 &&
    x.words.every((v: any) => good(v?.english) && good(v?.meaning))
  );
}
export function path(a: number[]) {
  const missed = (v: number) => v === 0 || v === 2;
  const idea = missed(a[0]) || missed(a[1]);
  const words = missed(a[2]),
    line = missed(a[3]);
  return {
    idea,
    words,
    line,
    stage: idea ? 0 : words || line || a.slice(0, 4).includes(3) ? 1 : 2,
    tab: a[4] ?? 0,
  };
}
// A named outline may fit in a single prompt but still describe several lessons.
function outline(text: string) {
  const marks: { start: number; heading: string }[] = [];
  const lines =
    /(?:^|\n|(?=[•▪]))[ \t]*(?:(?:[-*•▪]|\d+[.)])\s+)?(?:\*\*)?([\p{L}\p{M}\d][^:\n.!?।*]{1,78}?)(?:\*\*)?:(?:\*\*)?(?=\s|$)/gu;
  for (const m of text.matchAll(lines)) {
    const heading = m[1].trim();
    if (
      /^(?:given|solution|answer|example|note|step \d+|formula|find|hint|proof|therefore|हल|उत्तर|उदाहरण|सूत्र|नोट)$/i.test(
        heading,
      )
    )
      continue;
    marks.push({ start: m.index!, heading });
  }
  if (marks.length < 2) {
    marks.length = 0;
    for (const m of text.matchAll(
      /^(?:#{1,4}\s+(.{2,80})|(?:[-*•]\s+)?\*\*([^*\n]{2,80})\*\*)\s*$/gm,
    ))
      marks.push({ start: m.index!, heading: (m[1] || m[2]).trim() });
  }
  if (marks.length < 2) return [{ source: text, heading: undefined }];
  return marks.map(({ start, heading }, i) => ({
    source: text.slice(i ? start : 0, marks[i + 1]?.start).trim(),
    heading,
  }));
}

export function lessonSource(source: string) {
  // Strip only numbered Markdown citations. Keep formulas and the original draft.
  return (
    source
      .replace(
        /\[?\[\d+\]\(https?:\/\/[^)\s]+\)(?:,\s*\[\d+\]\(https?:\/\/[^)\s]+\))*\]?/g,
        "",
      )
      .trim() || source
  );
}
export function chunkPages(pages: string[], topic = false): Part[] {
  const all: Part[] = [];
  for (let i = 0; i < pages.length; i++) {
    for (const section of outline(pages[i].trim())) {
      let s = section.source;
      const limit = /[\u0900-\u0dff]/.test(s) ? 2100 : 3400;
      while (s) {
        let n = s.length;
        if (n > limit) {
          const head = s.slice(0, limit);
          let end = 0;
          for (const m of head.matchAll(/(?:[.?!।]\s+|\n+)/gu))
            end = m.index! + m[0].length;
          n = end >= limit * 0.45 ? end : Math.max(head.lastIndexOf(" "), 0);
          if (n < limit * 0.45) n = limit;
          if (/[\uD800-\uDBFF]/.test(s[n - 1])) n--;
        }
        all.push({
          page: i + 1,
          source: s.slice(0, n).trim(),
          topic,
          ...(section.heading ? { heading: section.heading } : {}),
        });
        s = s.slice(n).trim();
      }
    }
  }
  return all;
}
export function preview(s: string) {
  const words = s.match(/[\p{Letter}][\p{Letter}\p{Mark}\d-]*/gu) || [];
  const common = new Set(
    "from this that these those with into their there were which then have they when them about what where because your been will also more through other only some such".split(
      " ",
    ),
  );
  const count = new Map<string, number>();
  for (const w of words) {
    const key = w.toLowerCase();
    if (w.length >= 4 && !common.has(key))
      count.set(key, 1 + (count.get(key) ?? 0));
  }
  const keys = Array.from(count.keys())
    .sort((a, b) => count.get(b)! - count.get(a)!)
    .slice(0, 3);
  return s.length < 80 ? s : keys.join(" · ") || s.slice(0, 58);
}
