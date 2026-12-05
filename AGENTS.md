<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AdımAdım — project rules for every agent

AdımAdım is an ADHD-friendly homework assistant for Turkish primary-school children (grades 1–4): a parent photographs a worksheet, Gemini splits it into small single cards, and the child solves them on paper with a calm voice companion. Product plan: `docs/PLAN.md`. Design: `docs/design/` (tokens, screens, assets).

## Stack
Next.js 16 (App Router, TypeScript, `src/`), Tailwind CSS 4, `motion` for animation, `zod` for validation, `@google/genai` on Vertex AI (ADC auth, settings in `.env.local`; see `.env.example`), Vitest + Testing Library (jsdom).

## Commands (run once, never watch mode or a dev server)
- `npx vitest run` — tests
- `npm run typecheck` — `next typegen && tsc --noEmit`
- `npm run lint` — `eslint src tests`
- `npm run build` — production build

## Binding product rules
1. The AI never gives the answer. Hints 1 and 2 must not contain the correct value; code enforces this, tests prove it.
2. Every model output is validated with the zod schema. Invalid → one retry → a clear child-friendly error. Never invent content (fail closed).
3. No medical claims: never say the app diagnoses or treats ADHD.
4. Photos are not stored on the server; session data stays on the device (localStorage).
5. Demo mode (`DEMO_MODE=true`) must run the full flow without network, using fixtures.
6. UI text is Turkish, written for 7–10 year olds. Reading text uses the Andika font, headings Baloo 2, UI Nunito.
7. Calm by default: no motion while the child reads or solves; animation only on transitions and rewards; respect `prefers-reduced-motion` and the Odak (ADHD) mode.

## Working rules
- Stay inside the files your brief lists. Do not edit `package.json` or install packages unless the brief says so.
- Add or update tests for every behaviour you change, including at least two negative cases.
- Never commit secrets, `.env.local`, or anything under `fixtures-foto/`.
