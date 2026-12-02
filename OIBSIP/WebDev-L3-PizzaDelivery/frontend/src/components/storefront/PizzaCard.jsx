import { useEffect, useState } from 'react';
import { Check, Plus, UtensilsCrossed } from 'lucide-react';
import { useCart } from '../../context/useCart.js';

export default function PizzaCard({ pizza }) {
  const available = pizza.isAvailable !== false;
  const { addMenuPizza } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return undefined;
    const timer = setTimeout(() => setJustAdded(false), 1400);
    return () => clearTimeout(timer);
  }, [justAdded]);

  const handleAdd = () => {
    if (!available) return;
    addMenuPizza(pizza, 1);
    setJustAdded(true);
  };

  return (
    <article
      className={`paper-surface flex flex-col overflow-hidden transition-shadow duration-200 ${
        available ? 'hover:shadow-[var(--shadow-lifted)]' : 'opacity-75'
      }`}
    >
      {/* Image Frame */}
      <div className="relative aspect-[16/11] w-full overflow-hidden border-b border-[var(--color-border)] bg-[#2D2621]">
        {pizza.imageUrl ? (
          <img
            src={pizza.imageUrl}
            alt={`${pizza.name} pizza`}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-300 ${
              available ? 'hover:scale-[1.03]' : 'grayscale-[40%]'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-[var(--color-ivory)]">
            <UtensilsCrossed className="h-9 w-9 text-[var(--color-cheese)]" />
            <span className="mt-2 text-xs uppercase tracking-[0.16em] text-[#DFD6C5]">
              {pizza.category || 'Artisanal Pie'}
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-full bg-[var(--color-ivory)]/95 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-ink)]">
            {pizza.category || 'Classic'}
          </span>
        </div>

        <div className="absolute right-3 top-3">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              available
                ? 'bg-[var(--color-basil)] text-[var(--color-ivory)]'
                : 'bg-[var(--color-ink)] text-[var(--color-ivory)]'
            }`}
          >
            {available ? 'Available' : 'Unavailable'}
          </span>
        </div>
      </div>

      {/* Card Copy */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-[var(--color-ink)]">
              {pizza.name}
            </h3>
            <span className="shrink-0 font-display text-lg font-semibold text-[var(--color-tomato)]">
              ₹{pizza.price}
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
            {pizza.description}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3.5">
          <span className="text-xs font-medium text-[var(--color-olive)]">
            {available ? '12-inch hand-stretched' : 'Back in the next bake'}
          </span>

          <button
            type="button"
            disabled={!available}
            onClick={handleAdd}
            className={`btn py-1.5 px-3.5 text-xs ${
              justAdded ? 'btn-secondary' : 'btn-primary'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>{available ? 'Add to Cart' : 'Sold Out'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
