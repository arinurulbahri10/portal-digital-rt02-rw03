# Portal RT styles

Style entry points are imported from `src/main.tsx` after the existing `src/index.css`.

- `design-tokens.css`: shared typography, icon, and color tokens.
- `typography.css`: one font family and compact dashboard typography.
- `icons.css`: shared Lucide sizing and stroke weight.
- `dashboard.css`: dashboard-only visual refinements.
- `archive/`: only confirmed retired CSS may be moved here.

## Legacy CSS safety

The existing `src/index.css` remains active and unchanged during this first pass because it contains responsive rules and many cascade overrides. Candidate selectors must be checked against all JSX/TSX markup, dynamic class construction, pseudo states, and mobile/desktop variants before their rules are removed or archived. Do not delete rules based only on a static text search.
