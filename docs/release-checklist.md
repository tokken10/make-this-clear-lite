# Release Checklist

Use this checklist before shipping any change to production. Work through it top-to-bottom. Every item must pass or have a documented exception before you deploy.

---

## 1. Pre-merge (on your branch)

- [ ] `npm run validate` passes locally with zero errors and zero warnings.
- [ ] All new behavior is covered by automated tests (`npm run test`).
- [ ] No secrets, API keys, or credentials appear anywhere in the diff.
- [ ] The PR description explains what changed, why, and how to verify it.
- [ ] At least one other engineer has approved the pull request.
- [ ] The branch is up to date with `main` (rebase or merge before landing).

---

## 2. Dependency changes (if applicable)

- [ ] `npm audit` shows no new high or critical vulnerabilities introduced by this change.
- [ ] Any new runtime dependency is justified in the PR description.
- [ ] `package-lock.json` is committed alongside `package.json`.

---

## 3. Environment variable changes (if applicable)

- [ ] New variables are documented in [`docs/environment-variables.md`](environment-variables.md).
- [ ] New variables are added to `.env.example` with a placeholder value and comment.
- [ ] New production secrets have been provisioned in the hosting platform **before** deploying.
- [ ] No `VITE_` prefixed variable exposes a secret to the browser.

---

## 4. Build verification

Run these commands against the branch you are about to deploy:

```bash
npm run build
npm run preview   # starts the built server and Vite preview
```

- [ ] `npm run build` exits 0.
- [ ] `GET /api/health` returns `{"status":"ok"}` after `npm run preview`.
- [ ] The frontend loads without console errors in the browser.
- [ ] A basic clarify request completes successfully end-to-end.

---

## 5. Deployment

- [ ] Secrets are injected via the hosting platform (not via a committed `.env` file).
- [ ] The deployment target (branch/tag/image) is the exact commit that passed CI.
- [ ] CI is green on the commit being deployed.

### Deploy command (adapt to your platform)

```bash
# Example for a Node.js server platform
# 1. Push to main (or trigger the deploy pipeline)
git push origin main

# 2. The platform runs:
#    npm ci
#    npm run build
#    npm run start
```

---

## 6. Post-deployment smoke test

Run these checks immediately after deployment:

- [ ] `GET https://<your-domain>/api/health` returns `{"status":"ok"}`.
- [ ] The frontend loads without JavaScript errors.
- [ ] A real clarify request completes successfully (test with a short text and neutral tone).
- [ ] File attachment (a small `.txt` or `.pdf`) processes correctly.

---

## 7. Rollback plan

If the post-deployment smoke test fails:

1. **Redeploy the previous stable commit** using your platform's rollback feature.
2. If the rollback requires a code change (e.g. a database migration that cannot be reversed), document the steps here before deploying.
3. Once the rollback is confirmed stable, open a follow-up issue describing what failed.

---

## Deployment frequency guidance

| Change type               | Recommended approach                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------- |
| Hotfix (security, outage) | Deploy immediately after minimal testing; skip optional steps but never skip smoke test |
| Bug fix                   | Normal process above                                                                    |
| Feature                   | Normal process above                                                                    |
| Dependency update         | Run `npm audit` + full `npm run validate`; pay extra attention to file processing libs  |
| Secret rotation           | Update platform secret → restart server → verify `/api/health` → revoke old secret      |
