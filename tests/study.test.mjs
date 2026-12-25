import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkPages, isPack, languages, path, tests } from "../src/engine.ts";
import { sample } from "../src/samples.ts";
import { higher } from "../src/higher.ts";
import worker from "../worker/index.ts";

const lesson = sample("hi");
const base = { source: "Evaporation", lang: "hi", grade: 0 };
function post(body = base, options = {}) {
  return new Request(
    "https://learn.test/api/" + (options.endpoint || "lesson"),
    {
      method: "POST",
      headers: {
        Origin: options.origin || "https://learn.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
}
function env(value = lesson, success = true) {
  return {
    LESSON_LIMIT: { limit: async () => ({ success }) },
    AI: {
      run: async () => ({
        choices: [{ message: { content: JSON.stringify(value) } }],
      }),
    },
  };
}
test("all guided lessons have a usable question and answer set", () => {
  for (const p of [
    ...Object.keys(languages).map((l) => sample(l)),
    sample("hi", 1),
    ...higher.map((l) => l.pack),
  ]) {
    assert.ok(isPack(p), p.title);
    for (const k of tests) assert.notEqual(p[k].correct, p[k].distractor);
  }
});
test("separate concept, English and presentation choices", () => {
  assert.deepEqual(path([2, 1, 0, 1, 2]), {
    idea: true,
    words: true,
    line: false,
    stage: 0,
    tab: 2,
  });
  assert.equal(path([1, 1, 1, 0, 1]).stage, 1);
  assert.equal(path([1, 1, 1, 1, 0]).stage, 2);
});
test("chapter boundaries retain page numbers and all non-space content", () => {
  const pages = Array.from({ length: 10 }, (_, i) =>
    i === 3
      ? ""
      : i % 2
        ? "भारत के लोग। ".repeat(900)
        : "Earth's moon. 🌔 ".repeat(1000),
  );
  const parts = chunkPages(pages);
  for (const [index, page] of pages.entries()) {
    const matches = parts.filter((p) => p.page === index + 1);
    assert.equal(
      matches
        .map((p) => p.source)
        .join("")
        .replaceAll(/\s/g, ""),
      page.replaceAll(/\s/g, ""),
    );
    for (const p of matches)
      assert.ok(
        p.source.length <= (index % 2 ? 2100 : 3400) && p.source.isWellFormed(),
      );
  }
});
test("single terms and mathematical inputs stay intact", () => {
  for (const word of ["π", "x² - 3 = 0", "प्रकाश"])
    assert.equal(chunkPages([word])[0].source, word);
});
test("worker accepts full lessons and disables caching", async () => {
  const res = await worker.fetch(post(), env());
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), lesson);
});
test("worker declines incomplete and ambiguous quizzes", async () => {
  for (const p of [
    {},
    { ...lesson, words: [] },
    { ...lesson, term: { ...lesson.term, correct: lesson.term.distractor } },
  ]) {
    assert.equal((await worker.fetch(post(), env(p))).status, 502);
  }
  assert.equal(
    (await worker.fetch(post(), env({ needContext: true }))).status,
    422,
  );
});
test("rejects other origins, bad schema and oversized inputs before inference", async () => {
  const noAI = {};
  assert.equal(
    (await worker.fetch(post(base, { origin: "https://elsewhere.test" }), noAI))
      .status,
    403,
  );
  for (const data of [
    { lang: "constructor" },
    { source: " " },
    { source: "a".repeat(3401) },
    { grade: 5 },
    { grade: 13 },
    { grade: 6.2 },
    { filler: "a".repeat(19000) },
  ])
    assert.equal(
      (await worker.fetch(post({ ...base, ...data }), noAI)).status,
      400,
    );
});
test("reports missing service or exhausted budget without inventing a lesson", async () => {
  assert.equal((await worker.fetch(post(), {})).status, 503);
  assert.equal((await worker.fetch(post(), env(lesson, false))).status, 429);
  const provider = env();
  provider.AI.run = async () => {
    throw Error("quota exceeded");
  };
  assert.equal((await worker.fetch(post(), provider)).status, 429);
});
test("follow-up mode has separate validation", async () => {
  const opts = { endpoint: "ask" };
  assert.equal((await worker.fetch(post(base, opts), env())).status, 400);
  const req = post(
    { ...base, lang: "en", question: "Can it happen in shade?" },
    opts,
  );
  assert.deepEqual(
    await (await worker.fetch(req, env({ answer: "Yes." }))).json(),
    { answer: "Yes." },
  );
});
test("regenerate a transliterated Hindi lesson only once", async () => {
  const provider = env();
  const wrong = { ...lesson, explain: "Paani bhaap banta hai" };
  let requests = 0;
  provider.AI.run = async (_, input) => {
    assert.match(input.messages[0].content, /Devanagari/);
    return { response: ++requests === 1 ? wrong : lesson };
  };
  const res = await worker.fetch(post(), provider);
  assert.equal(requests, 2);
  assert.deepEqual(await res.json(), lesson);
});
test("bad output cannot cause unbounded retries", async () => {
  const provider = env();
  let calls = 0;
  provider.AI.run = async () => {
    calls++;
    return { response: "{" };
  };
  assert.equal((await worker.fetch(post(), provider)).status, 502);
  assert.equal(calls, 2);
});
test("short answers stay in the requested script", async () => {
  for (const [lang, answer] of Object.entries({
    hi: "हाँ।",
    mr: "होय.",
    te: "అవును.",
    ta: "ஆம்.",
    bn: "হ্যাঁ।",
  })) {
    const req = post(
      { ...base, lang, question: "Does it dry?" },
      { endpoint: "ask" },
    );
    assert.deepEqual(await (await worker.fetch(req, env({ answer }))).json(), {
      answer,
    });
  }
});
test("English key idea does not depend on a generated mixed-language sentence", async () => {
  const material = { ...sample("en"), bridge: "do bhasha" };
  const actual = await (
    await worker.fetch(post({ ...base, lang: "en" }), env(material))
  ).json();
  assert.equal(actual.bridge, material.foundation);
});

import { tilt, clean } from "../src/pixels.ts";
import { motion, values, figureFor, revisionPack } from "../src/figures.ts";

test("tilt follows lines of text on a rotated page", () => {
  const w = 400,
    h = 240,
    buf = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let row = 40; row < 200; row += 25)
    for (let x = 15; x < w - 15; x++) {
      if (x % 9 < 3) continue;
      for (let y = 0; y < 6; y++)
        buf[((Math.round((x - 200) * 0.12) + row + y) * w + x) * 4 + 1] = 45;
    }
  assert.ok(Math.abs(tilt(buf, w, h) - 6.84) < 0.6);
});
test("normalize paper and dark ink across uneven lighting", () => {
  const w = 320,
    h = 120,
    buf = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      v = x % 40 === 0 ? 20 : 100 + x / 3;
    for (let j = 0; j < 3; j++) buf[4 * i + j] = v;
  }
  clean(buf, w, h, false);
  for (const x of [40, 240]) {
    assert.equal(buf[x * 4], 0);
    assert.equal(buf[(x + 6) * 4], 255);
  }
});
test("a graph uses only explicit constant acceleration data with consistent units", () => {
  const a = motion(
    "A car starts from rest with uniform acceleration of 2 m/s² for 5 seconds.",
  );
  assert.deepEqual(a, { a: 2, seconds: 5 });
  assert.deepEqual(values(a.a, a.seconds), { velocity: "10", distance: "25" });
  assert.deepEqual(values(3, 4), { velocity: "12", distance: "24" });
  assert.equal(
    motion("From rest with uniform acceleration 2 m/s² for 3 minutes."),
    undefined,
  );
  assert.equal(
    motion("From rest with uniform acceleration 2 m/s² for 5 s and 10 s."),
    undefined,
  );
  assert.equal(
    motion("Non-uniform acceleration from rest of 3 m/s² for 2 seconds"),
    undefined,
  );
});
test("distinguish electrical branches from parallel geometry", () => {
  const p = { ...lesson, title: "Test", simpleEnglish: "topic" };
  assert.equal(
    figureFor("How is current divided in parallel branches?", p).kind,
    "parallel",
  );
  assert.equal(figureFor("Parallel lines do not meet", p).kind, "map");
});
test("saved Hindi lessons gain calculated revision points without mutating other languages", () => {
  const source = "From rest with uniform acceleration 4 m/s² for 3 s.";
  const saved = { ...lesson, takeaways: undefined };
  assert.match(
    revisionPack(source, saved, "hi").takeaways[2],
    /12 m\/s.*18 मीटर/,
  );
  assert.equal(saved.takeaways, undefined);
  assert.equal(revisionPack(source, saved, "ta"), saved);
  const fresh = { ...saved, takeaways: ["a", "b", "c"] };
  assert.deepEqual(
    revisionPack(source, fresh, "hi").takeaways,
    fresh.takeaways,
  );
});

import { lessonSource } from "../src/engine.ts";
import { matchesLanguage } from "../worker/language.ts";

test("separate named topics even on a short pasted page, preserving order and the source", () => {
  for (const prefix of ["- **", "• ", ""]) {
    const text = ["Electric Charges and Fields", "Electromagnetic Induction"]
      .map(
        (title, i) =>
          prefix +
          title +
          ":" +
          (prefix.endsWith("**") ? "**" : "") +
          " " +
          (i
            ? "Changing magnetic flux induces an emf."
            : "Like charges repel."),
      )
      .join("\n");
    const parts = chunkPages([text]);
    assert.deepEqual(
      parts.map((p) => p.heading),
      ["Electric Charges and Fields", "Electromagnetic Induction"],
    );
    assert.equal(parts.map((p) => p.source).join("\n"), text);
    assert.equal(figureFor(parts[0].source, lesson).kind, "charges");
    assert.equal(figureFor(parts[1].source, lesson).kind, "induction");
  }
  assert.equal(
    chunkPages(["Given: 4 m/s\nFind: distance\nSolution: s = vt"]).length,
    1,
  );
  assert.equal(
    lessonSource(
      "E = F/q [[1](https://example.org/a), [2](https://example.org/b)]",
    ),
    "E = F/q",
  );
});
test("Hinglish uses natural Roman Hindi while English alone fails the Hinglish check", async () => {
  assert.equal(
    matchesLanguage("hinglish", "Changing flux induces an EMF."),
    false,
  );
  assert.equal(
    matchesLanguage("hinglish", "Flux badalne par EMF banti hai."),
    true,
  );
  const res = await worker.fetch(
    post({ ...base, lang: "hinglish" }),
    env(sample("hinglish")),
  );
  assert.equal(res.status, 200);
});
test("translation retains English targets, quiz structure and excludes answers supplied outside the pack", async () => {
  const source = sample("en");
  const translated = {
    ...lesson,
    write: "unrelated",
    simpleEnglish: "unrelated",
  };
  const mock = env(translated);
  const run = mock.AI.run;
  mock.AI.run = async (m, input) => {
    assert.doesNotMatch(input.messages[1].content, /student-draft/);
    return run(m, input);
  };
  const output = await worker.fetch(
    post(
      { ...base, lesson: source, draft: "student-draft" },
      { endpoint: "translate" },
    ),
    mock,
  );
  assert.equal(output.status, 200);
  const pack = await output.json();
  assert.equal(pack.write, source.write);
  assert.equal(pack.simpleEnglish, source.simpleEnglish);
  assert.deepEqual(pack.englishCheck, source.englishCheck);
  assert.equal(pack.explain, lesson.explain);
  assert.equal(
    (
      await worker.fetch(
        post({ ...base, lesson: {} }, { endpoint: "translate" }),
        mock,
      )
    ).status,
    400,
  );
});
test("word help and question restatement use distinct instructions", async () => {
  for (const mode of ["word", "question", "other"]) {
    const mock = env({ answer: "इस शब्द का अर्थ समझो।" });
    const run = mock.AI.run;
    mock.AI.run = async (m, input) => {
      assert.match(
        input.messages[0].content,
        mode === "word" ? /word or phrase/ : /without giving away/,
      );
      return run(m, input);
    };
    const res = await worker.fetch(
      post(
        { ...base, mode, question: "What is evaporation?" },
        { endpoint: "ask" },
      ),
      mock,
    );
    assert.equal(res.status, mode === "other" ? 400 : 200);
  }
});
