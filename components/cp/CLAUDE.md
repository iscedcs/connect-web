# components/cp — Connect Plus component library

- Only Connect Plus code imports from here, and nothing here imports from other product components (`components/cardholder`, `customer`, etc.). `components/ui` (shadcn) is allowed.
- Layout: `layout/CpShell|CpSidebar|CpBottomNav|CpTopbar`. Shared primitives: `shared/*`. Feature groups: `settings/`, `compliance/`, `workspace/`.
- Components are presentational + typed props; data fetching stays in pages/hooks. Accessible by default (labels, focus trap in dialogs, 44px touch targets on mobile).
- Colors/radii via `--cp-*` CSS variables only; no raw hex in new code (existing hex fallbacks are legacy).
- `Dialog` is the single sheet/modal abstraction (bottom sheet <1024px, centered modal ≥1024px). Don't create a second one.
