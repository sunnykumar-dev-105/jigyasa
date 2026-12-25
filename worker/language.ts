import type { Lang, Pack } from "../src/engine.ts";

const writingSystems = {
  hi: ["Hindi", "Devanagari", /\p{Script=Devanagari}/u, "इसे एक उदाहरण से समझो।"],
  mr: [
    "Marathi",
    "Devanagari",
    /\p{Script=Devanagari}/u,
    "हे एका उदाहरणातून समजून घेऊया.",
  ],
  bn: ["Bengali", "Bengali", /\p{Script=Bengali}/u, "একটি উদাহরণ দিয়ে বোঝো।"],
  ta: [
    "Tamil",
    "Tamil",
    /\p{Script=Tamil}/u,
    "ஒரு எடுத்துக்காட்டுடன் புரிந்துகொள்வோம்.",
  ],
  te: ["Telugu", "Telugu", /\p{Script=Telugu}/u, "ఒక ఉదాహరణతో అర్థం చేసుకుందాం."],
} as const;

export function instructions(lang: Lang, doubt: boolean) {
  if (lang === "hinglish")
    return "Use natural conversational Hinglish in Roman letters only. Mix Hindi grammar with English textbook terms. For example: Jab magnet coil ke paas aata hai, tab magnetic flux badalta hai. Avoid pure English in teaching, hints and explanations. Keep simpleEnglish, write, modelAnswer, englishCheck and English vocabulary in English.";
  if (lang === "en")
    return "Use English in every field. The bridge should explain the key idea in everyday English only.";
  const [name, script, , example] = writingSystems[lang];
  return [
    "Write for a child who reads " +
      name +
      " in the " +
      script +
      " script. Use that script even if the input is in English. Never transliterate the local language into Roman letters. Example of the script: " +
      example,
    doubt
      ? "Answer the question in this script. Keep only essential terms in English."
      : "Use this script for title, explanation, examples, definitions, step details, basics, application and transfer questions, and their hints. For term and sentence questions, put the target English phrase inside a question in this script. Mix an English term into a native-script sentence for bridge. Use English for words[].english, simpleEnglish, write, modelAnswer and englishCheck.",
  ].join("\n");
}
export function matchesLanguage(lang: Lang, text: string) {
  if (lang === "hinglish")
    return (
      /[a-z]/i.test(text) &&
      !/\p{Script=Devanagari}/u.test(text) &&
      /\b(hai|hain|tha|ke|ki|ko|mein|jab|se|agar|kya|kaise|kyun|kyon|toh|hoga|hoti|hota|matlab|ek|par|nahi|bhi|aur|yeh|ye|ka|aap|tum|samjho)\b/i.test(
        text,
      )
    );
  if (lang === "en") return /[A-Za-z]/.test(text);
  return writingSystems[lang][2].test(text);
}
export function lessonLanguage(lang: Lang, pack: Pack) {
  if (lang === "hinglish")
    return (
      matchesLanguage(lang, pack.explain) &&
      matchesLanguage(lang, pack.foundation + " " + pack.example) &&
      !/\p{Script=Devanagari}/u.test(
        pack.basics.question + pack.application.question,
      )
    );
  return [
    pack.foundation,
    pack.explain,
    pack.example,
    pack.basics.question,
    pack.application.question,
  ].every((s) => matchesLanguage(lang, s));
}
