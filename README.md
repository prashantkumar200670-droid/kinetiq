# Kinetiq — Physics, made clear

Kinetiq is a mobile-first physics copilot built with React, TypeScript, Vite, and an installable PWA shell. It scans a question, lets the learner review the transcription, and then provides either a complete explanation or progressive hints without the answer.

## What is implemented

- **Camera, screenshot, and file input** for JPG, PNG, WebP, HEIC, and HEIF images.
- **On-device HEIC conversion** for iPhone photos; the converter is lazy-loaded only when needed.
- **On-device Tesseract OCR** with local worker, WASM, and English language assets—no OCR CDN or account required.
- **Editable transcription** before solving, plus confidence feedback and common OCR cleanup for physics units.
- **Brief explanation mode:** final answer, known quantities, governing relationships, substitution, physical reason, assumptions/common mistakes, and a sanity check.
- **Hint only mode:** progressive hints with the final answer, worked steps, and full explanation omitted until the learner explicitly requests them.
- **Offline reasoning core** for common motion, free-fall, projectile, force/friction, work/energy, momentum, circuit, wave, pendulum, density, pressure, circular-motion, and gravitation problems.
- **Optional server-side AI** for questions outside the offline core, using an OpenAI-compatible provider.
- **Local history and bookmarks**, copyable explanations, example questions, and searchable library views.
- **Installable iOS/Android PWA** with safe-area layouts, sticky Quick scan, offline app shell, and cached OCR after first use.
- Keyboard focus states, semantic controls, live status messages, and reduced-motion support.

## Run locally

Requirements: Node.js 20.19+ (or a newer supported LTS release).

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The server binds to `0.0.0.0`, so the workspace live preview also works.

The OCR engine is already included under `public/ocr/`; no additional OCR download or API key is needed.

## Production build

```bash
npm run build
npm run preview
```

For a different port:

```bash
PORT=3001 npm run preview
```

Deploy the Node server behind **HTTPS**. Camera access, service workers, and installation require a secure context (localhost is exempt for development). The production server serves `dist/` and the optional `/api/solve` endpoint from the same origin.

## Optional broader AI reasoning

The app works without AI for its supported offline topics. To enable broader questions:

```bash
cp .env.example .env
# Edit .env and add your provider credentials
npm run dev       # or restart the production server
```

```dotenv
AI_API_KEY=your_server_key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

The provider must support an OpenAI-compatible `/chat/completions` API, JSON object response format, and—if image reasoning is required—`image_url` content. The key is read with `dotenv` on the server and is never sent to the browser.

**Privacy behavior:** local solving is attempted first. Only when the offline core cannot handle the question and AI is configured does the client send the transcription and selected image to your server, which forwards them to the configured provider. OCR and HEIC conversion themselves always remain on the device.

## Tests

### Reasoning unit tests

```bash
npm test
```

The suite covers numerical answers, signs, units, physical explanations, unsupported-question behavior, OCR edge cases, and the guarantee that Hint mode omits the answer and worked steps.

### Real browser flows

With the development server running on port 3000:

```bash
npx playwright install chromium
node scripts/browser-check.mjs
```

This checks desktop and phone layouts, horizontal overflow, Brief mode, progressive Hint mode, answer hiding, bookmarks, settings/install dialogs, actual PNG OCR, actual HEIC conversion + OCR, and correct image-to-answer solving. Screenshots are written to the ignored `artifacts/` directory. Fixtures are in `scripts/fixtures/`.

### Production PWA and offline behavior

```bash
npm run build
PORT=3001 npm run preview
# In another terminal:
TEST_URL=http://127.0.0.1:3001 node scripts/production-check.mjs
```

This verifies the manifest, service worker, cache population, an offline app-shell reload, and a second offline OCR + local solve after the OCR engine has been cached.

## Project map

```text
server.mjs                  Express server, optional AI endpoint, Vite/production hosting
src/App.tsx                 Application workflow and state
src/components/            Responsive shell, capture, modes, solutions, library, settings
src/lib/solver.ts          Deterministic offline physics reasoning core
src/lib/ocr.ts             Image optimization, HEIC conversion, local Tesseract OCR
src/lib/ai.ts              Server configuration and optional AI client
public/ocr/                Local OCR worker, WASM cores, and English model
public/icons/              PWA and Apple touch icons
scripts/                   Browser and production verification
NATIVE_INTEGRATION.md      iOS/Android system-capture realities and production path
```

## Important limitations

- The offline solver is a deterministic core for common textbook patterns, **not a solver for every physics topic**. Unsupported questions are identified honestly rather than answered with invented logic.
- OCR can misread handwriting, complex diagrams, subscripts, and symbols. Always review the editable transcription and the reasoning.
- AI output can also be wrong; Kinetiq is a learning aid, not an authority for high-stakes assessment or engineering decisions.
- History is stored in this browser’s local storage. It does not sync across devices and can be removed by clearing browser data.
- The sticky Quick scan button works **inside Kinetiq**. A web app cannot silently capture other apps or add a system-wide iPadOS Accessibility button. See [NATIVE_INTEGRATION.md](NATIVE_INTEGRATION.md) for the native options and their constraints.
