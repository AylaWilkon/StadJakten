# StädJakten

A gamified cleaning/chores game for a parent's young kids, delivered as a PWA for phones/tablets.

## Game design

`docs/SPELDESIGN.md` (Swedish) is the source of truth for game rules, data model and milestones (M1–M6). Read it before implementing game features, and update it when a design decision changes.

## Stack

React + TypeScript + Vite, vite-plugin-pwa, Vitest + Testing Library (jsdom). Linting with oxlint, formatting with Prettier.

## Commands

- `npm run dev` – dev server
- `npm run build` – typecheck (`tsc -b`) and production build
- `npm run lint` – oxlint
- `npm test` – run tests once (`npm run test:watch` for watch mode)
- `npm run format` – Prettier

## Conventions

- Features live in `src/features/<feature>`.
- Shared UI components in `src/components`.
- Helpers and storage code in `src/lib`.
- All UI text is in Swedish.
- Target users are young kids: big tap targets, simple words, lots of positive feedback.
- Data is stored locally (localStorage/IndexedDB) for now. No backend.
  Everything is one JSON blob under the localStorage key `stadjakten`, versioned
  (`STORAGE_VERSION` in `src/lib/storage/persist.ts`). Bump the version and add a
  migration whenever the saved shape changes, so families keep their progress.
- No emojis in the kid UI: use the game's own SVG icons.
- All characters and art are original. Don't copy characters or looks from existing games.
- Never put real children's names in code, tests, docs or audio. Use made-up names in tests.

## Voice

- The narrator is the only voice; monsters never talk (they make sounds). Lines live in
  `src/lib/voice/lines.ts` and are a reading aid: nothing is spoken until the child taps
  listen.
- The voice must be **playful and fun**: short punchy lines, sound words, exclamations,
  humour. Calm, "natural" audiobook narration was tried many times and rejected – it bores
  the kids. Loud, shrill delivery was also rejected (it hurt the ears).
- Clips are made with ElevenLabs (`eleven_v4`, voice `pPdl9cQBQq4p6mRkZy2Z`), one take per
  line. How to record and install new clips: `tools/voice/README.md`. Changing a line's text
  means recording its clip again.
- Recording costs credits: estimate first, agree on a small sample before generating many
  clips, and keep the scope small. Quiz and math texts stay on the device voice.

## Running and hosting

- The PWA (install button, offline) needs https. On plain http over a home network the
  game works, but can't be installed and has no `crypto.randomUUID` (see `src/lib/id.ts`).
- Any static host that serves the site from the domain root works (Cloudflare Pages,
  Netlify, Vercel): `npm run build` produces `dist/`. Paths such as `/icon.svg` and
  `/voice/...` assume the root, so a sub-path host (a GitHub Pages project site) needs
  Vite's `base` and those paths changed.
