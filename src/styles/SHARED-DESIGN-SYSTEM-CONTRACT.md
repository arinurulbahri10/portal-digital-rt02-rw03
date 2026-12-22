# Shared Design System Contract

Status: PR #84 — first controlled step after the UI architecture refactor.
Base: `main` after PR #83.
Scope: document and protect the existing shared foundation before introducing or changing visual primitives.

## Goal

Keep one shared visual language across the portal while allowing Mobile and Desktop to own their respective layout composition. Shared tokens and components must not become viewport-specific; responsive layout must not redefine shared visual primitives.

## Existing foundation (verified on main)

The shared foundation already exists. PR #84 must extend it deliberately rather than create a second token system.

| Concern | Current owner | Existing responsibility |
|---|---|---|
| Design tokens | `src/styles/design-tokens.css` | `--portal-*` font, spacing, radius, border, icon, and semantic color variables |
| Typography | `src/styles/typography.css` | Font family application, master page-heading scale and shared text rules |
| Icon rules | `src/styles/icons.css` | Lucide sizing, stroke weight, and shared heading icon treatment |
| Global foundation | `src/styles/foundation.css` | Root defaults, box sizing, body baseline, inherited form font |
| Shared component styles | Existing shared selectors in the stylesheet layers | Common visual primitives; ownership must be verified before extraction |
| Mobile composition | `src/styles/mobile-layout.css` and page-owned mobile files | Phone-specific arrangement and spacing |
| Desktop/tablet composition | `src/styles/desktop-layout.css` and page-owned layout files | Desktop/tablet-specific arrangement |

## Design-system boundaries

### Shared layer owns

- Semantic color roles and existing brand palette values.
- Font family, type scale, weights, and line-height primitives.
- Icon size and stroke primitives.
- Shared spacing, radius, border, and elevation tokens.
- Reusable component appearance only when the component is genuinely shared by multiple pages.

### Mobile layer owns

- Mobile navigation composition and safe-area behavior.
- Mobile page padding, card arrangement, compact density, and table adaptation.
- Mobile-only visibility and breakpoint behavior.

### Desktop/tablet layer owns

- Sidebar and desktop shell geometry.
- Content width, grid composition, table presentation, and desktop spacing.
- Tablet-specific transitions and drawer behavior.

### Page layer owns

- Page-specific structure, content density, and one-off component arrangements.
- A page may consume shared tokens but must not redefine global tokens to solve a local layout issue.

## Change rules

1. Do not create parallel token names for values already represented by an existing `--portal-*` token.
2. Do not change existing token values or component appearance in this contract-only step.
3. Do not replace hard-coded CSS values globally without checking the selector's visual context, cascade order, and viewport behavior.
4. Add a token only when it represents a repeated semantic decision, not merely because a literal value appears more than once.
5. Prefer semantic names (for example, role-based text, surface, border, and status tokens) over names tied to one page or viewport.
6. Shared component extraction requires evidence of repeated markup/behavior and selector ownership. Similar-looking elements are not automatically the same component.
7. Keep Mobile and Desktop layout rules separate while consuming the same shared tokens.
8. Preserve the intentional CSS import order in `src/main.tsx`.
9. Run `npm run audit:styles` and `npm run build` for code changes. Structural checks do not replace manual visual validation.
10. Do not change database, Supabase, RLS, authentication, billing, payment, or other business logic as part of this design-system work.

## Validation matrix for subsequent implementation PRs

| Viewport | Required check |
|---|---|
| 320–380px | No horizontal overflow; compact mobile layout remains usable |
| 381–600px | Mobile navigation, headings, cards, forms, and tables remain consistent |
| 601–760px | Tablet drawer transition, scrim stacking, and intermediate page composition |
| 761–1100px | Desktop shell and compact desktop/tablet grids |
| 1101px and above | Wide desktop content width, grid balance, and table readability |

For each visual change, compare representative pages (Dashboard, Pembayaran, Buku Kas, Data Warga, and Laporan) against the approved appearance. Record any intentional exception instead of silently widening a global selector.

## PR #84 acceptance criteria

- This contract is added and linked from the styles README.
- No existing CSS token values, markup, layout, or runtime behavior are changed.
- The current shared foundation is explicitly recognized; no duplicate Design System is introduced.
- The PR remains separate from Tailwind CSS V4 migration.
- The next implementation step can use this contract to inventory gaps and add only justified shared tokens/components.
