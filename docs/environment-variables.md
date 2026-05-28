# Environment Variables

This document describes every environment variable the application reads, where it is used, how to set it for each environment, and the security constraints that apply.

---

## Variable reference

| Variable          | Required | Default                     | Used by        | Description                                                                |
| ----------------- | -------- | --------------------------- | -------------- | -------------------------------------------------------------------------- |
| `OPENAI_API_KEY`  | **Yes**  | —                           | Backend server | Secret key for the OpenAI API. **Never expose this to the browser.**       |
| `OPENAI_MODEL`    | No       | `gpt-4.1-mini`              | Backend server | The OpenAI chat model to use.                                              |
| `OPENAI_BASE_URL` | No       | `https://api.openai.com/v1` | Backend server | Override the OpenAI API base URL (e.g. for Azure OpenAI or a local proxy). |
| `PORT`            | No       | `8787`                      | Backend server | The port the Express server listens on.                                    |

---

## Where variables are loaded

The backend server calls `import 'dotenv/config'` as its very first statement (`server/index.ts`). This loads `.env` from the project root **only in local development**. In production, variables must be injected by the hosting platform.

The frontend (Vite) does **not** read any of these variables. There are no `VITE_` prefixed variables. The only Vite-aware variable in the old codebase (`VITE_OPENAI_API_KEY`) has been removed as part of the Phase 2 cleanup. See the Security section below.

---

## Local development setup

1. Copy the example file:

   ```bash
   cp .env.example .env
   ```

2. Fill in your values:

   ```bash
   # .env (never commit this file)
   OPENAI_API_KEY=sk-proj-...
   OPENAI_MODEL=gpt-4.1-mini
   # PORT=8787   # uncomment to change the backend port
   ```

3. `.env` is in `.gitignore` and must never be committed.

---

## Production setup

Do **not** copy `.env` to a production server. Instead, use your platform's native secret management:

| Platform | How to set secrets                                                |
| -------- | ----------------------------------------------------------------- |
| Railway  | Project → Variables tab                                           |
| Render   | Service → Environment tab                                         |
| Fly.io   | `fly secrets set OPENAI_API_KEY=...`                              |
| AWS ECS  | Task definition → Environment variables (use Secrets Manager ARN) |
| Heroku   | `heroku config:set OPENAI_API_KEY=...`                            |
| Docker   | `--env-file` flag or `environment:` in `docker-compose.yml`       |

At runtime the server reads from `process.env`. If `.env` does not exist (which it should not in production), `dotenv` is a no-op and the platform-injected variables are used.

---

## Security constraints

### OPENAI_API_KEY is backend-only

The OpenAI API key must **never** appear in:

- Any file under `src/` (the Vite frontend build)
- Any `VITE_*` environment variable
- Any JavaScript bundle shipped to the browser
- Any log output, error messages, or HTTP responses

**Why this matters:** Vite bundles everything in `src/` and inlines `import.meta.env.VITE_*` values into the output. A key in `VITE_OPENAI_API_KEY` would be readable by anyone who views the page source.

**How we enforce this:** The `OPENAI_API_KEY` variable is only read in `server/clarifyService.ts`, which runs exclusively in Node.js and is never bundled by Vite. ESLint rules and TypeScript's module boundary make it a compile error to import server code from the frontend.

### .env file hygiene

- `.env` is in `.gitignore`. Run `git status` and check that `.env` is not listed as a changed file before committing.
- If you accidentally commit a key, rotate it immediately in the OpenAI dashboard and push a new commit removing it from history (use `git filter-repo` or contact your repository host).

### Logging policy

The server logs:

- Request IDs (opaque UUIDs — safe to log)
- Error codes (e.g. `RATE_LIMIT`, `SERVER_ERROR` — safe to log)

The server **does not** log:

- The content of `text` or `tone` from user requests
- The full OpenAI response
- Any environment variable values
- Full stack traces in production responses

### Transport security

In production, serve the application behind HTTPS. The Express server does not handle TLS termination directly; use a reverse proxy (nginx, Caddy, or your platform's load balancer) in front of it.

---

## Rotating the API key

1. Generate a new key in the OpenAI API dashboard.
2. Update the secret in your hosting platform.
3. Restart the server (or trigger a new deploy if your platform does this automatically).
4. Revoke the old key in the OpenAI dashboard once the new key is confirmed working.
5. Update `.env.example` only if the **variable name** or **format** has changed. Never put real key values in `.env.example`.

---

## Adding a new variable

1. Add it to `.env.example` with a descriptive placeholder and a comment.
2. Add it to the Variable reference table above.
3. Read it in `server/index.ts` or `server/clarifyService.ts` only (never in `src/`).
4. Document whether it is required, what the default is, and the security implications.
