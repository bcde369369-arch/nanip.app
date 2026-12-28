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

## 4. 도구 간 이어받기 (Antigravity · Codex · Claude)
토큰이 떨어지면 도구가 예고 없이 멈춘다. **언제 끊겨도 다음 도구가 바로 이어갈 수 있게** 작업한다. 순서는 정해져 있지 않으며, 한 번에 한 도구만 작업한다. 공유 브랜치는 `develop`이다.

**사용자가 "이어받아"라고 하면**
1. `git status -sb`와 `git diff`로 커밋하지 않은 변경을 본다. 있으면 앞 도구가 끊기며 남긴 작업일 수 있다. 지우거나 되돌리지 않는다. 비밀 키가 없는지 확인하고 `WIP:` 커밋으로 보존한다.
2. `git fetch origin develop` 후 합친다. 로컬에 새 커밋이 없으면 `git merge --ff-only origin/develop`, 갈라졌으면 `git merge origin/develop`을 쓴다. 강제 푸시와 `reset --hard`는 쓰지 않는다.
3. `docs/WORK_LOG.md`의 `## 현재 작업`과 최근 커밋을 읽고 테스트를 실행한다. 기록과 코드가 다르면 코드를 믿는다.
4. 적힌 "다음 한 단계"부터 다시 묻지 않고 이어서 한다. 현재 작업이 비어 있으면 `docs/NEXT_TASK.md`의 첫 항목을 제안한다.

**작업하는 동안**
1. 코드를 고치기 전에 `## 현재 작업`에 목표와 단계를 적고 커밋해 푸시한다.
2. 작은 단계 하나가 끝날 때마다 `## 현재 작업`을 갱신하고 코드와 함께 커밋해 `develop`에 푸시한다. 마지막에 몰아서 하지 않는다.
3. 테스트가 실패하는 중간 상태는 커밋 제목을 `WIP:`로 시작하고 실패 내용을 적는다.
4. 변경한 파일만 지정해 커밋한다. 키나 토큰은 올리지 않는다.

**작업이 끝나면**
1. `node --test tests/*.test.mjs`를 실행하고, `## 인계 기록` 맨 위에 결과를 추가하고, `## 현재 작업`을 비우고, `docs/NEXT_TASK.md`를 갱신해 푸시한다.

**배포 (`main` = nanip.app에 바로 반영)**
1. 작업 한 단계가 끝나고 테스트가 모두 통과하면 다시 묻지 않고 `develop`과 `main`에 함께 푸시한다: `git push origin HEAD:develop HEAD:main`
2. 만드는 중이거나 테스트가 실패하면 `develop`에만 푸시한다. `WIP` 상태는 `main`에 올리지 않는다.
3. 앱 파일(`index.html`, `styles.css`, `js/`)을 바꿨으면 배포 전에 `sw.js` 캐시 버전을 올린다. js를 바꿨으면 그 파일을 부르는 곳의 `?v=`도 모두 올리고 `node tools/preload.mjs`를 실행한다.
4. 푸시가 거절되면 강제로 밀지 않는다. `main`에만 있는 커밋을 먼저 합치고 다시 테스트한다.
5. 배포 후 Cloudflare 배포 결과를 확인하고, 확인하지 못했으면 그렇게 알린다.
