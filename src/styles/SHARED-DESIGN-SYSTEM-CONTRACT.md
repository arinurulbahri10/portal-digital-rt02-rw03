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


## Initial foundation inventory (PR #84)

This inventory is based on the current shared token declarations in `design-tokens.css` and the ownership notes in `README.md`. It is a scope guide, not permission to replace existing literals globally.

### Already represented by shared tokens

- Font family and base text sizes (page title, section title, body, caption, micro).
- Heading/content spacing and selected page rhythm values.
- Action, control, content, and cash-feature radii.
- Heading, navigation, card, action, table, and detail icon sizes.
- Heading icon background/color/box and stroke widths.
- Core brand and semantic colors for navy, blue, income, expense, warning, text, and muted text.
- Content border color.

### Potential gaps to validate before adding tokens

| Area | Current assessment | Next action |
|---|---|---|
| Surface/background roles | Root background exists in foundation CSS; a complete semantic surface scale is not established in the shared token list | Inspect repeated active values and propose only semantic roles used across multiple pages |
| Border roles | One shared content-border token exists | Check whether repeated subtle/strong border roles are genuinely shared |
| Elevation/shadows | No shared elevation scale is declared in the inspected token file | Check repeated shadow patterns and preserve page-specific elevation where intentional |
| Control dimensions | Radius and icon sizes exist; shared heights/paddings are not comprehensively represented | Inventory buttons, inputs, and common controls before proposing tokens |
| Typography weights/line heights | Several component rules define these locally | Identify truly repeated type roles before centralizing |
| Breakpoint contract | Breakpoints remain in layout stylesheets, not in CSS custom properties | Document breakpoint ownership; do not force CSS variables into media-query conditions |
| Layer/z-index roles | Shell stacking has dedicated CSS rules and tablet drawer work | Inventory stacking contexts before introducing semantic layer constants |

### Safe next implementation sequence

1. Confirm repeated values and selector ownership in representative shared components.
2. Propose a minimal semantic token set only for proven cross-page patterns.
3. Add tokens without changing computed appearance.
4. Migrate a small, representative set of shared component rules.
5. Run style audit and production build, then visually compare Mobile, Tablet, and Desktop previews.
6. Expand only after the first slice is verified.

No token values are added or changed by this inventory section.

### Evidence from active component stylesheets

A focused value-frequency check was performed on the active legacy stylesheet and representative page stylesheets (payment-layout.css, reports-layout.css, settings-layout.css, cash-layout.css, mobile-layout.css, desktop-layout.css, shell-layout.css, and billing-types.css). Repetition is treated as a candidate signal only; selector meaning and viewport ownership still determine whether a value is shared.

| Observed pattern | Evidence | Decision |
|---|---|---|
| Compact control height: 42px | Repeated in payment filters/fields, report actions, settings fields, and legacy form/filter rules | Strong candidate for a semantic compact-control height token; verify remaining usages before migration |
| Standard form control height: 46px | Used by billing type form controls and actions | Keep separate from compact 42px; do not collapse distinct control sizes |
| Control radius: 10px | Repeated across payment controls, billing controls, and legacy form/filter rules; an existing --portal-radius-control: 10px already represents this role | Existing token is sufficient; no new radius token |
| Border color: #CBD5E1 / close variants | Appears in several form and filter controls, alongside other page-specific border shades | Candidate only after confirming semantic equivalence; do not normalize all pale borders |
| Shadows | Several repeated exact shadow values exist in legacy CSS, but many are component-specific and several rules intentionally use no shadow | No shared elevation token yet; require selector/component ownership review |
| Radii: 9–16px and beyond | Many repeated values across unrelated cards, controls, dialogs, and icons | Frequency alone is insufficient; preserve existing page/component roles |

### Recommended next implementation slice

The first low-risk code slice should be limited to a compact control height token if a final usage review confirms that the 42px rules represent the same compact input/select/filter-control role. Keep 46px form controls separate. Reuse the existing --portal-radius-control token rather than introducing another radius alias.

This remains an implementation recommendation, not a CSS change in PR #84. Any actual token addition and selector migration should be isolated in the next implementation PR, preserve computed dimensions, and pass npm run audit:styles, npm run build, plus visual comparison across the viewport matrix.


## PR #86 — Focused Design System gap review (after PR #85)

Status: inventory-only; no runtime or visual changes are included in this step.
Baseline: `main` after PR #85. This section updates the earlier candidate list rather than repeating the PR #84 audit.

### Closed item from the earlier inventory

- **Compact control height (42px): resolved for the first verified slice.** PR #85 introduced `--portal-control-height-compact: 42px` and applied it to the selected Payment and Settings input/select controls.
- **46px controls remain a distinct size.** They are still used in other form/action contexts and must not be normalized to 42px.
- **Control radius:** `--portal-radius-control: 10px` remains the existing shared token; no alias is needed.

### Current gap findings

| Area | Current evidence | Decision for this step | Follow-up condition |
|---|---|---|---|
| Surface/background roles | Shared tokens do not yet define a complete semantic surface scale. Page styles contain white, pale-blue, pale-neutral, and status surfaces, including gradients. | Keep current values; do not create a generic surface token from color frequency alone. | Add semantic surface roles only after confirming the same meaning and state across at least two shared components/pages. |
| Border roles | `--portal-border-content` exists, while form, table, divider, and status borders use several nearby but non-identical values. | Existing content-border token stays; no broad border normalization. | Map border purpose (content, control, subtle divider, focus, status) to actual shared component usage before adding tokens. |
| Elevation/shadows | Shadows occur in shell, dialogs, cards, and page-specific elements with different blur, opacity, and interaction intent. | No shared elevation scale is justified yet. | Revisit only if the same elevation role is repeated by shared components and computed appearance can be preserved. |
| Typography weights/line heights | Shared master heading typography is centralized, but local page/component rules still define weights and line heights. Values vary by hierarchy and density. | Do not centralize raw numeric values by frequency. | Identify stable semantic text roles (page title, section title, body, metadata, action) and compare markup usage before introducing tokens. |
| Control dimensions | The 42px compact token now exists; 46px and smaller specialized controls remain in use. | Treat dimensions as role-specific; PR #85's token is not a universal control height. | Inventory shared button/input/select variants and document their intended size roles before migrating more selectors. |
| Layering/z-index | Shell, dialog, and loading surfaces use explicit stacking values; ownership spans separate UI layers. | Do not introduce a global z-index scale from isolated values. | Map stacking contexts and overlay relationships (sidebar, drawer/scrim, popover, dialog, loading) before defining semantic layer tokens. |
| Breakpoints | Responsive rules remain in layout stylesheets and page-owned styles. | Keep breakpoints in layout ownership; CSS custom properties are not a substitute for media-query constants. | Document breakpoint usage and exceptions when a layout change touches the relevant viewport range. |

### Shared-component inventory and extraction gates

| Candidate | Existing evidence | Decision |
|---|---|---|
| Page heading | `PageHeading` is used by Payment, Cash, Reports and Settings-related pages; specialized heading markup remains on Data Keluarga and Iuran & Tagihan. | Existing shared heading foundation is valid. Do not force specialized page structures into one component without behavior/markup review. |
| Lucide icon treatment | `icons.css` centralizes base sizing, role-based sizes, stroke, and master heading icon treatment. | Already centralized; no duplicate icon primitive or token. |
| Feedback dialogs | `feedback-state.css` owns NoticeToast/ActionDialogs feedback surfaces and reduced-motion handling. | Existing shared ownership; no new dialog system. |
| Form controls | Similar controls appear in payment, settings, billing, and legacy styles, but dimensions and visual states differ. | Candidate for a later shared component only after JSX/TSX usage, validation/error/disabled states, and keyboard behavior are mapped. |
| Summary cards | Similar card shapes appear across Dashboard, Buku Kas, Iuran, and reports, but content density and responsive composition differ. | Do not unify by appearance alone. First separate shared visual primitive from page-specific composition. |
| Buttons/actions | Shared icon sizing exists, but button classes include primary, secondary, text, danger, compact, and page-owned variants. | No blanket button extraction; preserve semantic variants and page-specific exceptions. |

### Next implementation slice

PR #86 closes as a focused inventory update. It does not add speculative tokens or refactor components. The next code change should be selected from evidence in a separate, narrowly scoped PR:

1. Map repeated form-control variants and their JSX/TSX call sites.
2. Confirm whether a shared control primitive can preserve current 42px, 46px, and specialized sizes and all interaction states.
3. If confirmed, implement one representative shared-control slice with unchanged computed appearance.
4. Run `npm run audit:styles`, `npm run build`, and visual checks across the existing viewport matrix.

### Explicit non-goals

- No Tailwind CSS V4 migration.
- No global CSS value replacement or removal of legacy rules.
- No redesign, color change, spacing change, or layout change.
- No database, Supabase, RLS, authentication, billing, or payment changes.
- No re-audit of the completed PR #80–#85 scopes unless new code changes create new evidence.


### Form-control call-site evidence (PR #86 follow-through)

A representative JSX/TSX call-site sample was inspected to distinguish genuinely repeated native controls from controls with different semantics. This is a focused sample for the next slice, not a claim that every form in the repository has been inventoried.

| Component / area | Observed controls | Distinguishing behavior or context | Extraction decision |
|---|---|---|---|
| `CashEntryForm` | select, number, date, text input | Required transaction fields and a compact single-column/paired form | Candidate consumer of shared field primitives; keep field semantics native |
| `BillingPeriodForm` | date, select, read-only text, number, add/remove buttons | Dynamic fee rows, recipient selection, required fields, read-only generated code | Do not wrap the whole form; evaluate only the common field shell |
| `FamilyFormPanel` | text, numeric, telephone, select | Icon-leading controls, numeric sanitization, autocomplete and inputMode | Icon-leading family control is a distinct variant; preserve input attributes |
| `PaymentEntryPanel` | select, number, date, text, custom picker trigger | Per-bill amount constraints, payment method selection, custom family picker and confirmation flow | Keep custom picker and payment-specific amount behavior outside a generic primitive |
| `RtIdentitySettingsPanel` | text inputs and submit action | Mostly standard text fields with page-specific grouping | Potential consumer after class/selector ownership is confirmed |
| `SettingsProfilePanel` | text input and submit action | Profile-specific maxLength, placeholder and saving/disabled state | Potential consumer; preserve disabled/loading behavior |
| `ExceptionForm` | select, number, date, text | Date range constraints and exception-specific numeric rules | Potential consumer for base field styling only |
| `AdminAccountsPanel` | text, email, password, search input | Sensitive password field, email validation, search toolbar and busy state | Keep semantic types and validation; do not unify search toolbar with form fields |
| `LoginPage` | password input and submit button | Form-level invalid capture, validation-attempted state and authentication flow | No extraction of login behavior; only consider shared visual field class if identical |
| `PaymentHistoryToolbar` / `BillingListToolbar` | search input and filter selects | Toolbar filtering, labels and page-specific search behavior | Treat as filter controls, not automatically equivalent to data-entry fields |

#### Conclusions

1. There is repeated use of native `input` and `select` elements, but the JSX confirms meaningful semantic differences: date constraints, numeric limits, telephone/email/password types, read-only values, icon-leading fields, search/filter roles, custom picker triggers, and async disabled states.
2. The safest next extraction is **not** a replacement React input component. First centralize only a shared visual field wrapper/class contract for the standard input/select appearance, while retaining native elements, attributes, validation, labels, and event handling at each call site.
3. Keep at least these variants separate: standard form field, icon-leading family field, toolbar search/filter, custom picker trigger, read-only/generated field, and specialized payment amount field.
4. Before implementation, inspect the exact CSS selectors and import ownership for these call sites. The sampled JSX alone does not prove that their computed dimensions, focus states, or responsive behavior are identical.
5. No control markup, CSS selector, token value, validation behavior, or business logic is changed by this follow-through.

### Updated next implementation gate

The next implementation PR may proceed only after the candidate shared field styles are traced to their active CSS definitions and compared for height, padding, border, radius, typography, focus, disabled, and error states. Implement one low-risk standard input/select slice first; leave the variants listed above untouched unless separately proven equivalent. Then run the style audit and production build, and compare the same representative pages at mobile, tablet, and desktop widths.

## PR #87 — Shared form-control border token

Status: first implementation slice; semantic token only.
Baseline: `main` after PR #86.

- Added `--portal-border-control: #cbd5e1` to the shared token layer.
- Replaced the exact matching control-border color in shared data-form, payment-form, cash-entry-form, and settings-form selectors with the token.
- The token is limited to form-control borders. Content cards, tables, filter/search controls, and status surfaces retain their own border declarations.
- Existing border widths, radii, heights (including 42px, 43px, 44px, and 46px variants), padding, typography, focus rings, and responsive overrides remain unchanged.
- Native input/select elements and their validation, attributes, labels, keyboard behavior, and event handlers remain untouched. No generic React input wrapper is introduced.
- No CSS import order changes, no legacy selector deletion, and no Tailwind V4 migration.

Acceptance: run `npm run audit:styles` and `npm run build`; compare representative form pages at mobile, tablet, and desktop widths. Controls with a different semantic border role must not consume this token.
