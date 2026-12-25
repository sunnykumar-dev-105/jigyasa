import type { Pack } from "./engine.ts";

// Only bind the graph to an exercise when the units, initial condition
// and single positive interval are explicit. Never infer values from a quiz.
export function motion(source: string) {
  const s = source.toLowerCase().replace(/\s+/g, " ");
  if (
    !/(uniform acceleration|constant acceleration|uniformly accelerated|accelerates uniformly|एकसमान त्वरण|नियत त्वरण)/.test(
      s,
    ) ||
    !/(from rest|initial (?:velocity|speed) (?:is |of )?(?:0|zero)\b|स्थिर अवस्था से|विराम से)/.test(
      s,
    ) ||
    /brak|decelerat|slows|non.uniform|variable|retard/.test(s)
  )
    return;
  const accelerations = [
    ...s.matchAll(
      /(?<![\d.\-−])(\d+(?:\.\d+)?)\s*(?:m\s*\/\s*s\s*(?:²|\^?2)|m\s*s[−-]2|met(?:re|er)s? per second squared)/g,
    ),
  ];
  const times = [
    ...s.matchAll(
      /(?<![\d.\-−])(\d+(?:\.\d+)?)\s*(?:seconds?|secs?|s\b|सेकंड|सेकण्ड)/gu,
    ),
  ];
  if (accelerations.length !== 1 || times.length !== 1) return;
  const a = Number(accelerations[0][1]),
    seconds = Number(times[0][1]);
  if (a >= 0.01 && a <= 1000 && seconds >= 0.01 && seconds <= 1000)
    return { a, seconds };
}
export const fmt = (value: number) => String(Number(value.toPrecision(6)));
export function values(a: number, t: number) {
  return { velocity: fmt(a * t), distance: fmt(0.5 * a * t * t) };
}
export function figureFor(source: string, p: Pack, picture?: string) {
  const text = [source, p.title, p.simpleEnglish].join(" ").toLowerCase();
  if (
    /electromagnetic induction|lenz[’']?s law|faraday[’']?s law of induction|विद्युत[ -]?चु[ंम्]+बकीय प्रेरण/i.test(
      text,
    )
  )
    return { kind: "induction" as const };
  if (
    /electric charges?|electric fields?|electrostatics?|gauss[’']?s law|विद्युत (क्षेत्र|आवेश)/i.test(
      text,
    )
  )
    return { kind: "charges" as const };
  const numbers = motion(source);
  if (numbers) return { kind: "motion" as const, ...numbers };
  if (
    /parallel (?:circuit|branch|connection)|in parallel|समानांतर|समान्तर/.test(
      text,
    ) &&
    /current|appliance|circuit|voltage|resistor|धारा|विद्युत/.test(text)
  )
    return { kind: "parallel" as const };
  if (picture) return { kind: "art" as const, picture };
  if (/photosynth|प्रकाश संश्लेषण/.test(text))
    return { kind: "art" as const, picture: "plant" };
  if (/evaporation|वाष्पीकरण/.test(text))
    return { kind: "art" as const, picture: "water" };
  if (/lightning/.test(text) && /thunder/.test(text))
    return { kind: "art" as const, picture: "sky" };
  if (/opportunity cost/.test(text))
    return { kind: "art" as const, picture: "time" };
  return { kind: "map" as const };
}

// Provide precise captions and terminology for the interactive physics figures.
// Keep the student's original pack untouched, including older saved lessons.
export function revisionPack(source: string, p: Pack, lang: string): Pack {
  if (lang !== "hi") return p;
  const fig = figureFor(source, p);
  if (fig.kind !== "motion" && fig.kind !== "parallel") return p;
  const glossary = new Map([
    ["acceleration", "त्वरण · समय के साथ वेग बदलने की दर"],
    ["velocity", "वेग · समय के साथ विस्थापन बदलने की दर"],
    [
      "potential difference",
      "विभवांतर · दो बिंदुओं के बीच प्रति इकाई आवेश किया गया कार्य",
    ],
    ["parallel", "समानांतर · दो समान बिंदुओं के बीच अलग-अलग शाखाएँ"],
    ["current", "विद्युत धारा · प्रति सेकंड गुजरने वाला आवेश"],
  ]);
  const words = p.words.map((w) => ({
    ...w,
    meaning: glossary.get(w.english.trim().toLowerCase()) ?? w.meaning,
  }));
  if (p.takeaways) return { ...p, words };
  if (fig.kind === "motion") {
    const result = values(fig.a, fig.seconds);
    return {
      ...p,
      words,
      takeaways: [
        "शुरू में वस्तु विराम में है, इसलिए शुरुआती वेग शून्य है।",
        "एकसमान त्वरण से हर सेकंड वेग " +
          fig.a +
          " m/s बढ़ता है। इसलिए ग्राफ एक सीधी चढ़ती रेखा है।",
        fig.seconds +
          " सेकंड में वेग " +
          result.velocity +
          " m/s तक पहुँचता है। इस दौरान वस्तु " +
          result.distance +
          " मीटर चलती है।",
      ],
      bridge:
        "इस ग्राफ में ढलान को slope कहते हैं। यह बताती है कि हर सेकंड वेग कितना बदलता है।",
    };
  }
  return {
    ...p,
    words,
    takeaways: [
      "समानांतर शाखाओं के दोनों सिरे एक ही जोड़ी बिंदुओं से जुड़े हैं। इसलिए हर शाखा का विभवांतर समान है।",
      "जोड़ पर धारा बँटती है। हर शाखा में कितनी धारा बहेगी, यह उस शाखा के उपकरण पर निर्भर है।",
      "एक शाखा का स्विच खोलने पर उसमें धारा रुकती है। दूसरी शाखा का रास्ता पूरा रहता है।",
    ],
    bridge:
      "एक शाखा को branch कहते हैं। बल्ब का स्विच खोलने पर पंखे की branch में धारा बहती रहती है।",
  };
}
