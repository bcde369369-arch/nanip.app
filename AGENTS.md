# AGENTS.md — NANIP Project Rules & Engineering Guide

This file defines the mandatory development principles for any AI agent or developer working on **NANIP (`nanip.app`)**.

## 1. Core Philosophy
- **AI is the Author & Game Master**: Narrative, NPC dialogue, creative event ideation, novel parsing.
- **Algorithms are the Referee**: Dice rolls (`D20`), HP/MP/XP/Gold/Inventory math, state transitions, causal validation, idempotency. AI MUST NEVER directly mutate authoritative game numbers.
- **Database is the World's Memory**: Immutable canon world data separated from per-user campaign state, event logs, and snapshots.

## 2. Current Live Stack & Transition Policy
- **Live MVP (Deployed on Cloudflare Pages `https://nanip.app`)**: Zero-build Vanilla ES Modules (`index.html`, `styles.css`, `js/*.js`), PWA (`manifest.webmanifest`, `sw.js`), Cloudflare Pages Function (`functions/api/turn.js`).
- **Target Architecture (Phase 1+ Migration)**: Monorepo (`apps/web` React + TypeScript + Tailwind, `packages/*` pure TypeScript Core Engine + Zod + Vitest, `apps/backend` Firebase/Cloudflare Workers + Firestore + AI Gateway).
- **Rule**: Never break the live `https://nanip.app` production deployment during incremental migration. Keep existing features working while extracting engine modules into pure, tested TypeScript packages.

## 3. Mandatory Development Rules
1. Analyze existing files before editing; never delete working features arbitrarily.
2. Separate Engine logic (pure deterministic/seeded functions) from UI and AI providers.
3. Enforce strict schema validation (`Zod` / runtime guards) on all AI JSON outputs.
4. Implement turn idempotency (`turnId` / `idempotencyKey`) before server-side persistence.
5. Keep AI keys server-side in production; never commit secrets or tokens.
6. Write unit tests (`Vitest` / Node test runner) for every engine module before marking a phase done.
7. Update `docs/DEVELOPMENT_STATUS.md` and `docs/CHANGELOG.md` after every milestone.
8. Never claim unimplemented features as completed.

## 4. 도구 간 이어받기 (Antigravity → Codex → Claude)
한 번에 한 도구만 작업한다. 공유 브랜치는 `develop`이며, 푸시하지 않은 작업은 다음 도구가 볼 수 없다.

**시작할 때**
1. `git status -sb`로 커밋하지 않은 변경을 확인한다. 있으면 덮어쓰지 말고 사용자에게 알린다.
2. `git fetch origin develop` 후 최신 `origin/develop`에서 시작한다. 갈라졌으면 강제로 덮어쓰지 않는다.
3. `docs/WORK_LOG.md`의 최신 인계 기록과 `docs/NEXT_TASK.md`를 읽고, 테스트를 실행해 인계 내용과 맞는지 확인한다.

**끝낼 때**
1. `node --test tests/*.test.mjs`를 실행한다. 실패가 남으면 숨기지 말고 인계 기록에 적는다.
2. `docs/WORK_LOG.md`의 `## 인계 기록` 바로 아래에 양식대로 기록을 추가하고 `docs/NEXT_TASK.md`를 갱신한다.
3. 커밋하고 `develop`에 푸시한다. 도구 권한상 자기 브랜치에만 푸시할 수 있으면 인계 기록에 브랜치 이름을 적고, `develop`에 합친 뒤 다음 도구가 시작한다.
4. `main`은 운영 배포 브랜치이므로 사용자가 배포를 요청할 때만 갱신한다.
