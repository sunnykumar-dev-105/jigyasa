import {
  isPack,
  lessonSource,
  languages,
  type Pack,
  type Lang,
  type Part,
} from "./engine.ts";
import { lessons } from "./lessons.ts";
import { sample } from "./samples.ts";
import { higher } from "./higher.ts";
export type Session = {
  view?: number;
  tab?: number;
  stage?: number;
  inherited?: number[];
  part: Part;
  lang: Lang;
  grade: number;
  pack: Pack;
  answers: number[];
  practice: number[];
  draft: string;
  picture?: string;
  id: string;
};
export const pictures = ["water", "plant", "sky", "time"];
export function guided(lang: Lang, i: number) {
  const part =
    i < 2
      ? { page: 1, source: lessons[i].source, topic: false }
      : higher[i - 2];
  const pack = i < 2 ? sample(lang, i) : higher[i - 2].pack;
  return { part, pack, picture: pictures[i] };
}
export function begin(
  part: Part,
  pack: Pack,
  lang: Lang,
  grade: number,
  picture?: string,
): Session {
  return {
    part,
    lang,
    grade,
    pack,
    answers: [],
    practice: [],
    draft: "",
    id: crypto.randomUUID(),
    picture,
  };
}
export const storageKey = "jigyasa.notes.v1";
export function loadNotes(): Session[] {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(items))
      return items.filter(
        (n) =>
          n &&
          isPack(n.pack) &&
          typeof n.part?.source === "string" &&
          Object.hasOwn(languages, n.lang) &&
          Array.isArray(n.answers) &&
          Array.isArray(n.practice) &&
          typeof n.draft === "string" &&
          (!n.picture || pictures.includes(n.picture)),
      );
  } catch {}
  return [];
}
export async function ask(
  source: string,
  lang: Lang,
  grade: number,
  signal: AbortSignal,
  question?: string,
  mode?: "word" | "question",
  lesson?: Pack,
) {
  const response = await fetch(
    lesson ? "/api/translate" : question ? "/api/ask" : "/api/lesson",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: lessonSource(source),
        lang,
        grade,
        question,
        mode,
        lesson,
      }),
      signal,
    },
  );
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw Error(data?.error || "service");
  return data;
}
export type Translate = (hi: string, en: string) => string;
export function message(t: Translate, err: unknown) {
  switch (err instanceof Error ? err.message : "") {
    case "limit":
      return t(
        "अभी अनुरोध की सीमा पूरी हो गई है। थोड़ी देर बाद कोशिश करो या नीचे दिया पाठ खोलो।",
        "Request limit reached. Try later or open a guided lesson.",
      );
    case "context":
      return t(
        "इस हिस्से में थोड़ा और संदर्भ जोड़ो या पाठ से जुड़ा सवाल पूछो।",
        "Add some context or ask a question about the lesson.",
      );
    case "incomplete":
      return t(
        "पूरा जवाब नहीं मिला। फिर कोशिश करो।",
        "The answer was incomplete. Please retry.",
      );
    default:
      return t(
        "अभी शिक्षक से जुड़ नहीं पाए। इंटरनेट जाँचकर फिर कोशिश करो।",
        "Could not reach the tutor. Check your connection and try again.",
      );
  }
}
