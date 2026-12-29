# connect-web (LYNCON website)

Next.js 16, Tailwind v4, pnpm. **This repository is public**: no secrets, internal notes or design files.

## Redesign in progress
- Before any redesign work, read `docs/redesign/HANDOFF.md` in the `iscedcs/connect-nest` repository (private).
- Redesign pull requests target the **`redesign`** branch, never `main`. `main` is test, `release` is live.
- Accent `#38BDF8` with `#04131C` text; paid and success states stay green.

## Checks
- `npx tsc --noEmit` and `pnpm build`. `pnpm lint` is currently broken and there are no tests.
- `pnpm dev` runs on port 3154.
