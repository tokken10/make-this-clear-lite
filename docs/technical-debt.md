# Technical Debt

This document tracks known technical debt, deferred decisions, and ownership notes for the Make This Clear open-source project. Items are ordered by estimated impact. Resolved items are moved to the **Resolved** section at the bottom rather than deleted, so the decision history is preserved.

---

## Active debt

### TDB-001 — Tesseract.js downloads language data at runtime

**Area:** `src/lib/adapters/imageAdapter.ts`
**Impact:** Medium
**Description:** `tesseract.js` downloads its English language model (`eng.traineddata`) from a CDN on the first OCR call per session. This means:

- A network connection is required the first time a user attaches an image.
- The download adds latency to the first image processing call (~5–20 MB depending on the model).
- In restricted network environments (e.g. air-gapped deployments) image OCR will silently fail.

**Mitigation in place:** The adapter catches the failure and returns a `FileProcessingError` with code `image-ocr-failed` and a user-facing message.

**Deferred resolution:** Bundle the language data locally (either by vendoring `eng.traineddata` in `public/` or using `tesseract.js`'s offline worker configuration). Deferred because it adds ~10 MB to the static bundle.

---

### TDB-002 — No rate limiting on the backend API

**Area:** `server/index.ts`
**Impact:** Medium
**Description:** The `POST /api/clarify` endpoint has no rate limiting. A misconfigured client or a bad actor could exhaust the OpenAI API quota rapidly. The only limit currently is the 1 MB request body cap from `express.json()`.

**Deferred resolution:** Add per-IP rate limiting using `express-rate-limit` before any public deployment. The middleware is straightforward to add but requires a decision on limits (requests per minute per IP) and whether to use an in-memory store (single instance) or Redis (scaled deployment).

---

### TDB-003 — No request body validation schema

**Area:** `server/index.ts`
**Impact:** Low-Medium
**Description:** The server validates `text` and `tone` by checking their types manually. There is no schema validator (e.g. `zod`, `joi`) enforcing maximum lengths, allowed tone values, or content-type constraints beyond the Express JSON parser.

A malicious client can send a `tone` value not in the registered tone list, which the `clarifyService` will pass to the OpenAI prompt without sanitization.

**Deferred resolution:** Add `zod` schema validation on `POST /api/clarify` body. Validate `tone` against the list of allowed values from `TONE_CATEGORIES`.

---

### TDB-004 — Image OCR runs in the browser (Tesseract worker) on the main thread

**Area:** `src/lib/adapters/imageAdapter.ts`
**Impact:** Low (UX)
**Description:** `tesseract.js` spawns a Web Worker internally, but the `createWorker` + `recognize` call still blocks the React rendering thread on slower devices while the Worker initializes. Large images (5–10 MB) can cause noticeable UI lag.

**Deferred resolution:** Move image OCR to the backend (send the image file to a server endpoint), eliminating all client-side processing cost. This is a larger architectural change and deferred until image attachments see significant usage.

---

### TDB-005 — No streaming for OpenAI responses

**Area:** `server/clarifyService.ts`
**Impact:** Low (UX on long inputs)
**Description:** The backend calls OpenAI with `stream: false` and waits for the full response before returning it to the client. For long inputs or slow models, this means the user sees a loading spinner for the entire generation time with no incremental feedback.

**Deferred resolution:** Implement server-sent events (SSE) or chunked transfer encoding to stream tokens as they arrive. This requires changes to both `clarifyService.ts` (stream the OpenAI response) and `api.ts` (read the stream) and the reducer to handle incremental `outputText` updates.

---

### TDB-006 — Component test coverage for ToneSelector and BeforeAfterComparison is missing

**Area:** `src/components/ToneSelector.tsx`, `src/components/BeforeAfterComparison.tsx`
**Impact:** Low
**Description:** Phase 7 added component tests for `InputForm` and `OutputPanel`. `ToneSelector` (14 KB, the largest component) and `BeforeAfterComparison` (which renders the diff view) do not yet have dedicated component tests. They are covered only indirectly through `InputForm` and `OutputPanel` tests.

**Deferred resolution:** Add tests in Phase 7 follow-up. `ToneSelector` in particular has complex state (category tabs, selection, collapse animation trigger) that warrants direct testing.

---

### TDB-007 — Server has no structured logging

**Area:** `server/index.ts`, `server/clarifyService.ts`
**Impact:** Low
**Description:** The server uses `console.log` and `console.error` for output. In production this produces unstructured text, which is difficult to query in log aggregation tools (Datadog, CloudWatch, etc.).

**Deferred resolution:** Replace `console.*` calls with a structured logger (e.g. `pino`). Log levels (`info`, `warn`, `error`) and a JSON format make production debugging significantly easier.

---

## Ownership decisions

These are architectural decisions that were made deliberately and should not be changed without discussion.

| Decision                                       | Rationale                                                                                                                                                    | Date    |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| OpenAI key is backend-only                     | Prevents key exposure in the browser bundle. Any alternative (e.g. short-lived tokens) would require an auth system that is out of scope.                    | Phase 2 |
| File processing is client-side                 | Avoids sending potentially large or sensitive file content to the server. Users retain control of their data.                                                | Phase 6 |
| No global state library (Redux, Zustand, etc.) | The state complexity is bounded and fits cleanly in a single reducer + hook. Adding a library adds learning cost without proportional benefit at this scale. | Phase 3 |
| CDN imports replaced with npm packages         | Makes the dependency graph auditable, version-pinned, and CI-verifiable. The only cost is a larger initial npm install.                                      | Phase 6 |
| Tests run in `node` environment by default     | Most pure utility tests don't need a DOM. Opting into `jsdom` per-file (`// @vitest-environment jsdom`) keeps the default fast.                              | Phase 7 |

---

## Resolved debt

| ID      | Description                                                                                                                                                                                                                                                                                                                                 | Resolved in                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| TDB-R01 | CDN runtime imports for pdfjs-dist, jszip, tesseract.js replaced with npm packages. Note: the pdfjs-dist **worker** URL still references the pinned CDN version (`cdn.jsdelivr.net`) because `?url` Vite imports from deep `node_modules` paths cannot be resolved by Rollup at build time. The version is locked to match the npm package. | Phase 6                                                                  |
| TDB-R02 | OPENAI_API_KEY exposed via `VITE_OPENAI_API_KEY`                                                                                                                                                                                                                                                                                            | Phase 2 — moved behind backend API                                       |
| TDB-R03 | No adapter isolation for file processors                                                                                                                                                                                                                                                                                                    | Phase 6 — created `src/lib/adapters/`                                    |
| TDB-R04 | No unit tests for textFormatting, textDiff, tones, or api.ts                                                                                                                                                                                                                                                                                | Phase 7 — full test suite added                                          |
| TDB-R05 | Generic catch-all error message for all file failures                                                                                                                                                                                                                                                                                       | Phase 6 — `FileProcessingError.userMessage` per failure mode             |
| TDB-R06 | Request lifecycle scattered across App.tsx                                                                                                                                                                                                                                                                                                  | Phase 3 — extracted into `useClarifyWorkflow` + `clarifyWorkflowReducer` |
