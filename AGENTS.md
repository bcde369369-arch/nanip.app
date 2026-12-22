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
