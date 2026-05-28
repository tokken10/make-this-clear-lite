# Make This Clear — Open Source

A standalone open-source extraction of the **Make This Clear** feature from [MakeThisClear.com](https://makethisclear.com). Paste or attach any text, choose a tone, and get a clearer version — all running on your own infrastructure with your own OpenAI key.

---

## What is included

| Area                 | Details                                                        |
| -------------------- | -------------------------------------------------------------- |
| **Frontend**         | React 19 + Vite + Tailwind — the full Make This Clear page UI  |
| **Backend**          | Express server that owns all OpenAI access and secret handling |
| **Shared types**     | Typed API contract between frontend and backend (`shared/`)    |
| **File processing**  | PDF, DOCX, and image (OCR) attachment support                  |
| **Tone selector**    | 19 tones across four categories                                |
| **Response actions** | Copy, edit, before/after comparison, and regenerate            |

**Intentionally excluded:** history saving, marketing homepage, footer, output integrations (Use tool, Open in Chat), expandable sidebar actions.

---

## Architecture

```
open-source/
├── src/                  # React frontend (Vite)
│   ├── App.tsx           # Root — wires workflow hook into layout
│   ├── components/       # UI components (InputForm, OutputPanel, …)
│   ├── hooks/            # State management (useClarifyWorkflow, useAttachments)
│   ├── lib/              # Pure utilities (api, textDiff, tones, fileProcessing, …)
│   │   └── adapters/     # File-type adapters (pdfAdapter, docxAdapter, imageAdapter)
│   └── contexts/         # React contexts (SidebarContext)
├── server/               # Express backend
│   ├── index.ts          # HTTP server and route handlers
│   ├── clarifyService.ts # OpenAI integration
│   └── tonePrompts.ts    # Per-tone system prompt registry
├── shared/               # Shared TypeScript types (ClarifyRequest/Response)
├── public/               # Static assets
└── docs/                 # Project documentation
```

### Request flow

```
User types + selects tone
    │
    ▼
InputForm (src/components/InputForm.tsx)
    │  calls onSubmit(text, tone)
    ▼
useClarifyWorkflow (src/hooks/useClarifyWorkflow.ts)
    │  dispatches submitStarted → calls clarifyText()
    ▼
clarifyText (src/lib/api.ts)
    │  POST /api/clarify  {text, tone}
    ▼
Express server (server/index.ts)
    │  validates input → calls clarifyText()
    ▼
clarifyService (server/clarifyService.ts)
    │  calls OpenAI chat completions with tone-specific prompt
    ▼
clarifyText returns {text, requestId}
    │
    ▼
OutputPanel (src/components/OutputPanel.tsx)
    renders clarified text, actions, before/after comparison
```

### State management

All request lifecycle state (idle → loading → success/error) lives in `useClarifyWorkflow`, driven by `clarifyWorkflowReducer`. No global state library is used. File attachment state lives in `useAttachments`.

### File processing

File attachments are processed in the browser before the text is submitted. Each file type is isolated behind an adapter:

| Type              | Adapter                            | Library          |
| ----------------- | ---------------------------------- | ---------------- |
| `.pdf`            | `src/lib/adapters/pdfAdapter.ts`   | `pdfjs-dist`     |
| `.docx`           | `src/lib/adapters/docxAdapter.ts`  | `jszip`          |
| `.png/.jpg/.jpeg` | `src/lib/adapters/imageAdapter.ts` | `tesseract.js`   |
| `.txt`            | inline in `fileProcessing.ts`      | Browser File API |

See [`docs/file-processing.md`](docs/file-processing.md) for supported types, size limits, and failure modes.

---

## Local development

### Prerequisites

| Tool    | Version                  |
| ------- | ------------------------ |
| Node.js | ≥ 24.13.0 (see `.nvmrc`) |
| npm     | ≥ 11.6.2                 |

If you use `nvm`:

```bash
nvm use
```

### First-time setup

```bash
# 1. Install dependencies
npm install

# 2. Create a local environment file
cp .env.example .env
```

Open `.env` and set your `OPENAI_API_KEY`. See [`docs/environment-variables.md`](docs/environment-variables.md) for all available variables.

### Running locally

```bash
npm run dev
```

This starts both processes concurrently:

| Process       | URL                                              |
| ------------- | ------------------------------------------------ |
| Backend API   | `http://localhost:8787`                          |
| Vite frontend | `http://localhost:5173` (or next available port) |

The Vite dev server proxies `/api` requests to the backend, so the frontend never needs a separate API URL.

### Individual scripts

| Command              | Purpose                                                    |
| -------------------- | ---------------------------------------------------------- |
| `npm run dev:server` | Backend only (tsx watch)                                   |
| `npm run dev:client` | Frontend only (Vite)                                       |
| `npm run build`      | Typecheck + build both server and client                   |
| `npm run start`      | Run the production server (requires `npm run build` first) |
| `npm run preview`    | Build + start (end-to-end smoke test)                      |

---

## Testing

Run all checks with the single validation command:

```bash
npm run validate
```

This runs in order: `format:check` → `lint` → `test` → `build`.

### Individual test commands

| Command                | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| `npm run test`         | Run all unit, integration, and component tests     |
| `npm run lint`         | ESLint with zero-warning policy                    |
| `npm run format:check` | Prettier formatting check                          |
| `npm run typecheck`    | TypeScript strict type check (all three tsconfigs) |

### Test structure

| File pattern                | Environment | What it covers                      |
| --------------------------- | ----------- | ----------------------------------- |
| `src/lib/*.test.ts`         | node        | Pure utility functions              |
| `src/hooks/*.test.ts`       | node        | Reducer and integration tests       |
| `src/components/*.test.tsx` | jsdom       | Component rendering and interaction |

Component tests use `@testing-library/react` with `@testing-library/user-event`. Tests that need a DOM declare `// @vitest-environment jsdom` at the top.

---

## Deployment

### Production build

```bash
npm run build
```

This produces:

- `dist/` — compiled Vite frontend (static files)
- `server-dist/index.js` — bundled Express server (single ESM file)

### Running in production

```bash
npm run start
```

The server:

1. Loads environment variables from `process.env` (not from `.env` in production — inject via your host's secret manager).
2. Serves the compiled frontend from `dist/` when it exists.
3. Routes all non-`/api` requests to `dist/index.html` (SPA fallback).
4. Exposes `GET /api/health` for health checks.

### Environment variables in production

Do **not** copy `.env` to production. Instead, inject secrets through your platform (e.g. Railway, Render, Fly.io, AWS ECS task definition, Heroku config vars). See [`docs/environment-variables.md`](docs/environment-variables.md) for the full variable reference.

### Deployment checklist

See [`docs/release-checklist.md`](docs/release-checklist.md) before shipping any production change.

---

## Repository hygiene

- **Never commit** `.env`, `dist/`, `server-dist/`, or `node_modules/` — all are in `.gitignore`.
- **Always run** `npm run validate` locally before opening a pull request.
- **CI** runs the validation pipeline on every push and pull request.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for coding standards, branch conventions, and the pull request process.

## Known technical debt

See [`docs/technical-debt.md`](docs/technical-debt.md) for a tracked list of known issues and deferred decisions.

# make-this-clear-lite
