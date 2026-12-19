# UI Layout Architecture

## Objective

Maintain one shared visual Design System while isolating desktop and mobile layout rules. This document records the migration contract for the UI architecture refactor.

## Baseline

- Base branch: `main`
- Baseline commit: `361cc808a21fddf43a0889bf766586fc08a71b64`
- Primary legacy stylesheet: `src/index.css` (583,279 bytes at baseline)
- Existing shared stylesheets:
  - `src/styles/design-tokens.css`
  - `src/styles/typography.css`
  - `src/styles/icons.css`
- Existing page stylesheets:
  - `src/styles/dashboard.css`
  - `src/styles/billing-period-form.css`
- Current CSS entry points are imported from `src/main.tsx`, with `src/index.css` loaded before the additional style files.

## Target ownership

### Shared Design System

Owns visual primitives and tokens that must remain consistent on every viewport:
- color and semantic color tokens
- font family and typography scale
- icon scale and stroke rules
- shared button primitives
- shared card primitives
- shared borders, radii, and elevation tokens

### Desktop layout

Owns desktop-only composition:
- desktop navigation and shell geometry
- desktop content width and spacing
- desktop card grids and dimensions
- desktop table presentation
- desktop-specific page composition

### Mobile layout

Owns phone-specific composition:
- mobile navigation and shell geometry
- mobile content padding and spacing
- mobile card grids and dimensions
- responsive table-to-card presentation
- mobile-specific page composition and safe-area handling

### Page styles

Own only page-specific structures and behavior. Page styles may use shared Design System tokens and may provide separate desktop/mobile composition where needed, but must not redefine global visual primitives.

## Migration safety rules

1. Preserve the approved current appearance unless a separately approved visual change is required.
2. Do not delete or archive a selector until its static and dynamic usage has been checked across TSX/JSX, conditional class construction, pseudo states, and viewport variants.
3. Do not change application logic, data flow, authentication, Supabase, database, RLS, or production configuration.
4. Keep CSS cascade and import-order behavior explicit. Do not reorder imports without before/after visual validation.
5. Move rules in small, reviewable batches. A moved rule must have one clear owner.
6. Keep a rollback path until the new owner is verified in desktop, tablet, and mobile previews.
7. Do not merge any PR without Bahri's explicit approval.

## Planned stages

1. Inventory selectors, media queries, imports, component usage, and cascade dependencies.
2. Establish shared Design System ownership without changing rendered appearance.
3. Isolate desktop and mobile layout ownership.
4. Migrate legacy rules incrementally after usage verification.
5. Validate build and compare representative pages at phone, tablet, and desktop widths.

## Initial audit notes

- `src/index.css` remains the dominant source of layout and responsive rules.
- Existing design tokens, typography, and icon styles are already separated, but are not yet the complete source of truth for all shared primitives.
- `src/styles/typography.css` contains both shared heading rules and viewport-specific composition adjustments; these need classification before moving.
- `src/styles/icons.css` contains shared icon rules as well as viewport-specific sizing adjustments; these need classification before moving.
- The legacy stylesheet includes many mobile-specific card/table/navigation rules and desktop defaults. These must be mapped before extraction.
- Existing `src/styles/README.md` documents the legacy CSS safety requirement and must remain consistent with this architecture.

## Completion criteria

- Shared visual primitives have one documented owner.
- Desktop and mobile layout rules can be adjusted independently.
- No unverified legacy selector is deleted.
- Existing approved UI remains visually equivalent.
- Build passes and representative viewport checks are recorded in the PR.
