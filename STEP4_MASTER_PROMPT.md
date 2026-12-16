# Step 4 — AI Content Factory: On-Demand Node.js + TypeScript CLI

Act as a Senior Node.js/TypeScript Software Engineer. Implement Step 4 in the existing ai-content-factory workspace, not a new repository. Follow AGENTS.md. Inspect current files and git status first, then make a concise plan and implement it in this session. Do not stop after planning. Preserve existing user changes, working OAuth setup, .env and secrets. If AGENTS.md is not present, ask the owner to place the provided file in the repository or use the same constraints from this prompt; do not invent credentials.

## Current state
Step 3 succeeded: OAuth Desktop login, Google Sheets read, Google Drive list and MANUAL settings verification. Existing files include test-google.mjs, package.json, .env, secrets/credentials.json and secrets/token.json. The previous test emitted a google.auth.fromJSON deprecation warning. The real queue includes CT-001 and CT-004 (PENDING), CT-002 and CT-003 (DRAFT), as of the owner's last test; do not hardcode this fixture as live data or alter any job.

## Deliverables
1. Strict TypeScript CLI and modular services, preserving existing setup. Use Node.js 22+ supported LTS, ESM/NodeNext, Commander, Zod, googleapis, @google-cloud/local-auth, tsx, Vitest, Pino, ESLint and Prettier. Choose mutually compatible versions, record actual versions, keep lockfile, no unnecessary dependencies. Existing config may be adapted rather than replaced.
2. Google Auth service: validate Desktop installed credentials and authorized_user token structure, match client IDs; construct google.auth.OAuth2(client_id, client_secret), call setCredentials({refresh_token}), and reuse existing token. Replace deprecated fromJSON in test-google.mjs too, or route it through the new implementation while preserving the original invocation. No JWT/service account. First-time login only through explicit auth:login using local-auth, existing scopes https://www.googleapis.com/auth/spreadsheets and https://www.googleapis.com/auth/drive.file, require refresh token, write only a valid token safely (0600, atomic replace), close loopback callback. No secrets printed. Missing/invalid token yields clear recovery message, no automatic deletion/relogin. Do not inspect or print secret values during implementation/testing.
3. Google Sheets adapter: read exact configured spreadsheet only. Verify the 4 tabs, exact Content Queue A:Q headers from AGENTS.md, and parse values with UNFORMATTED_VALUE where numeric/boolean types matter. Read A2:Q for jobs and Settings A:B, bounded/chunked if necessary; preserve row positions and missing trailing cells. Reject duplicate IDs; no writes in Step 4. Drive adapter: read-only connection check files.list under drive.file (empty results still valid); future upload interface only, no upload or sharing changes.
4. Config: validate env, existing path conventions and explicit spreadsheet ID; read existing .env at runtime (not in unit tests). Add sanitized .env.example and ensure .gitignore includes secrets/, .env, node_modules/, dist/, outputs/, coverage/ and logs. Read Settings live once per render dry-run; require exact MANUAL and false flags, enforce safe configuration, reject unknown/missing/duplicate required values. No silent unsafe fallback.
5. Domain: Zod schemas for scenes, content job, status and settings per AGENTS.md. JSON parse error with job/field context; sequential scene IDs; finite positive durations summing to job duration (epsilon 1e-6), required nonblank content fields, explicit offset timestamps, numeric progress and retry count, preserve optional output/error fields. Duration 30–60 is target; warn outside target rather than silently rewrite job. Thai narration length and sources are advisory/human-review checks. Treat all cell data as untrusted, never executable.
6. Job service: exact lookup by Job_ID, list/filter status, validation and read-only status summary. Validate header, reject duplicate identifiers, distinguish not found from API errors. Dry-run requires PENDING, safe Settings, valid job and no existing Output_URL; describe planned TTS, assets, subtitles, FFmpeg, upload, proposed output path (computed from safe Job_ID) and future transitions. It must not change Status/Progress/Logs, create files, call providers or mark completion. Real render command (without --dry-run) must return PIPELINE_NOT_IMPLEMENTED and exit nonzero without cloud mutations. No retry or batch render in this phase. Define TTS, assets, subtitle, renderer and storage interfaces; no fake implementations that return success.
7. Structured logging (local stderr or console only) and safe exit codes: 0 success, nonzero for invalid input/not found/unsafe settings/unavailable pipeline/API failures. No full API error dumps, secrets, or Authorization headers. Do not use timers to poll or schedule. Avoid import side effects. No automatic production/publishing.
8. README, AGENTS.md (preserve supplied rules), environment example, npm scripts, package lock, unit tests and fixtures. Document exact commands, phase limits and future work.

## Target CLI contracts
- npm run auth:login — explicitly authorize/re-authorize locally only; never run this automatically during implementation.
- npm run auth:test — verify OAuth, 4 tabs, settings and Drive list; read-only, existing token required.
- npm run jobs:list — list Job_ID, Topic, Status and Progress.
- npm run jobs:list -- --status PENDING — filter exact status; invalid status is a usage error.
- npm run jobs:get -- CT-004 — print selected job and parsed scenes; not found is nonzero.
- npm run jobs:validate -- CT-004 — report schema errors or valid; no writes.
- npm run jobs:status — count jobs by status from queue, no writes.
- npm run jobs:render -- CT-004 --dry-run — validate and print plan only; no provider calls, no state or file mutations.
- npm run jobs:render -- CT-004 — blocked with PIPELINE_NOT_IMPLEMENTED and nonzero in Step 4.
- npm run typecheck, npm run lint, npm test (non-watch), npm run build; optionally npm run format:check.
Ensure npm forwards arguments correctly. Help and version must not require OAuth or env.

## Unit tests (offline, deterministic)
Use injected fake Sheets/Drive/auth adapters and dummy tokens; no real network, no access to secrets or user .env. Include:
- Valid job row, empty trailing cells, malformed JSON, empty scene array, duplicate or nonsequential scene IDs, nonpositive/NaN duration, sum mismatch, required field missing, invalid status/progress/retry/timestamp, invalid job ID, duplicate job IDs, changed/missing header.
- MANUAL/false settings pass; unsafe mode, true flags, missing keys, duplicate keys, invalid value types (including string 'false' if typed boolean required) fail closed.
- OAuth existing token uses OAuth2 constructor and refresh_token, does not call deprecated fromJSON or login; missing/malformed token, mismatched client ID and invalid_grant produce safe errors; redaction prevents secret leakage.
- List/filter/get/status counts; not found, invalid filter and API failure are distinguishable.
- PENDING dry-run valid, DRAFT/COMPLETED/FAILED rejected, duplicate ID rejected, preexisting Output_URL rejected, unsafe settings rejected. Assert zero calls to any Sheets/Drive mutation or provider, and no output file creation. Real render blocked. Confirm no import-time network and no polling/background worker.
- CLI argument/exit code tests and offline help. Fixtures for CT-001/CT-004 PENDING and CT-002/CT-003 DRAFT are synthetic. Do not rely on exact live queue contents.

## Acceptance criteria and workflow
- Inspect existing code and preserve files; implement and review diff. Never print secrets, run real auth login, modify Google Sheets, create Drive files or call paid services. Unit tests use mocks only.
- Run typecheck, lint, non-watch tests and build locally. Fix failures within scope. If dependency installation or execution is blocked, report actual blocker and don't claim success.
- Confirm no fromJSON usage in project-owned auth source; no JWT migration. Preserve node --env-file=.env test-google.mjs if feasible.
- Report commands executed, pass/fail counts, modified files, any untested items or design deviations, and exact commands the owner can run for live read-only smoke tests. Do not claim Step 4 complete if acceptance checks fail. Do not execute live smoke tests automatically; owner runs them explicitly.
- Stop after Step 4; no TTS, video assets, FFmpeg, Drive uploads, production status changes, scheduled tasks or publishing.
