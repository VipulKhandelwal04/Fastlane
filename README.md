# Northwind Internal

Front-end for the Northwind Internal / vendor-onboarding product, converted from the
Google Stitch project **"Markdown Screen Curator"** into a real Vite + React + TS + Tailwind app.

## Why this exists
Stitch generates throwaway prototype HTML (one standalone file per screen, Tailwind CDN,
inlined token config, hardcoded data). This project turns those screens into maintainable,
data-driven React components governed by a single shared design system.

## Design system
`tailwind.config.js` holds the **Northwind Operational Clarity** tokens (colors, type roles,
spacing, radii), extracted once from Stitch and reused by every screen. Never re-inline tokens
per screen — add to the config instead.

## Structure
```
src/
  components/Icon.tsx        # shared Material Symbols icon
  screens/                   # one file per converted screen
  router.tsx                 # screen registry (drives router + gallery)
  main.tsx
```

## Converting a new Stitch screen
1. `get_screen` via the Stitch MCP → download its HTML + screenshot.
2. Rebuild as a typed, data-driven component under `src/screens`, using only design-system classes.
3. Match it against the screenshot, then register it in `src/router.tsx`.

## Run
```bash
npm install
npm run dev        # gallery at /
npm run typecheck  # tsc
npm run build      # production build
```

## Portal launcher (`/`)
The home page is the portal launcher, not a flat screen index. It shows **one entry card** that
starts the guided flow (`ONBOARDING_FLOW[0]` = `/invitation`); screens that live inside the spine
are filtered out of the card grid automatically (Gallery reads `ONBOARDING_FLOW`), so re-ordering
the flow keeps the launcher in sync. What remains as cards are the supporting / fallback screens:
onboarding error states, supplier-portal branches, the internal staff app, terminal/error states,
and email templates.

## Status
All 57 screens from the Stitch "Markdown Screen Curator" project have been converted, registered,
and visually verified. The three Bank Confirmation Status variants (success/checking/timeout) are
served by one component via its `status` prop. Production build: clean (tsc strict + vite).

## Onboarding portal flow (the linear spine)
`src/data/flow.ts` holds `ONBOARDING_FLOW` — the single ordered source of truth for the
supplier onboarding journey, with `nextPath()` / `prevPath()` helpers:

  `/invitation` → `/create-account` → company → categories → documents → banking →
  `/bank-status` → signatories → review → submitting → confirmation → `/supplier-dashboard`

Entry is the invitation; bank-status is an inline verification interstitial between Banking and
Signatories. **No screen hardcodes its own next/prev target** — every one derives it from this
config: `StepFooter` (the 6 form steps) reads `nextPath`/`prevPath` by current route, and the
non-form screens (Invitation, Create Account, Bank Confirmation, Confirmation) call the
`useFlowNav()` hook; Submitting auto-advances via `nextPath(pathname)`. Re-order or insert a step
by editing the array alone and the whole flow follows.

`src/data/onboarding.ts` (`ONBOARDING_STEPS`) is separate — it drives only the 6-step form
progress Stepper, not the full navigational spine.

### In-flow validation (fallback folded into the step)
The former standalone "Validation Errors" screen was **merged into the Company step**. Company now
holds its own form state, validates required fields (legal name, PAN = 10 chars, GSTIN, country,
address), and gates advancing via `StepFooter`'s `onBeforeContinue` prop: on failure it surfaces an
animated (`animate-shake`) summary banner + inline field errors **on the same screen** and blocks
navigation; errors clear live as fields are fixed. A **Country of registration** select was added
here. The separate `/onboarding/validation-errors` route/screen has been deleted.

**Banking → Bank Confirmation is authentication-driven.** Once a valid account number is entered the
account-holder field unlocks; entering the name triggers an inline verification (`Verifying…` →
`Verified`), after which the step auto-transitions to `/bank-status`. `StepFooter`'s
`onBeforeContinue` also gates a manual Continue until verification succeeds.

**Documents folds in the former "Document Resubmission" screen.** Each document row reflects its own
state — `uploaded` (green success chip), `rejected` (red "Needs replacing" + reason + an inline
re-upload dropzone against that row), or an empty required/optional dropzone. The standalone
`/document-resubmission` route/screen has been deleted. (This step is display-only — it does not yet
gate Continue on rejected docs; that's an easy add via `onBeforeContinue` if wanted.)

## Shared component library (`src/components/`)
Button, Card, Badge, Field, TextField, SelectField, TextAreaField, AiCard, Icon, SideNav, TopNav,
Stepper, StepFooter, plus shells (AppShell, PortalShell, CenteredShell). Navigation config lives
in `src/data/nav.ts`; onboarding step order in `src/data/onboarding.ts`.

## Known follow-ups (non-blocking)
- `Card` `accent` keyline is hardcoded to `primary-container`; a tone-able accent would remove a
  workaround in Invitations Management stat tiles.
- `TextField`/`SelectField`/`TextAreaField` `label` is typed `string`; widening to `ReactNode`
  would let required-asterisks and lock icons live in the label instead of the text.
- `TextField` has no hidden-label or leading-icon option (inline search bars work around this).
