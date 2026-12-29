# Main Bottom Navigation — Final CSS Audit

Status: audit and selective cleanup in PR #148. This document does not declare Design Freeze; final freeze follows successful build, preview validation, and explicit user approval.

## Scope inspected
- `src/components/MobileBottomNav.tsx`
- `src/styles/shell-layout.css`
- `src/styles/shell-overrides.css`
- `src/index.css`
- `src/styles/design-tokens.css`
- `src/main.tsx`
- `src/App.tsx`
- `src/hooks/useAppShellState.ts`

## Confirmed implementation
- Five Lucide React outline icons: Home, Users, FileText, Wallet, Layers.
- Active and inactive icon colors are applied to the SVGs: active `#FFFFFF`, inactive `#B8D5F5`.
- Icon opacity is explicitly 1; no opacity-based active/inactive treatment or filter is used.
- Navigation state and routing remain in the existing app shell; the component retains `active`, `moreActive`, `onNavigate`, and `aria-current="page"`.
- Rounded Solid assets, imports, conditional rendering, and the `.mobile-bottom-nav-solid-icon` selector are absent.

## Cascade and stylesheet order
The existing import order in `src/main.tsx` was preserved. `shell-layout.css` is imported before `index.css`; `shell-overrides.css` follows `index.css`. This order is material to the existing mobile shell cascade and was not changed.

## Selective cleanup performed
In `src/index.css`, the early legacy rule at the former line 256 targeted `.mobile-bottom-nav` with:
- white background,
- top border,
- shadow,
- backdrop filter.

The later approved gradient rule in the same stylesheet supersedes the background and shadow; the later border-color rule supersedes the earlier border color, while the shell layout supplies the border structure. Those superseded declarations were removed. The backdrop filter was retained because it is not superseded by the later gradient rule and remains part of the existing visual treatment.

No other `.mobile-bottom-nav` declarations were removed in this pass because their effect is not proven redundant across all responsive breakpoints and the final cascade. In particular, declarations in the legacy stylesheet affect geometry, safe-area padding, icon sizing, button spacing, or responsive positioning and are retained to avoid changing the approved appearance.

## Rules intentionally retained
- `shell-layout.css`: base mobile visibility, fixed positioning, five-column grid, safe-area padding, button layout, and SVG flex behavior. These establish structural defaults.
- `index.css`: legacy responsive declarations that still contribute to the effective geometry or responsive cascade, including narrow-screen rules and the approved gradient. They are not removed merely because later rules override some of their properties.
- `shell-overrides.css`: state normalization, icon colors, opacity 1, SVG outline fill/stroke behavior, and keyboard `:focus-visible` styling. The state rules are retained because they neutralize legacy button backgrounds/borders and preserve the approved appearance.
- `design-tokens.css` and `main.tsx`: unchanged. No global token or import-order changes were made.

## CSS risk notes
The legacy `index.css` contains multiple historical declarations for `.mobile-bottom-nav` across media queries. Some are superseded, while others still participate in responsive layout. Further deletion requires computed-style comparison at the app's supported viewport widths and a full selector dependency check. Until that evidence exists, those rules are intentionally retained rather than risking visual regression.

## Validation checklist
- [ ] Build passes on the latest PR commit.
- [ ] No TypeScript or unused import errors.
- [ ] GitHub Pages Preview deploys the latest PR commit.
- [ ] iPhone preview confirms the five outline icons, approved icon colors, label typography, geometry, safe area, and navigation states.
- [ ] Desktop and intermediate responsive layouts remain unaffected.

## Freeze decision
Pending build, preview verification, and explicit final approval. Do not treat this audit document as permission to merge or alter the approved visual design.
