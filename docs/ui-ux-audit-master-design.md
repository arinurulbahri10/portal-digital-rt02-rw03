# Audit UI/UX — Master Design A

Status: UI implementation in progress — isolated branch  
Base: `main` at `444a2d65d4c0c4373d533f4c094b4a463e9901b3`  
Branch: `audit/uiux-master-design`

## Guardrails

- Frontend presentation only.
- Do not modify database schema, data, migrations, Supabase policies, RLS, authentication, or transaction/business logic.
- Do not commit to `main`, merge pull requests, or deploy.
- Keep this work isolated from the existing draft PR #59 (`chore/global-typography-icon-system`).
- Any future code changes must be reviewed as a diff and validated before the user approves merge/deploy.

## User-approved visual direction

Use the existing Data Keluarga page heading as the master reference:
- compact horizontal heading;
- 42px soft-blue icon container with centered blue Lucide icon;
- consistent title and description hierarchy;
- no gradients added to page headers;
- retain the existing blue accent and established brand colors;
- preserve page content, interactions, permissions, and responsive behavior.

## Audit findings

### 1. Page heading implementations are fragmented

The current `src/App.tsx` uses several heading patterns:
- Data Keluarga: custom `family-page-heading` markup.
- Iuran & Tagihan: custom `billing-page-heading` markup.
- Laporan: custom `report-page-heading` markup.
- Pembayaran, Buku Kas, Pengecualian Iuran, Profil Akun, Peran & Akses, and Pengaturan: shared `PageHeading` component.
- Dashboard: separate welcome/summary composition.

This fragmentation makes small changes drift across pages. The next implementation step should converge eligible page headings on one shared component while retaining Dashboard's distinct welcome content and any page-specific actions/toolbar slots.

### 2. Shared heading dimensions are not fully centralized

The current heading styles repeat title, description, icon-box, spacing, and mobile overrides across several selectors. Some JSX icon sizes differ (20px, 22px, and 25px), while CSS also applies shared SVG sizing. Define one source of truth for heading icon size, container dimensions, title typography, description typography, and spacing.

### 3. Global typography and icon work is already in draft PR #59

PR #59 (`chore/global-typography-icon-system`) is open as a draft and targets `main`. It introduces design tokens and shared typography/icon CSS. It has not been merged. This audit branch intentionally starts from `main` and does not depend on or alter PR #59. Before implementation, compare the two diffs and avoid duplicating or conflicting token definitions.

### 4. CSS maintenance risk

`src/index.css` is approximately 12,700 lines and contains multiple appended page-specific and responsive overrides. Static selector searches cannot safely establish that legacy rules are unused because of dynamic class composition and responsive states. Do not delete or archive selectors based only on text search. First map ownership, confirm references in JSX, inspect cascade order, and run visual/build checks.

## Implementation progress

- Extended the shared `PageHeading` component with optional icon sizing, CSS class hooks, and an actions slot.
- Migrated Data Keluarga, Iuran & Tagihan, and Laporan to the shared heading while retaining their existing toolbar controls and event handlers.
- Pembayaran, Buku Kas, Pengecualian Iuran, Profil Akun, Peran & Akses, and Pengaturan already use the shared component.
- Dashboard remains a separate welcome/summary composition by design.
- Legacy heading CSS has not been broadly deleted or archived; cleanup remains pending reference and responsive-state verification.
- Corrected the report heading's mobile selector to target the new `page-standard-main` wrapper; action-bearing shared headings now stack cleanly on narrow screens while retaining their controls.
- Unified the app root and form/control font family to the approved Plus Jakarta Sans. Existing per-module font sizes, weights, control heights, spacing, and responsive sizing were deliberately preserved.
- Static source review confirms the shared heading is used by the expected modules; the Data Keluarga toolbar, report period selector, and PDF action remain wired to their existing handlers.
- Build validation was attempted, but the execution environment could not resolve `github.com`, so the repository could not be cloned and `npm run build` was not run. Visual regression checks still require a browser/device review. The current CI workflow does not run on this isolated branch push.

## Component consistency audit

- Typography: one app-wide font family is now enforced (Plus Jakarta Sans); module-specific size and weight scales remain unchanged pending visual review.
- Cards: summary-card implementations have different component-specific dimensions and compact mobile overrides. Do not force a single card height or padding before reviewing each module in-browser.
- Tables: shared `renderTable` wrapper exists, but table cell sizing and mobile equivalents are still specialized by module. Keep horizontal scrolling and mobile record cards intact.
- Buttons and forms: button variants and form fields have several scoped height/size rules, including iOS 16px input text to prevent Safari zoom. Do not globally change these dimensions without device validation.
- Icons: sizes are intentionally contextual rather than forced to one global value (dashboard stat icons, payment summary icons, and the Buku Kas balance icon serve different visual roles). Preserve their existing module-specific sizes until the mobile and desktop screenshots are reviewed together.
- CSS cascade: repeated selectors and late overrides remain a maintenance risk; cleanup is deferred until active references and visual regressions are verified. The latest typography override is deliberately scoped to `#root` and form controls so it supersedes the older SF Pro declaration without changing dimensions.

## Page-by-page review checklist

- [ ] Dashboard
- [ ] Data Keluarga
- [ ] Iuran & Tagihan
- [ ] Pembayaran
- [ ] Buku Kas
- [ ] Laporan
- [ ] Pengecualian Iuran
- [ ] Kategori Kas
- [ ] Profil Akun
- [ ] Peran & Akses
- [ ] Pengaturan
- [ ] Mobile navigation and Lainnya

For each page, review:
1. Heading/icon/title/description alignment.
2. Page top spacing and content width.
3. Card radius, border, shadow, and internal padding.
4. Search, filter, tabs, and action button dimensions.
5. Table typography, row density, and mobile card equivalent.
6. Form labels, input heights, validation, and action placement.
7. Empty, loading, error, and success states.
8. Mobile overflow, touch targets, and sticky/fixed navigation.

## Proposed implementation sequence

1. Capture the current baseline and record any existing visual regressions.
2. Establish shared design tokens for typography, icon scale, spacing, radius, borders, and semantic colors without changing the brand palette.
3. Extend the shared `PageHeading` API only as needed for optional actions/toolbar content; keep the simple default compact heading.
4. Migrate page-specific headings to the shared component in small groups, preserving all content and event handlers.
5. Standardize cards, tables, forms, filters, and buttons using scoped styles; avoid broad global selectors with unintended side effects.
6. Inventory CSS selectors and cascade ownership; move only verified active rules into focused files and archive only proven-unused rules.
7. Run build/lint/tests available in the repository and review mobile/desktop screenshots before proposing a PR for approval.

## Not in scope

- Database, SQL, schema, migrations, RLS, policies, triggers, RPCs, or Supabase configuration.
- Authentication or role/permission changes.
- Financial calculations, billing, payment, cashbook, reporting, or import/export logic.
- Main-branch changes, merge, production deployment, or hosting changes.


## CSS cascade review — 12 December 2026

### Inventory
- `src/index.css` currently contains approximately 486 KB of CSS and roughly 4,296 parsed rule blocks.
- A selector-frequency scan shows repeated selectors across the file. High-frequency examples include `.content`, `.mobile-bottom-nav`, `.topbar`, `.billing-summary-card`, `.cash-mini-stat`, and `.payment-overview-card`.
- Repetition alone is not evidence of dead CSS. Several repeated blocks are scoped to distinct breakpoints (including narrow iPhone widths) and deliberately override layout, spacing, and card density.

### Examples reviewed
- `.payment-overview-card`: base desktop presentation plus multiple mobile and narrow-screen overrides. Some later rules use `!important` to preserve compact three-column cards. Do not consolidate until cascade order and screenshots at each breakpoint are verified.
- `.billing-summary-card`: distinct desktop, two-column mobile, and compact four-column mobile treatments. The visual structures are not interchangeable.
- `.cash-mini-stat`: changes grid structure at smaller widths; later rules refine icon/text columns. Preserve until tested on actual narrow devices.
- `.content`: multiple breakpoint-specific padding and safe-area adjustments. These are not duplicate declarations in the functional sense.
- `:root`: several historical theme/token blocks exist. The final active cascade must be evaluated before removing any earlier declarations.

### Safe conclusion
- No CSS selectors were deleted or consolidated in this pass.
- No component markup, data flow, event handlers, database, or Supabase configuration was changed.
- A selector-frequency scan cannot establish whether a selector is unused because React can compose class names dynamically and some styles may target third-party or state-generated markup.
- Next safe step: build a selector inventory against JSX/TSX usage, account for dynamically composed class names, inspect media-query context and final winning declarations, then propose a small candidate list for visual verification before any deletion.
- Build and device-level visual regression remain pending; do not describe the CSS as fully cleaned or verified.


### JSX/CSS selector cross-check
- Scanned the current `src/App.tsx`, `src/components/CategoryManagementPage.tsx`, `src/components/NoticeToast.tsx`, and `src/components/PageHeading.tsx` against class selectors in `src/index.css`.
- Initial lexical scan: 576 unique CSS class names; 520 names appeared in the scanned React source text; 56 did not appear in those files.
- The 56 unmatched names are only **review candidates**, not confirmed dead CSS. Examples include legacy-looking names (`.crumb`, `.period-pill`, `.receipt-panel`), module-specific names (`.family-card-top`, `.payment-history-filters`), and utility/state names (`.summary-value`, `.status-paid`, `.notice-bell-success`).
- False negatives are possible when classes are supplied by external markup, third-party libraries, Tailwind/configuration, runtime-generated strings, or source files outside the scanned set. Some styles may also be intentionally reserved for print or conditional UI.
- No unmatched selector was removed. No CSS or React behavior was changed during this cross-check.
- Follow-up needed: inspect each candidate's complete selector block, identify any HTML/print/runtime producer, and verify on the relevant route and viewport before proposing deletion.


### Follow-up review of unmatched selectors
- Rechecked candidate selectors against the current complete `src/App.tsx`, `index.html`, `tailwind.config.js`, and the current component files (`CategoryManagementPage.tsx`, `NoticeToast.tsx`, `PageHeading.tsx`).
- The following legacy-looking class names were not found in those current markup sources: `crumb`, `period-pill`, `notice-dot`, `notice-error`, `notice-success`, `notice-dismiss`, `receipt-panel`, `receipt-paid`, `family-card-top`, `finance-balance-bottom`, `payment-history-filters`, `exception-list-card`, `desktop-category-list`, `mobile-more-copy`, `family-heading-copy`, `family-heading-icon`, `billing-create-period-cta`, `billing-page-heading`, `billing-page-heading-icon`, `billing-page-heading-copy`, `billing-active-period-name-row`, `report-heading-title`, `report-heading-icon`, `notice-icon`, `notice-message`, and `account-role-info`.
- These are stronger stale-style candidates because they are absent from current app and component markup, but this is still not a runtime proof: externally injected HTML, browser extensions, old cached markup, and CSS-only print output have not been exhaustively ruled out.
- The current notice component uses the newer `notice-dialog-*` class family; the older `notice-*` family above does not appear in its markup.
- No selectors were moved, removed, or disabled. Keeping them in place is safer until the app can be built and exercised on the relevant routes and print/receipt workflows.
- Proposed cleanup sequence: create a separately named legacy stylesheet only for fully isolated, confirmed-unused rule blocks; keep it unimported and retain it as an archive until final visual regression is approved. Do not move mixed selector groups or any rules that include active selectors.


### Re-audit selector ownership and legacy candidates — 12 December 2026

A second pass fetched the current full `src/App.tsx` (190 KB), `src/index.css` (486 KB / 12,754 lines), `index.html`, and the current component directory. This pass confirms that the earlier unmatched-selector list must remain a *candidate list*, not a dead-code list:

- Current `App.tsx` no longer contains the old `crumb`, `period-pill`, `receipt-panel`, `receipt-paid`, `family-card-top`, `finance-balance-bottom`, `payment-history-filters`, `exception-list-card`, `desktop-category-list`, `mobile-more-copy`, `billing-active-period-name-row`, `report-heading-title`, or `account-role-info` class strings.
- The current receipt UI is rendered with the `receipt-modal-*` class family; the older `receipt-paper` / `receipt-panel` presentation remains in the stylesheet but is not present in current App markup.
- The current notification component uses `notice-dialog-*`, while the stylesheet still contains the older `notice-error`, `notice-success`, `notice-dismiss`, `notice-icon`, and `notice-message` family.
- The old `family-page-heading`, `billing-page-heading`, and `report-page-heading` style families remain in CSS after those pages were migrated to `PageHeading`. Their current JSX replacements use `page-standard-heading`.
- Several candidates have many dependent or breakpoint-specific rules (notably `finance-balance-bottom`, `payment-history-filters`, `desktop-category-list`, and the heading families). They must not be moved as isolated single selectors without checking their full rule groups and related child selectors.

**Decision:** no stylesheet was changed in this pass. No CSS was removed, disabled, or moved to an unimported archive because build and browser/print regression checks remain unavailable. This is the safer result: the inventory is now more specific, but absence from the scanned JSX alone is not enough to prove a rule can be safely detached. Next cleanup should target only a complete, self-contained legacy component style family after checking every current source file, any generated receipt/print markup, and a working preview.


### Generated markup and component-class correction — 12 December 2026

A further targeted scan of the full current `App.tsx` checked browser-generated output and actual JSX class strings. This corrects several overly broad assumptions in the previous candidate list:

- Receipt rendering is **not** entirely legacy: current JSX still renders `.receipt-paper`, `.receipt-head`, `.receipt-meta`, and related receipt layout classes inside the current `.receipt-modal-*` dialog. The canvas-based PNG export is also generated directly with Canvas API drawing commands; there is no `document.write` or `innerHTML` receipt template. Therefore, preserve the active `.receipt-paper` family.
- `.receipt-panel` and `.receipt-paid` are not used by current JSX. The stylesheet contains old panel/paid-badge declarations and responsive overrides, while current receipt status uses `.receipt-recorded`. These are plausible isolated legacy candidates, but some declarations share CSS blocks with still-active `.receipt-paper` rules and must be split only after reviewing complete declarations.
- The earlier note that all page-specific heading classes were replaced was too broad. `family-page-heading` and `report-page-heading` are still passed as `PageHeading` class hooks and are active outer classes. Their old inner markup classes such as `.family-heading-copy`, `.family-heading-icon`, `.report-heading-title`, and `.report-heading-icon` are not present in the current rendered JSX structure and are stronger stale-style candidates. `billing-page-heading` is no longer used.
- `receipt-paper` is active despite its original old-style appearance; do not classify by nearby class names or component age alone.
- The current App source uses `window.open` for WhatsApp links and `document.createElement('a')` for file downloads. No dynamic HTML injection path was found in this scan. The notice dialog component is still the current `notice-dialog-*` implementation.

**Revised decision:** no CSS has been moved or deleted. The scan found live receipt and heading hooks among the previously suspected legacy families, which demonstrates why a name-only cleanup would be unsafe. Continue with complete-rule ownership checks and a working visual/build preview before separating any legacy stylesheet.


### Isolated legacy CSS extraction — 12 December 2026

A concrete cleanup pass checked the current app source and component files (App.tsx, NoticeToast, PageHeading, CategoryManagementPage, index.html, and Tailwind config) against ten legacy class families: receipt-panel, receipt-paid, notice-error, notice-success, notice-dismiss, notice-icon, notice-message, notice-dot, crumb, and period-pill. None of these class hooks appears in the checked runtime sources. The current notice UI uses notice-dialog-*; the current receipt rendering does not use the old panel/paid badge hooks.

- Extracted 38 isolated CSS rule blocks (approximately 3 KB) into src/styles/legacy-archive.css.
- Removed only those matching isolated rules from src/index.css; no mixed comma-selector blocks were moved.
- The archive is deliberately not imported, so it does not affect runtime styling. It is retained for recovery rather than deleted.
- Active receipt markup and styles such as receipt-paper were not touched.
- Build/device visual verification is still unavailable in this environment; this extraction is limited to selector families absent from all checked source files. Do not treat this as full CSS cleanup.


### Final font-cascade correction — 12 December 2026

The cascade review found that the earlier root-level Plus Jakarta Sans declaration was being overridden by later screen-wide SF Pro and Inter rules, including an `!important` mobile rule and a mobile Iuran-specific rule. Corrected the font import to load Plus Jakarta Sans weights 400–900 and replaced all remaining SF Pro/Inter font-family declarations and font shorthand stacks with Plus Jakarta Sans. Existing font sizes, weights, spacing, and layout declarations were left unchanged. A source scan of all CSS font-family/font shorthand declarations found no remaining SF Pro or Inter declarations. Browser rendering and build verification remain pending.


### Build validation completed — 12 December 2026

- Ran the audit branch through GitHub Actions using Node.js 22, `npm install`, and `npm run build` (`tsc -b && vite build`).
- Result: **success**. Dependency installation, TypeScript build check, and Vite production build all completed successfully on commit `e89ae8be855f1cd0bc3ba5a0cd11773c68751c8b` (run [48965561433](https://github.com/arinurulbahri10/portal-digital-rt02-rw03/actions/runs/48965561433)).
- The validation workflow was temporary and branch-scoped; it was removed immediately after the successful run in cleanup commit `a12647941520c3d2cae0a10e7751f241901cd9da`. No permanent workflow or deployment configuration was changed.
- The legacy archive remains unimported. The ten extracted class families were checked against current TSX source and none is referenced by the active markup.
- Remaining limitation: no browser/device visual regression has been performed. The user should review the audit preview on iPhone before any merge or deployment decision.


### Final typography fallback and rebuild — 12 December 2026

- The React error-boundary fallback in `src/main.tsx` still used Arial even though the main application uses Plus Jakarta Sans. Updated only its inline font family to Plus Jakarta Sans; fallback layout and recovery behavior are unchanged.
- Re-ran `npm run build` on the updated audit branch using Node.js 22. GitHub Actions completed successfully: TypeScript check passed and Vite production build generated the app and PWA service worker. [Run 48966104332](https://github.com/arinurulbahri10/portal-digital-rt02-rw03/actions/runs/48966104332).
- Build output reports one existing performance warning: the main minified JavaScript chunk is approximately 1.42 MB (429.58 kB gzip), above Vite's 500 kB advisory threshold. The build succeeds; code splitting was not introduced because that requires a separate runtime/regression review.
- The temporary branch-only validation workflow was removed after the successful run (cleanup commit `8be5fe6413cfe68abf7badd04323385f7ffe1ba7`). No permanent workflow, hosting, deployment, main branch, database, or business logic changes were made.
- Visual review in a real browser/iPhone is still outstanding; successful compilation does not establish visual correctness.


### Mobile navigation accessibility — 12 December 2026

- Added explicit accessible names to the mobile navigation open/close icon buttons: “Buka navigasi” and “Tutup navigasi”.
- Added `aria-expanded` to the navigation open control, bound to the existing `sidebarOpen` state.
- Set both controls to `type="button"` so they cannot accidentally submit a form if the layout is later composed inside one.
- Existing click handlers and sidebar state transitions are unchanged. No navigation behavior, permissions, data flow, or business logic was changed.
- Static review of the current `App.tsx` found 11 forms; buttons without explicit `type` inside those forms are the expected submit actions. The wider set of buttons outside forms retains its existing behavior.
- This is a source-level accessibility improvement only; browser/VoiceOver verification and a post-change build are still outstanding.
