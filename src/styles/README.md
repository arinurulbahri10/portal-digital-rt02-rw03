# Portal RT styles

Style entry points are imported from `src/main.tsx`. The sequence is intentional: `foundation.css` → `shell-layout.css` → legacy `index.css` → `shell-overrides.css` → shared tokens/typography/components → viewport layers → page-owned layout files. Keep the exact order in `main.tsx`; the late page files preserve the cascade position of extracted page rules.

- `shell-layout.css`: base application frame, sidebar, topbar, content frame, initial mobile/tablet breakpoints, desktop shell spacing, and mobile bottom-navigation foundation. It is intentionally imported before the legacy stylesheet so existing later overrides keep their precedence.
- `shell-overrides.css`: isolated late mobile shell refinements (bottom navigation states, topbar stacking, and logout controls); imported immediately after `index.css`.
- `mobile-more-layout.css`: dedicated responsive composition, visibility, card refinements, and page-heading details for the Mobile More page; shared master-heading typography remains in the legacy shared heading layer.
- `exceptions-layout.css`: Pengecualian Iuran panel, form, and status treatments; selectors are scoped to the exception page and loaded before the shared design-system layers.
- `design-tokens.css`: shared typography, icon, spacing, radius, border, and color tokens, including the semantic form-control border color.
- `typography.css`: shared font foundation, master heading typography, and dashboard text scale.
- `billing-types.css`: Jenis Iuran form structure and shared billing-field refinements; imported immediately after typography.
- `mobile-layout.css`: shared phone-viewport composition, page-specific mobile arrangement, and first-content surface treatment; imported after billing types.
- `mobile-page-layout.css`: isolated, scoped mobile page compositions migrated from the legacy stylesheet; imported after desktop and billing-period layout layers.
- `family-layout.css`: Data Keluarga page composition, including mobile toolbar, summary, resident cards, scoped form refinements, and the family-detail mobile sheet/history; imported after the shared mobile-page layer to keep page-specific rules isolated.
- `payment-layout.css`: payment entry, family picker, payment history, receipt actions, and their responsive viewport refinements; payment-only media blocks are kept in original source order and loaded after family layout.
- `reports-layout.css`: report document screen/mobile composition and print-specific layout refinements; only report-owned selector groups are moved, after payment layout.
- `billing-page-layout.css`: remaining responsive composition for billing page headings, active-period cards, summary cards, and period-list structures. Only selectors scoped to billing-owned classes/IDs are extracted; loaded after reports and before cash layout.
- `category-management-layout.css`: complete base and mobile layout for `CategoryManagementPage`; selectors are verified against that component and remain isolated from Buku Kas.
- `cash-category-breakdown.css`: accordion and row styling for the `CashCategoryBreakdown` component, isolated from the broader Buku Kas page layout.
- `cash-layout.css`: Buku Kas page viewport composition, summary cards, ledger filters/list, transaction detail sheet, and final page spacing/amount refinements; loaded after category management to preserve the original cascade.
- `feedback-state.css`: notice and action-confirmation dialogs plus branded portal loading state; selectors are shared by the NoticeToast, ActionDialogs, and app loading surfaces.
- `dashboard-actions-layout.css`: mobile dashboard welcome actions and refresh-control composition; kept separate from the shared dashboard chart/card layer.
- `account-layout.css`: account dropdown, profile/access panels, and mobile avatar-anchored popover positioning shared by Topbar and account settings; loaded after feedback and dashboard actions.
- `settings-layout.css`: Pengaturan accordion, nested forms, summary grids, table/mobile record spacing, and status indicators; all selectors are scoped to the settings accordion.
- `login-layout.css`: responsive login-page composition (mobile, compact-phone, and desktop-height variants); imported last so the extracted login rules keep their original late cascade precedence.
- `icons.css`: shared Lucide sizing and stroke weight.
- `dashboard.css`: dashboard-only visual refinements.
- `desktop-layout.css`: isolated desktop/tablet viewport composition for the finance dashboard, payment-family picker, category cash summary, and cash-detail modal placement; imported after the legacy stylesheet so extracted viewport rules retain their final cascade position.
- `billing-period-layout.css`: tablet/desktop composition for the billing-period workspace, kept separate from the form's field-level structure.
- `archive/`: only confirmed retired CSS may be moved here.

## Font loading

Plus Jakarta Sans is loaded from the document head in `index.html` with a system-font fallback. Avoid CSS `@import` for web fonts; it can delay loading and makes the cascade harder to inspect.

## Legacy CSS safety

The existing `src/index.css` remains active because it contains responsive rules and many cascade overrides. Candidate selectors must be checked against all JSX/TSX markup, dynamic class construction, pseudo states, and mobile/desktop variants before their rules are removed or archived. Do not delete rules based only on a static text search.

## Heading and spacing reference

`PageHeading` is the shared heading component used by Payment, Cash, Reports and Settings-related pages. Data Keluarga and Iuran & Tagihan currently have specialized markup. Keep their internal toolbar/tab spacing local; do not apply a generic flex gap to the family heading because its toolbar is a child of the same heading container.

## Ownership boundary

Keep shared font and text-scale primitives in `typography.css`. Viewport arrangement, mobile tabs, mobile page rhythm, and first-content surface composition belong in `mobile-layout.css`. Page-specific form structure remains in its own page stylesheet. Preserve the import sequence in `main.tsx` unless a full cascade review supports a change.


## Token ownership audit

The shared `--portal-*` custom properties are defined in `design-tokens.css`. The active legacy `index.css` currently contains no `--portal-*` custom-property declarations, so there is no duplicate token definition to remove. Keep token values centralized; migrate hard-coded declarations only as part of a scoped visual review, not as a mechanical global replacement.

## Desktop layout boundary

Desktop shell, page grids, and responsive overrides remain interleaved throughout the legacy stylesheet. Safe extractions now include the finance-dashboard desktop groups, payment-family picker placement, category cash summary composition, cash-detail modal placement, and billing-period workspace spacing. Mobile extraction also includes shared composition rules plus isolated exception, settings form, mobile menu, empty-state, loading, cash-category, payment-batch, cancellation-dialog, and cash-detail refinements. The complete responsive login-page rule sequence has also been moved into `login-layout.css` without changing declarations or order. The Data Keluarga mobile composition and scoped form refinements have been moved as one ordered page-owned section into `family-layout.css`. Payment-only responsive blocks have been consolidated in `payment-layout.css`, retaining their original order and leaving mixed shared blocks in the legacy stylesheet. Isolated report-document screen, mobile, and print groups are collected in `reports-layout.css`. Buku Kas responsive blocks are collected in `cash-layout.css`, while mixed shared rules remain in `index.css`. Remaining mixed shell and page-grid rules stay in `index.css` until their full cascade and later overrides can be migrated safely.

## Automated stylesheet audit

Run `npm run audit:styles` before and after any CSS extraction. The audit:

- parses every active stylesheet with PostCSS and reports syntax errors;
- checks that CSS imports in `src/main.tsx` resolve and are not duplicated;
- fails when any active stylesheet in `src/styles/` is not imported, preventing orphaned CSS files from silently accumulating;
- protects the foundational import order that the current cascade depends on;
- checks that shared `--portal-*` tokens remain out of the legacy `src/index.css`.

This is a structural guard, not a visual-regression test. It does not prove selector ownership, cascade equivalence, or responsive appearance. Those still require markup/cascade review and manual preview checks at mobile, tablet, and desktop widths.


## Shared Design System contract

See [`SHARED-DESIGN-SYSTEM-CONTRACT.md`](./SHARED-DESIGN-SYSTEM-CONTRACT.md) for the ownership boundaries and change rules for shared tokens, typography, icons, reusable component appearance, Mobile layout, Desktop/tablet layout, and page-specific styles. The contract records the existing foundation; it does not introduce a second token system or change the current visual output.
