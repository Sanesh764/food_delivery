import { useState } from 'react';
import { Check, Flame, Leaf, Plus, Sparkles, UtensilsCrossed } from 'lucide-react';

const PALETTE = [
  { name: 'Warm Parchment', hex: '#F7F2E9', role: 'Primary Canvas', lightText: false },
  { name: 'Soft Ivory', hex: '#FFFCF7', role: 'Paper Surface', lightText: false },
  { name: 'Tomato Red', hex: '#C74632', role: 'Primary Action', lightText: true },
  { name: 'Basil Green', hex: '#355847', role: 'Fresh / Secondary', lightText: true },
  { name: 'Deep Ink', hex: '#24221F', role: 'Editorial Text', lightText: true },
  { name: 'Aged Cheese', hex: '#E2B65D', role: 'Artisan Accent', lightText: false },
  { name: 'Muted Olive', hex: '#879078', role: 'Metadata / Subtle', lightText: true },
];

const SAMPLE_INGREDIENTS = [
  { id: 'base-1', label: '72-Hr Sourdough Crust', category: 'Base', price: '₹140' },
  { id: 'sauce-1', label: 'San Marzano Passata', category: 'Sauce', price: '₹60' },
  { id: 'cheese-1', label: 'Fior di Latte Mozzarella', category: 'Cheese', price: '₹95', isCheese: true },
  { id: 'veg-1', label: 'Charred Bell Peppers', category: 'Vegetable', price: '₹45' },
  { id: 'veg-2', label: 'Kalamata Olives', category: 'Vegetable', price: '₹55' },
  { id: 'veg-3', label: 'Sweet Basil Leaves', category: 'Vegetable', price: '₹30' },
];

export default function DesignPreview() {
  const [selectedChips, setSelectedChips] = useState(['base-1', 'sauce-1', 'cheese-1', 'veg-3']);
  const [sampleQty, setSampleQty] = useState(1);

  const toggleChip = (id) => {
    setSelectedChips((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      {/* Editorial Masthead */}
      <header className="border-b border-[var(--color-border)] bg-[var(--color-ivory)]/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-tomato)] text-[var(--color-ivory)]">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-xl font-semibold tracking-tight">Forno &amp; Foglia</p>
              <p className="text-xs uppercase tracking-[0.16em] text-[var(--color-olive)]">
                Design System Preview · Dev Only
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-parchment)] px-3 py-1 text-xs font-medium text-[var(--color-ink-muted)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-tomato)]" />
            Editorial Italian Pizzeria
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-5 py-10 sm:px-8 sm:py-14">
        {/* 1. Typography Hierarchy */}
        <section className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-olive)]">
              01 · Typography
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">Fraunces + DM Sans</span>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h1
                className="font-display font-semibold"
                style={{ fontSize: 'var(--text-display)' }}
              >
                Wood-fired craft, delivered warm.
              </h1>
              <h2 className="font-display font-medium" style={{ fontSize: 'var(--text-h2)' }}>
                Hand-stretched dough fermented for seventy-two hours.
              </h2>
              <h3 className="font-display text-xl font-medium text-[var(--color-ink-muted)]">
                Crushed San Marzano tomatoes, fresh fior di latte, and garden basil.
              </h3>
            </div>

            <div className="paper-surface space-y-3 p-6 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-basil)]">
                Body &amp; UI Scale
              </p>
              <p className="text-base leading-relaxed text-[var(--color-ink)]">
                DM Sans handles menu descriptions, ingredient pricing, and checkout details with
                clean, unhurried legibility across mobile and desktop viewports.
              </p>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Secondary caption: Baked at 485°C for 90 seconds on volcanic stone.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Color Palette */}
        <section className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-olive)]">
              02 · Color Palette
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">7 Core Tokens</span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {PALETTE.map((swatch) => (
              <div key={swatch.hex} className="paper-surface overflow-hidden">
                <div
                  className="flex h-20 items-end p-3"
                  style={{ backgroundColor: swatch.hex }}
                >
                  <span
                    className={`font-mono text-xs font-semibold ${
                      swatch.lightText ? 'text-[#FFFCF7]' : 'text-[#24221F]'
                    }`}
                  >
                    {swatch.hex}
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold leading-tight">{swatch.name}</p>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{swatch.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Buttons & Form Controls */}
        <section className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-olive)]">
              03 · Actions &amp; Form Controls
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">Hover · Focus · Active</span>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <div className="paper-surface space-y-6 p-6 sm:p-8">
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                  Button Hierarchy
                </p>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className="btn btn-primary">
                    <Flame className="h-4 w-4" />
                    Place Order
                  </button>
                  <button type="button" className="btn btn-secondary">
                    <Leaf className="h-4 w-4" />
                    Customize Dough
                  </button>
                  <button type="button" className="btn btn-outline">
                    View Menu
                  </button>
                </div>
              </div>

              <hr className="editorial-rule" />

              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                  Ingredient Selection Chips (Interactive)
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {SAMPLE_INGREDIENTS.map((ing) => {
                    const active = selectedChips.includes(ing.id);
                    return (
                      <button
                        key={ing.id}
                        type="button"
                        onClick={() => toggleChip(ing.id)}
                        className={`ingredient-chip ${
                          active
                            ? ing.isCheese
                              ? 'ingredient-chip--cheese'
                              : 'ingredient-chip--active'
                            : ''
                        }`}
                      >
                        {active ? (
                          <Check className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--color-olive)]" />
                        )}
                        <span>{ing.label}</span>
                        <span className="text-xs opacity-75">{ing.price}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <form
              className="paper-surface space-y-4 p-6 sm:p-8"
              onSubmit={(e) => e.preventDefault()}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-olive)]">
                Delivery &amp; Kitchen Notes
              </p>

              <div>
                <label htmlFor="preview-name" className="input-label">
                  Recipient Name
                </label>
                <input
                  id="preview-name"
                  type="text"
                  className="input-field"
                  placeholder="Marco Bellini"
                />
              </div>

              <div>
                <label htmlFor="preview-address" className="input-label">
                  Delivery Address
                </label>
                <textarea
                  id="preview-address"
                  rows={2}
                  className="input-field resize-none"
                  placeholder="42 Olive Grove Lane, Indiranagar"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-[var(--color-ink-muted)]">
                  Focus any field to inspect Tomato Red ring.
                </span>
                <button type="submit" className="btn btn-primary">
                  Save Note
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* 4. Sample Editorial Pizza Presentation */}
        <section className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-olive)]">
              04 · Sample Product Presentation
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">Menu Ledger Layout</span>
          </div>

          <article className="paper-surface grid overflow-hidden lg:grid-cols-12">
            {/* Editorial Visual Plate */}
            <div className="relative flex min-h-[260px] flex-col justify-between bg-[#2D2621] p-7 text-[var(--color-ivory)] lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[var(--color-cheese)] px-3 py-1 text-xs font-semibold text-[var(--color-ink)]">
                  House Signature
                </span>
                <span className="text-xs uppercase tracking-[0.16em] text-[#DFD6C5]">
                  No. 04 · Classico
                </span>
              </div>

              <div className="my-6 flex items-center justify-center">
                <div className="flex h-40 w-40 items-center justify-center rounded-full border-4 border-[var(--color-cheese)]/60 bg-[var(--color-tomato)]/25">
                  <UtensilsCrossed className="h-14 w-14 text-[var(--color-cheese)]" />
                </div>
              </div>

              <p className="text-xs text-[#DFD6C5]">
                Wood-fired at 485°C · 12-inch hand-stretched sourdough
              </p>
            </div>

            {/* Menu Copy & Action */}
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-semibold sm:text-3xl">
                    Margherita di Bufala
                  </h3>
                  <span className="font-display text-2xl font-semibold text-[var(--color-tomato)]">
                    ₹449
                  </span>
                </div>

                <p className="text-base leading-relaxed text-[var(--color-ink-muted)]">
                  Crushed DOP San Marzano tomatoes, creamy buffalo mozzarella torn by hand,
                  sweet garden basil, and cold-pressed Tuscan olive oil over a blistered
                  leopard-spotted crust.
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-parchment)] px-3 py-1 text-xs font-medium">
                    Sourdough Base
                  </span>
                  <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-parchment)] px-3 py-1 text-xs font-medium">
                    Bufala Mozzarella
                  </span>
                  <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-parchment)] px-3 py-1 text-xs font-medium text-[var(--color-basil)]">
                    Freshly Available
                  </span>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-5">
                <div className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setSampleQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2 text-sm font-semibold hover:text-[var(--color-tomato)]"
                  >
                    −
                  </button>
                  <span className="px-3 text-sm font-semibold">{sampleQty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setSampleQty((q) => q + 1)}
                    className="px-3.5 py-2 text-sm font-semibold hover:text-[var(--color-tomato)]"
                  >
                    +
                  </button>
                </div>

                <button type="button" className="btn btn-primary">
                  Add to Tray · ₹{449 * sampleQty}
                </button>
              </div>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
