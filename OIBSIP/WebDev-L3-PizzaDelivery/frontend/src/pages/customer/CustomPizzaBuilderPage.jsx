import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CircleDot,
  Droplets,
  Flame,
  Leaf,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { fetchPizzaBuilderOptions } from '../../api/inventoryApi.js';
import PizzaCompositionPreview from '../../components/pizza/PizzaCompositionPreview.jsx';
import Footer from '../../components/storefront/Footer.jsx';
import Navbar from '../../components/storefront/Navbar.jsx';
import { useCart } from '../../context/useCart.js';

const CATEGORY_META = [
  {
    key: 'base',
    step: '01',
    title: 'Choose Your Base',
    rule: 'Required · Select 1',
    emptyText: 'No pizza bases are currently in stock.',
    icon: CircleDot,
    accentBg: 'bg-[#E8D2A6]/45 text-[#7A531E]',
  },
  {
    key: 'sauce',
    step: '02',
    title: 'Choose Your Sauce',
    rule: 'Required · Select 1',
    emptyText: 'No sauces are currently in stock.',
    icon: Droplets,
    accentBg: 'bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]',
  },
  {
    key: 'cheese',
    step: '03',
    title: 'Choose Your Cheese',
    rule: 'Required · Select 1',
    emptyText: 'No cheeses are currently in stock.',
    icon: Sparkles,
    accentBg: 'bg-[var(--color-cheese)]/25 text-[#7B5A12]',
  },
  {
    key: 'vegetable',
    step: '04',
    title: 'Add Garden Vegetables',
    rule: 'Optional · Select any',
    emptyText: 'No vegetables are currently in stock.',
    icon: Leaf,
    accentBg: 'bg-[var(--color-basil)]/12 text-[var(--color-basil)]',
  },
];

function isItemSelectable(item) {
  if (!item) return false;
  if (item.isAvailable === false) return false;
  if (typeof item.stockQuantity === 'number' && item.stockQuantity <= 0) return false;
  return true;
}

function BuilderSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-12" aria-busy="true" aria-label="Loading ingredients">
      <div className="space-y-8 lg:col-span-7">
        {[1, 2, 3].map((section) => (
          <div key={section} className="paper-surface animate-pulse space-y-4 p-6">
            <div className="h-5 w-44 rounded bg-[#E6DDD0]" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-20 rounded-[var(--radius-md)] bg-[#E6DDD0]" />
              <div className="h-20 rounded-[var(--radius-md)] bg-[#E6DDD0]" />
            </div>
          </div>
        ))}
      </div>
      <div className="lg:col-span-5">
        <div className="paper-surface h-96 animate-pulse bg-[#E6DDD0]/50 p-6" />
      </div>
    </div>
  );
}

export default function CustomPizzaBuilderPage() {
  const navigate = useNavigate();
  const { addCustomPizza } = useCart();

  const [options, setOptions] = useState({
    base: [],
    sauce: [],
    cheese: [],
    vegetable: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedBaseId, setSelectedBaseId] = useState('');
  const [selectedSauceId, setSelectedSauceId] = useState('');
  const [selectedCheeseId, setSelectedCheeseId] = useState('');
  const [selectedVegetableIds, setSelectedVegetableIds] = useState([]);
  const [builtSummaryOpen, setBuiltSummaryOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetchPizzaBuilderOptions({ signal: controller.signal })
      .then((data) => {
        setOptions(data);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          err?.code === 'ERR_CANCELED'
        ) {
          return;
        }
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Unable to load pizza builder ingredients.'
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPizzaBuilderOptions();
      setOptions(data);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to load pizza builder ingredients.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const selectedBase = useMemo(
    () => options.base.find((item) => item._id === selectedBaseId) || null,
    [options.base, selectedBaseId]
  );
  const selectedSauce = useMemo(
    () => options.sauce.find((item) => item._id === selectedSauceId) || null,
    [options.sauce, selectedSauceId]
  );
  const selectedCheese = useMemo(
    () => options.cheese.find((item) => item._id === selectedCheeseId) || null,
    [options.cheese, selectedCheeseId]
  );
  const selectedVegetables = useMemo(
    () => options.vegetable.filter((item) => selectedVegetableIds.includes(item._id)),
    [options.vegetable, selectedVegetableIds]
  );

  // Mirror backend orderController.js custom pizza pricing:
  // base.price + sauce.price + cheese.price + sum(vegetables.price)
  const totalPrice = useMemo(() => {
    const basePrice = selectedBase?.price ?? 0;
    const saucePrice = selectedSauce?.price ?? 0;
    const cheesePrice = selectedCheese?.price ?? 0;
    const vegPrice = selectedVegetables.reduce((sum, v) => sum + (v.price ?? 0), 0);
    return basePrice + saucePrice + cheesePrice + vegPrice;
  }, [selectedBase, selectedSauce, selectedCheese, selectedVegetables]);

  const missingCategories = useMemo(() => {
    const missing = [];
    if (!selectedBase) missing.push('base');
    if (!selectedSauce) missing.push('sauce');
    if (!selectedCheese) missing.push('cheese');
    return missing;
  }, [selectedBase, selectedSauce, selectedCheese]);

  const isComplete = missingCategories.length === 0;

  const handleSelectSingle = (categoryKey, item) => {
    if (!isItemSelectable(item)) return;
    setBuiltSummaryOpen(false);
    if (categoryKey === 'base') setSelectedBaseId(item._id);
    if (categoryKey === 'sauce') setSelectedSauceId(item._id);
    if (categoryKey === 'cheese') setSelectedCheeseId(item._id);
  };

  const handleToggleVegetable = (item) => {
    if (!isItemSelectable(item)) return;
    setBuiltSummaryOpen(false);
    setSelectedVegetableIds((prev) =>
      prev.includes(item._id) ? prev.filter((id) => id !== item._id) : [...prev, item._id]
    );
  };

  const handleRemoveVegetable = (vegId) => {
    setBuiltSummaryOpen(false);
    setSelectedVegetableIds((prev) => prev.filter((id) => id !== vegId));
  };

  const isSelected = (categoryKey, itemId) => {
    if (categoryKey === 'base') return selectedBaseId === itemId;
    if (categoryKey === 'sauce') return selectedSauceId === itemId;
    if (categoryKey === 'cheese') return selectedCheeseId === itemId;
    return selectedVegetableIds.includes(itemId);
  };

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-10 px-5 py-10 sm:px-8 sm:py-14">
        {/* Editorial Header */}
        <header className="border-b border-[var(--color-border)] pb-6">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-basil)]">
            <Flame className="h-3.5 w-3.5 text-[var(--color-tomato)]" />
            Custom Kitchen Bench
          </p>
          <h1 className="mt-2 font-display font-semibold" style={{ fontSize: 'var(--text-h1)' }}>
            Build Your Own Pizza
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
            Select your dough base, sauce, and cheese, then finish with seasonal vegetables
            from today&apos;s live pantry.
          </p>
        </header>

        {loading && <BuilderSkeleton />}

        {!loading && error && (
          <div
            role="alert"
            className="paper-surface flex flex-col items-center justify-center gap-4 p-8 text-center sm:p-12"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-tomato)]/12 text-[var(--color-tomato)]">
              <AlertCircle className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold">
                Unable to load ingredients
              </h2>
              <p className="max-w-md text-sm text-[var(--color-ink-muted)]">{error}</p>
            </div>
            <button type="button" onClick={handleRetry} className="btn btn-primary">
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left Column: Ingredient Categories */}
            <div className="space-y-8 lg:col-span-7">
              {CATEGORY_META.map((cat) => {
                const items = options[cat.key] || [];
                const IconComponent = cat.icon;

                return (
                  <section key={cat.key} className="paper-surface space-y-4 p-5 sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                      <h2 className="font-display text-xl font-semibold">
                        <span className="mr-2 text-sm text-[var(--color-olive)]">{cat.step}</span>
                        {cat.title}
                      </h2>
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-basil)]">
                        {cat.rule}
                      </span>
                    </div>

                    {items.length === 0 ? (
                      <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] bg-[var(--color-parchment)]/60 p-4 text-sm text-[var(--color-ink-muted)]">
                        {cat.emptyText}
                      </p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {items.map((item) => {
                          const selectable = isItemSelectable(item);
                          const selected = isSelected(cat.key, item._id);

                          return (
                            <button
                              key={item._id}
                              type="button"
                              disabled={!selectable}
                              aria-pressed={selected}
                              onClick={() =>
                                cat.key === 'vegetable'
                                  ? handleToggleVegetable(item)
                                  : handleSelectSingle(cat.key, item)
                              }
                              className={`flex items-center justify-between gap-3 rounded-[var(--radius-md)] border p-3.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-tomato)] ${
                                !selectable
                                  ? 'cursor-not-allowed border-[var(--color-border)] bg-[var(--color-parchment)]/50 opacity-55'
                                  : selected
                                    ? 'border-[var(--color-basil)] bg-[var(--color-basil)]/10 shadow-[var(--shadow-paper)]'
                                    : 'border-[var(--color-border)] bg-[var(--color-ivory)] hover:border-[var(--color-olive)]'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${cat.accentBg}`}
                                >
                                  <IconComponent className="h-4 w-4" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                                    {item.name}
                                  </p>
                                  <p className="text-xs text-[var(--color-ink-muted)]">
                                    {selectable ? `₹${item.price}` : 'Out of stock'}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                                  selected
                                    ? 'border-[var(--color-basil)] bg-[var(--color-basil)] text-[var(--color-ivory)]'
                                    : 'border-[var(--color-border)] text-[var(--color-olive)]'
                                }`}
                              >
                                {selected ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Plus className="h-3.5 w-3.5" />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            {/* Right Column: Live Composition Preview & Price Summary */}
            <div className="lg:col-span-5">
              <PizzaCompositionPreview
                selectedBase={selectedBase}
                selectedSauce={selectedSauce}
                selectedCheese={selectedCheese}
                selectedVegetables={selectedVegetables}
                onRemoveVegetable={handleRemoveVegetable}
                totalPrice={totalPrice}
                isComplete={isComplete}
                missingCategories={missingCategories}
                builtSummaryOpen={builtSummaryOpen}
                onBuildPizza={() => {
                  if (!isComplete) return;
                  addCustomPizza({
                    base: selectedBase,
                    sauce: selectedSauce,
                    cheese: selectedCheese,
                    vegetables: selectedVegetables,
                    quantity: 1,
                  });
                  setBuiltSummaryOpen(true);
                  navigate('/cart', {
                    state: { addedMessage: 'Custom pizza added to your cart.' },
                  });
                }}
              />
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
