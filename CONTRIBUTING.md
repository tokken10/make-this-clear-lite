# Contributing

Thank you for contributing to Make This Clear Open Source. This guide covers everything you need to know to make a change safely.

---

## Getting started

Follow the local development setup in [README.md](README.md#local-development). Make sure `npm run validate` passes before you start working.

---

## Branch conventions

| Branch pattern                 | Purpose                                               |
| ------------------------------ | ----------------------------------------------------- |
| `main`                         | Production-ready code. Direct pushes are not allowed. |
| `feat/<short-description>`     | New features                                          |
| `fix/<short-description>`      | Bug fixes                                             |
| `chore/<short-description>`    | Tooling, dependencies, documentation                  |
| `refactor/<short-description>` | Code cleanup with no behavior change                  |

Keep branch names lowercase with hyphens, not underscores.

---

## Coding standards

### TypeScript

- **Strict mode is enforced.** Application code (`tsconfig.app.json`) and server code (`tsconfig.server.json`) both compile with `"strict": true`. Do not suppress errors with `as unknown as T` or `// @ts-ignore` without a comment explaining why. (`tsconfig.node.json` only covers `vite.config.ts` and is not subject to this rule.)
- **Name your types.** Prefer named interfaces or type aliases over inline anonymous shapes in function signatures and state.
- **No `any`.** Use `unknown` and narrow it, or define a proper type.
- **Export only what callers need.** Keep internal helpers unexported.

### React

- **One concern per component.** Components render and handle interaction; they do not perform API calls or own complex business logic directly.
- **Hooks for logic.** Extract state and side-effect logic into hooks in `src/hooks/`.
- **Avoid prop drilling beyond two levels.** Use a context or lift the logic to a hook instead.
- **No inline styles.** Use Tailwind utility classes. Do not add ad-hoc `style={{}}` props unless animating a value that cannot be expressed as a class.

### File processing

- **Always go through the adapter interface.** Do not import `pdfjs-dist`, `jszip`, or `tesseract.js` directly in components or hooks. Use `extractTextFromFile` from `src/lib/fileProcessing.ts`.
- **Throw `FileProcessingError` for user-facing failures.** Adapters in `src/lib/adapters/` must use `FileProcessingError` with a stable `code` and a human-readable `userMessage`. See [`docs/file-processing.md`](docs/file-processing.md).

### API and secrets

- **The frontend never reads `OPENAI_API_KEY`.** All OpenAI access goes through the backend (`server/clarifyService.ts`). If you need to add a new AI capability, add a new server endpoint.
- **Never log secrets.** The server logs request IDs and error codes, not API keys, user text, or full stack traces.

### Tests

- **New behavior gets a test.** Pure utility functions get unit tests. New hooks get integration tests against the reducer. New user-facing behavior in components gets a component test.
- **Tests live next to the code they test.** `src/lib/api.ts` → `src/lib/api.test.ts`.
- **Use descriptive test names** that read like plain English sentences. Prefer `'returns an empty string for empty input'` over `'empty input'`.
- **Do not test implementation details.** Test observable behavior (return values, rendered text, dispatched actions), not internal variables.
- **Component tests use `@testing-library/react`** with `@testing-library/user-event` for interaction. Use `afterEach(cleanup)` to isolate tests.

### Code formatting

Prettier handles formatting. Do not configure your editor to format with different rules. Before committing:

```bash
npm run format        # fix formatting
npm run format:check  # verify (what CI runs)
```

---

## Pull request process

1. **Run `npm run validate` locally.** CI will reject PRs that fail.
2. **Keep PRs focused.** One logical change per PR. Large refactors should be split by layer (e.g. types first, then hooks, then components).
3. **Write a clear PR description** that explains:
   - What changed and why.
   - Any tradeoffs or alternatives considered.
   - How to test the change manually if the automated tests don't cover it fully.
4. **Reference any related issues** in the PR description.
5. **Do not merge your own PRs** without at least one review, unless the change is a trivial typo fix or dependency patch.

---

## Dependency changes

- **Justify new dependencies.** Explain in the PR why the dependency is needed, whether a lighter alternative exists, and what the bundle size impact is.
- **Pin versions for runtime libraries.** Use an exact version (`"pdfjs-dist": "3.11.174"`) rather than a range for libraries loaded in the browser.
- **Prefer devDependencies.** Libraries only needed for testing or building go in `devDependencies`, not `dependencies`.
- **Run `npm audit` after installing.** Address any high-severity vulnerabilities before merging.

---

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/) loosely:

```
<type>: <short imperative summary>

Optional longer explanation.
```

Types: `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `style`.

Examples:

- `feat: add DOCX attachment support`
- `fix: handle empty PDF pages without throwing`
- `chore: update pdfjs-dist to 3.11.174`
- `docs: expand README with architecture section`

---

## Review expectations

Reviewers will check:

- Does the code match the coding standards above?
- Are new behaviors covered by tests?
- Are secrets or credentials absent from all client-side code?
- Is the PR description clear enough for future readers of git history?
- Does `npm run validate` pass?

Reviewers should provide actionable, specific feedback. "Nit:" prefix indicates a minor style note that should not block the PR.
