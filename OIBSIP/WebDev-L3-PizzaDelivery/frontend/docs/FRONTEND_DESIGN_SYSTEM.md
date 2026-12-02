# Frontend Design System — Forno & Foglia

## 1. Visual Identity: Editorial Italian Pizzeria

The interface is modeled after a printed Neapolitan menu and kitchen ledger rather than a generic SaaS dashboard. Surfaces feel like warm uncoated paper, typography pairs a high-contrast editorial serif with a crisp geometric sans, and color is used with restraint—reserving saturated tomato red and basil green for actions, freshness, and order states.

---

## 2. Color Palette

| Token | Hex | Role |
| --- | --- | --- |
| `--color-parchment` | `#F7F2E9` | Warm Parchment — primary page canvas |
| `--color-ivory` | `#FFFCF7` | Soft Ivory — elevated paper surfaces, inputs, modals |
| `--color-tomato` | `#C74632` | Tomato Red — primary CTAs, active focus rings, crust accents |
| `--color-tomato-hover` | `#AD3927` | Hover state for primary actions |
| `--color-basil` | `#355847` | Basil Green — secondary actions, selected ingredients, availability |
| `--color-basil-hover` | `#294538` | Hover state for secondary actions |
| `--color-ink` | `#24221F` | Deep Ink — headings, primary body copy, hairline borders |
| `--color-ink-muted` | `#5C574F` | Secondary copy, tasting notes, metadata |
| `--color-cheese` | `#E2B65D` | Aged Cheese — artisan badges, cheese chips, warm highlights |
| `--color-olive` | `#879078` | Muted Olive — placeholders, subtle captions, dividers |
| `--color-border` | `#DFD6C5` | Warm hairline border between paper surfaces |

---

## 3. Typography

- **Display & Headings (`--font-display`)**: `'Fraunces', Georgia, 'Times New Roman', serif`
  - Tight tracking (`-0.02em`) and compact line-height (`1.15`) for menu-style editorial authority.
- **Body & Interface (`--font-sans`)**: `'DM Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
  - Neutral, legible UI copy (`16px` base, `1.6` line-height) for ingredient lists, pricing, and checkout forms.

### Type Scale
- `--text-display`: `clamp(2.25rem, 4vw, 3.5rem)`
- `--text-h1`: `clamp(1.75rem, 3vw, 2.5rem)`
- `--text-h2`: `clamp(1.375rem, 2.2vw, 1.875rem)`
- `--text-h3`: `1.25rem`
- `--text-body`: `1rem`
- `--text-sm`: `0.875rem`
- `--text-xs`: `0.75rem`

---

## 4. Spacing, Radii, Shadows & Motion

- **Spacing Scale**: `0.25rem` (`--space-1`) up to `4rem` (`--space-16`).
- **Border Radii**:
  - `--radius-sm`: `0.375rem` (badges, small controls)
  - `--radius-md`: `0.625rem` (buttons, inputs)
  - `--radius-lg`: `1rem` (paper surfaces, editorial panels)
  - `--radius-pill`: `9999px` (ingredient selection chips)
- **Warm Ink-Tinted Shadows**:
  - `--shadow-paper`: `0 2px 10px -2px rgba(36, 34, 31, 0.06), 0 1px 3px rgba(36, 34, 31, 0.04)`
  - `--shadow-lifted`: `0 12px 28px -8px rgba(36, 34, 31, 0.12), 0 4px 10px -4px rgba(36, 34, 31, 0.06)`
  - `--shadow-focus`: `0 0 0 3px rgba(199, 70, 50, 0.22)`
- **Transitions**: `150ms`–`220ms` using `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease-editorial`) for tactile, non-jarring hover and active states.

---

## 5. Responsive Breakpoints

Configured in Tailwind v4 `@theme` inside `src/index.css`:
- `sm`: `40rem` (`640px`)
- `md`: `48rem` (`768px`)
- `lg`: `64rem` (`1024px`)
- `xl`: `80rem` (`1280px`)

---

## 6. Component Conventions

- **Buttons**: `.btn`, `.btn-primary` (Tomato Red), `.btn-secondary` (Basil Green), `.btn-outline` (Deep Ink hairline), with `:focus-visible` outlines and `1px` press feedback.
- **Form Controls**: `.input-label` + `.input-field` on Soft Ivory with warm border and Tomato Red focus halo.
- **Ingredient Chips**: `.ingredient-chip` pill buttons with `.ingredient-chip--active` (Basil Green) and `.ingredient-chip--cheese` (Aged Cheese tint) states.
