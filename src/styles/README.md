# Portal RT styles

Style entry points are imported from `src/main.tsx` after the legacy `src/index.css`.

- `design-tokens.css`: shared typography, icon, spacing, radius, and color tokens.
- `typography.css`: shared font foundation, master heading typography, and dashboard text scale.
- `billing-types.css`: Jenis Iuran form structure and shared billing-field refinements; imported immediately after typography.
- `mobile-layout.css`: shared phone-viewport composition, page-specific mobile arrangement, and first-content surface treatment; imported after billing types.
- `icons.css`: shared Lucide sizing and stroke weight.
- `dashboard.css`: dashboard-only visual refinements.
- `archive/`: only confirmed retired CSS may be moved here.

## Font loading

Plus Jakarta Sans is loaded from the document head in `index.html` with a system-font fallback. Avoid CSS `@import` for web fonts; it can delay loading and makes the cascade harder to inspect.

## Legacy CSS safety

The existing `src/index.css` remains active because it contains responsive rules and many cascade overrides. Candidate selectors must be checked against all JSX/TSX markup, dynamic class construction, pseudo states, and mobile/desktop variants before their rules are removed or archived. Do not delete rules based only on a static text search.

## Heading and spacing reference

`PageHeading` is the shared heading component used by Payment, Cash, Reports and Settings-related pages. Data Keluarga and Iuran & Tagihan currently have specialized markup. Keep their internal toolbar/tab spacing local; do not apply a generic flex gap to the family heading because its toolbar is a child of the same heading container.

## Ownership boundary

Keep shared font and text-scale primitives in `typography.css`. Viewport arrangement, mobile tabs, mobile page rhythm, and first-content surface composition belong in `mobile-layout.css`. Page-specific form structure remains in its own page stylesheet. Preserve the import sequence in `main.tsx` unless a full cascade review supports a change.
