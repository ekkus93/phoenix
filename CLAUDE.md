# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Stack

- Node ≥20, ESM JavaScript, npm workspaces (`packages/*`), single root `package-lock.json`. No TS build step, no linter/formatter — follow `.editorconfig` (2-space, LF).
- Python lives in `scripts/` and the Docker sidecars in `services/*` (own `requirements*.txt`).

## Testing

- Before calling a change done, run the full suite: `npm test` (= `test:unit` → `parity:check` → `parity:gate`). Report real results, including skips.
- If the checkout has a `.env`, run tests with `PHOENIX_ENV_FILE=/dev/null` (e.g. `PHOENIX_ENV_FILE=/dev/null npm test`). Tests load `./.env`, and a real `CLASSIC_PUBLIC_URL` makes the upload-then-fetch tests in `packages/classic` fail with `ENOTFOUND`.
- Single file: `node --test path/to/file.test.js`. Locally, `node --test --test-concurrency=1` avoids flaky parallel runs.
- Tests need `ffmpeg` and Playwright Chromium (`npx playwright install --with-deps chromium`).
- Tests must not leak temp files: `npm run test:tmp-leaks`.
- Robot-side changes: `npm run test:robot-repoint` (CI also runs it under factory Node 4.1.2/6.9.2 via `PHOENIX_TEST_NODE4`/`PHOENIX_TEST_NODE6`).

## Code rules and gotchas

- Robot-side code (`scripts/robot-client*`, `deploy/robot-patches/`) runs on factory **Node 4/6**: CommonJS, `'use strict'`, `var`, no modern syntax.
- `scripts/robot-client/patch-ssm-wifi-check.cjs` is generated — edit `scripts/robot-client-src/` and run `npm run build:robot-wifi-patcher` (then update its public SHA-256 pin).
- Never reformat byte-preserved files (see `.gitattributes`): `packages/nlu/resources/rules-src/**`, `packages/skills/resources/views/**`, `docs/parity/evidence/**/*.log`.
- `.github/workflows/*` are digest-pinned by `scripts/contributor-ci.test.mjs`; any workflow edit must update that digest in the same change. Never add `pull_request_target`, secrets, or self-hosted runners.
- The pre-commit hook (installed by `npm install`'s `prepare`) regenerates the README progress block and `docs/parity/progress.svg` from `docs/parity/tasks.json`; commit those regenerated files with the change.
- Use only synthetic data in code, tests, and docs — no keys, captures, household data, or private firmware. BE source stays in `../jibo-be`, never in this repo.

## Git / PRs

- `origin` is the fork `ekkus93/phoenix`; PRs go to base `Paskooter/phoenix:main` (see `CONTRIBUTING.md`, `.github/pull_request_template.md`).
- Branches: `type/short-desc` (e.g. `fix/ota-manifest-id`). Commits: Conventional Commits (`feat(ota): …`, `fix(report): …`, `docs(developers): …`).
- Server deploys: use `/deploy`. BE OTA releases: use `/be-ota-release`.
