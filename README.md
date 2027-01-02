<div align="center">

<img src="public/logo.svg" width="105" alt="Jigyasa logo">

# Jigyasa · जिज्ञासा

**Understand in your language. Build confidence in English.**

[Open the live learning app](https://jigyasa.skapps105.workers.dev/) · [Explore the project portfolio](https://github.com/sunnykumar-dev-105/sunnykumar-dev-105/blob/main/PROJECTS.md)

</div>

[**Try the lesson routing example**](https://sunnykumar-dev-105.github.io/#jigyasa) · [Run the independent check of 243 combinations](docs/route-audit.mjs)

## Creator and development

Jigyasa is an independent project conceived, researched, designed and built end to end by **Sunny Kumar**. He developed the learning workflow, diagnostic routing, user interface, OCR/PDF intake and multilingual learning experience.

## Why Jigyasa?

Students moving between school systems or languages can face a double challenge: understanding a concept while learning the language in which it is taught. Jigyasa explores a workflow that separates conceptual understanding, English vocabulary and exam-style practice.

## One lesson, two different difficulties

[![Hindi study entry with camera, text and PDF input](docs/tour/hindi.webp)](https://jigyasa.skapps105.workers.dev/)

Try **“Why does a second lamp stay on when one parallel branch opens?”** A learner might predict the right result and still struggle with the term *potential difference*. Repeating the physics explanation alone would miss that distinction.

| Check the idea and the wording | Let the learner choose a format |
|---|---|
| ![Diagnostic question with Hinglish support](docs/tour/check.webp) | ![Fifth response selects steps, an example or words](docs/tour/format.webp) |
| **Work through a concrete example** | **Explain the idea in English** |
| ![A twelve-volt example and a follow-up question](docs/tour/example.webp) | ![Technical vocabulary and a simple English answer](docs/tour/english.webp) |

The example uses a 12 V supply with 6 Ω and 3 Ω branches. The voltage is the same, while the currents are 2 A and 4 A. A useful transfer question changes one resistance and asks which current changes. Learners can save notes, revisit the question and test themselves without looking at the worked answer.

<details><summary><strong>How the starting route works · inspect all 81 patterns</strong></summary>

The [routing function](src/engine.ts) checks concept, application, vocabulary and sentence comprehension. Each ordinary answer can be correct, incorrect or uncertain. The fifth choice sets the presentation format independently.

| First four responses | Initial support | Patterns |
|---|---|---:|
| At least one subject check missed or uncertain | Foundations and mixed language | 72 |
| Both subject checks correct, English support needed | Simple English | 8 |
| All correct | Model answer | 1 |

These are combinations of inputs, not learner frequencies. The [working-paper audit revision](https://github.com/sunnykumar-dev-105/jigyasa/tree/f593c18853b95d0edac7fffd969425c67df027fd) passed its 22 automated tests. Mocked inference checks cannot establish teaching quality. A proposed study would compare unaided conceptual transfer and English expression separately after equal study time.

[Run the enumeration](docs/route-audit.mjs) with `node --experimental-strip-types docs/route-audit.mjs` from the repository root using Node 24.

</details>

## The product

A multilingual study companion for classes 6–12. A learner can bring a school question, a paragraph or a chapter, understand the idea in a familiar language, then practise using the English words from the lesson.

[Open Jigyasa](https://jigyasa.skapps105.workers.dev/) · [Source code](https://github.com/sunnykumar-dev-105/jigyasa)

**Start learning** — Choose a language, try the guided evaporation lesson and answer the short check. For a custom lesson, paste a paragraph, tap **Teach me**, then explore **Learn**, **English**, **Practice** and **Notes**. Try “How does a moving magnet induce a current in a coil? Explain electromagnetic induction.” Move the magnet towards the coil, stop it and reverse direction.

| Learning input | Learning journey | Revision |
| :--- | :--- | :--- |
| Text, PDF, photo or topic | Diagnostic questions, explanation, diagrams, examples and follow-ups | Vocabulary, practice, notes and optional print/PDF |

The hosted demo is available without installing a developer environment. AI generation needs internet access and available service quota; educational effectiveness has not been established through a controlled study.

## How to study

1. Open the hosted app on a phone or computer. Choose Hindi, Hinglish (Roman Hindi with English terms), Bengali, Marathi, Tamil, Telugu or English. Class is optional. The app uses the material to estimate the level when class is left blank.
2. Type a topic, paste text or a screenshot, take a photo, or choose images or a PDF. Set **Photo language** to the printed language on the page. You can read an English page while learning in Hindi. Check the extracted text, correct errors and remove any names or private information. Starting a new upload replaces the current draft.
3. Tap **मुझे समझाओ / Teach me**. For a long chapter or multiple named topics, pick a section. Put each topic on a separate line with a heading followed by a colon. Switch between the numbered topics to cover the full input. Page numbers help you find your place.
4. Answer four short questions about the concept, a real situation, an English term and a sentence. Choose **Not sure yet** when needed. Pick a diagram, example or glossary as your starting point. Use **Simplify question** or **Word meaning** with a separate help language.
5. Open **Learn** to see an explanation, review missed questions and ask a follow-up. Use the top language selector to translate the current lesson without retaking the check. Back keeps your place in this tab. Choose **Continue where you left off** to resume before reloading or changing the material. Later sections can reuse the first check. Switch this off on the section list or restart the check in a lesson.
6. In **English**, move from mixed phrasing to simple English to an exam answer. Tap the speaker for pronunciation on supported devices. **Practice** includes two new questions and space to write and compare your own answer.
7. In **Notes**, save a lesson in this browser, copy the notes or use **Print / PDF**. On the section list, open the combined notes for all studied sections to print them together. Use **My notes** to reopen or delete saved lessons.

## Camera and revision tips

- Take a straight, focused photo in even light. The first scan downloads the selected language data. The app adjusts lighting and small tilts, then reuses the OCR engine for consecutive scans. Review flagged words and always double-check units and numbers.
- For a crowded page, open **Review & crop**. Drag over a single paragraph, rotate if needed, then tap **Read selection**. This replaces the page text. **Restore previous text** undoes the last rescan. The same controls work on scanned PDF pages.
- Notes include key ideas, a three-step flow, an example, vocabulary and a practice sheet with an answer key. Selected lessons include illustrations, an interactive test charge and a magnet with a coil. Try changing time in a velocity graph for uniform acceleration from rest (give acceleration in m/s² and time in seconds), or switching the lamp in a parallel circuit. Other topics use a keyword map. Print captures a static diagram.
- **Share app** sends the home link without the student's notes. **Install Jigyasa** opens an installation prompt or shows home-screen instructions for supported devices.

## What runs where

- React, TypeScript, Vite and Tailwind CSS power the responsive interface. The app can be added to the home screen from supported browsers. No student account or local server is required.
- PDF.js extracts selectable text. Tesseract.js reads printed English, Hindi, Bengali, Marathi, Tamil or Telugu from photos and scanned pages on the device. Files stay in the browser. Handwriting, formulas, tables and mixed scripts can be misread. Prefer selectable text when available.
- One import supports up to 10 pages, 50 MB per file and 100,000 total characters. Long pages are divided into smaller sections. The Cloudflare Worker receives the selected section, language and optional class. Help requests include the question or word. Switching languages sends the generated lesson for translation. Photos, student answers and writing drafts stay in the browser.
- The Worker requests structured material from Workers AI with Gemma 4. The browser uses the answers to select the starting depth, learning format, vocabulary support and English level. Answers to the checks stay on the device. Scores are informal learning cues.
- Guided lessons and saved notes can reopen after the first successful online load and cache installation. There are four guided topics in Hindi and one in each other language. Some controls use English. New AI explanations, translations, language help and follow-ups need a connection and available quota. Verify important facts against a textbook.
- Saving is optional. Saved lessons include the selected text and responses in browser storage. Anyone sharing that browser profile could see them. Clearing site data removes them. There is no student database, analytics script or file upload service.

## Publish once as the owner

Use a trusted copy of the code and Node.js 24 on the developer machine. The app and backend deploy together to one Cloudflare Worker. A static-only host will leave the AI routes unavailable.

```sh
git clone https://github.com/sunnykumar-dev-105/jigyasa.git
cd jigyasa
npm ci
npm test
npx wrangler login
npm run deploy
```

Select the intended Cloudflare account and set up a workers.dev subdomain if asked. Check that the Worker name in [wrangler.jsonc](wrangler.jsonc) is unused before first deployment. Open the resulting HTTPS link and try a new topic and a follow-up before sharing it. No separate API key or Supabase account is needed.

Use the Workers Free plan to stay within the [free AI allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/). New AI requests may fail when the daily allocation is exhausted. A per-IP limit of 10 requests per minute helps with bursts. Public endpoints can still consume the shared allocation. Review access, child privacy requirements and the [model terms](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) before opening the service to students.

This repository includes no automatic deployment workflow. Keep deployment manual and review changes, including install scripts, before running them. Never commit credentials or share a Cloudflare login. A collaborator can use a fork and a separate Cloudflare account to run an independent copy.

For an existing clone, review the incoming changes and run the following from the project folder with your own Cloudflare login.

```sh
git pull --ff-only origin main && npm ci && npm test && npm run deploy
```

After deployment, reopen the app and check for the photo language picker. Try the same photo as before, then request a new lesson and a follow-up to verify the live AI connection.

## Development and checks

- `npm run dev` serves the frontend. For full-stack development after Cloudflare login, run `npm run build` followed by `npm start`. The AI binding runs remotely and uses account quota even in local development.
- `npm test` checks image cleanup, diagram calculations, section splitting, learning paths, guided material, request validation, error handling and the Worker contract using a test binding.
- `npm run build` prepares OCR assets and app icons, checks TypeScript and builds the offline asset list. `npx wrangler deploy --dry-run` checks packaging without publishing.
