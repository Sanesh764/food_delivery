import { AlertCircle, CheckCircle2, Flame, X } from 'lucide-react';

export default function PizzaCompositionPreview({
  selectedBase,
  selectedSauce,
  selectedCheese,
  selectedVegetables,
  onRemoveVegetable,
  totalPrice,
  isComplete,
  missingCategories,
  builtSummaryOpen,
  onBuildPizza,
}) {
  return (
    <aside className="paper-surface space-y-6 p-6 sm:p-7 lg:sticky lg:top-24">
      <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-olive)]">
            Kitchen Ledger
          </p>
          <h2 className="font-display text-2xl font-semibold">Your Pizza Composition</h2>
        </div>
        <span className="font-display text-2xl font-semibold text-[var(--color-tomato)]">
          ₹{totalPrice}
        </span>
      </div>

      {/* Layered Artisanal Diagram */}
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-parchment)] p-5">
        <div className="mx-auto flex flex-col items-center">
          <div
            aria-label="Layered pizza preview diagram"
            className="relative flex h-44 w-44 items-center justify-center"
          >
            {/* Base / Crust Layer */}
            <div
              className={`absolute inset-0 rounded-full border-2 transition-all duration-200 ${
                selectedBase
                  ? 'border-[#B8894A] bg-[#E8D2A6] shadow-inner'
                  : 'border-dashed border-[var(--color-border)] bg-[var(--color-ivory)]/60'
              }`}
            />

            {/* Sauce Layer */}
            <div
              className={`absolute inset-4 rounded-full transition-all duration-200 ${
                selectedSauce
                  ? 'bg-[#C74632]/85'
                  : 'border border-dashed border-[var(--color-border)] bg-transparent'
              }`}
            />

            {/* Cheese Layer */}
            <div
              className={`absolute inset-7 rounded-full transition-all duration-200 ${
                selectedCheese
                  ? 'border-2 border-[#E2B65D] bg-[#FFF5D6]/90'
                  : 'border border-dashed border-white/40 bg-transparent'
              }`}
            />

            {/* Vegetable Accents */}
            {selectedVegetables.length > 0 && (
              <div className="relative z-10 grid grid-cols-3 gap-2 p-2">
                {selectedVegetables.slice(0, 6).map((veg, idx) => (
                  <span
                    key={veg._id}
                    title={veg.name}
                    className={`h-3.5 w-3.5 rounded-full border border-[var(--color-ivory)] shadow-xs ${
                      idx % 2 === 0 ? 'bg-[var(--color-basil)]' : 'bg-[#6A8E4E]'
                    }`}
                  />
                ))}
              </div>
            )}

            {!selectedBase && !selectedSauce && !selectedCheese && (
              <span className="relative z-10 px-4 text-center text-xs font-medium text-[var(--color-ink-muted)]">
                Select your layers to compose
              </span>
            )}
          </div>

          <p className="mt-3 text-[0.7rem] uppercase tracking-[0.16em] text-[var(--color-olive)]">
            Illustrative Layer Diagram · 12-Inch Pie
          </p>
        </div>
      </div>

      {/* Selected Ingredient Breakdown */}
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
          <div>
            <span className="text-xs uppercase tracking-[0.12em] text-[var(--color-olive)]">
              Base
            </span>
            <p className="font-medium text-[var(--color-ink)]">
              {selectedBase ? selectedBase.name : 'Not selected (required)'}
            </p>
          </div>
          <span className="font-semibold text-[var(--color-ink)]">
            {selectedBase ? `₹${selectedBase.price}` : '—'}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
          <div>
            <span className="text-xs uppercase tracking-[0.12em] text-[var(--color-olive)]">
              Sauce
            </span>
            <p className="font-medium text-[var(--color-ink)]">
              {selectedSauce ? selectedSauce.name : 'Not selected (required)'}
            </p>
          </div>
          <span className="font-semibold text-[var(--color-ink)]">
            {selectedSauce ? `₹${selectedSauce.price}` : '—'}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
          <div>
            <span className="text-xs uppercase tracking-[0.12em] text-[var(--color-olive)]">
              Cheese
            </span>
            <p className="font-medium text-[var(--color-ink)]">
              {selectedCheese ? selectedCheese.name : 'Not selected (required)'}
            </p>
          </div>
          <span className="font-semibold text-[var(--color-ink)]">
            {selectedCheese ? `₹${selectedCheese.price}` : '—'}
          </span>
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.12em] text-[var(--color-olive)]">
              Vegetables ({selectedVegetables.length})
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">Optional</span>
          </div>

          {selectedVegetables.length === 0 ? (
            <p className="text-xs text-[var(--color-ink-muted)]">No vegetables added yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {selectedVegetables.map((veg) => (
                <li
                  key={veg._id}
                  className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--color-parchment)] px-2.5 py-1.5 text-xs"
                >
                  <span className="font-medium text-[var(--color-ink)]">{veg.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--color-ink)]">₹{veg.price}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveVegetable(veg._id)}
                      aria-label={`Remove ${veg.name}`}
                      className="rounded p-0.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory)] hover:text-[var(--color-tomato)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Price Total */}
      <div className="border-t border-[var(--color-border)] pt-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-[var(--color-ink)]">Estimated Total</span>
          <span className="font-display text-2xl font-semibold text-[var(--color-tomato)]">
            ₹{totalPrice}
          </span>
        </div>
        <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
          Final order amount is confirmed by the kitchen on checkout.
        </p>
      </div>

      {/* Required Validation Hint */}
      {!isComplete && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-cheese)]/60 bg-[var(--color-cheese)]/15 p-3 text-xs text-[var(--color-ink)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-tomato)]" />
          <span>
            Please select 1 {missingCategories.join(', 1 ')} to complete your pizza.
          </span>
        </div>
      )}

      {builtSummaryOpen && isComplete && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 p-3 text-xs text-[var(--color-basil)]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Custom pizza recipe ready (₹{totalPrice}). Cart &amp; checkout will be enabled in the
            next step.
          </span>
        </div>
      )}

      <button
        type="button"
        disabled={!isComplete}
        onClick={onBuildPizza}
        className="btn btn-primary w-full py-3"
      >
        <Flame className="h-4 w-4" />
        <span>Build Pizza · ₹{totalPrice}</span>
      </button>
    </aside>
  );
}
