import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  createInventoryItem,
  fetchInventory,
  updateInventoryStock,
} from '../../api/adminInventoryApi.js';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import {
  filterInventoryItems,
  INVENTORY_CATEGORIES,
  isLowStock,
} from '../../utils/adminHelpers.js';

export default function InventoryManagementPage() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState('');

  // Stock draft edits keyed by item ID
  const [stockDrafts, setStockDrafts] = useState({});
  const [savingStockId, setSavingStockId] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  // Add ingredient form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('vegetable');
  const [newStock, setNewStock] = useState('50');
  const [newPrice, setNewPrice] = useState('45');
  const [newThreshold, setNewThreshold] = useState('20');
  const [newAvailable, setNewAvailable] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetchInventory({ signal: controller.signal })
      .then((res) => {
        setInventory(res.inventory);
        const drafts = {};
        for (const item of res.inventory) {
          drafts[item._id] = String(item.stockQuantity);
        }
        setStockDrafts(drafts);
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
        setError(err?.message || 'Unable to load inventory.');
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchInventory();
      setInventory(res.inventory);
      const drafts = {};
      for (const item of res.inventory) {
        drafts[item._id] = String(item.stockQuantity);
      }
      setStockDrafts(drafts);
    } catch (err) {
      setError(err?.message || 'Unable to load inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  const filteredItems = useMemo(
    () =>
      filterInventoryItems(inventory, {
        category: categoryFilter,
        lowStockOnly,
        search,
      }),
    [inventory, categoryFilter, lowStockOnly, search]
  );

  const handleStockUpdate = async (itemId, rawValue) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setActionError('Stock quantity must be a non-negative number.');
      setActionMessage('');
      return;
    }

    setSavingStockId(itemId);
    setActionError('');
    setActionMessage('');

    try {
      const updated = await updateInventoryStock(itemId, parsed);
      setInventory((prev) =>
        prev.map((item) => (item._id === itemId ? { ...item, ...updated } : item))
      );
      setStockDrafts((prev) => ({ ...prev, [itemId]: String(updated.stockQuantity) }));
      setActionMessage(`Updated stock for ${updated.name} to ${updated.stockQuantity}.`);
    } catch (err) {
      setActionError(err?.message || 'Unable to update stock quantity.');
    } finally {
      setSavingStockId('');
    }
  };

  const handleCreateIngredient = async (e) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setActionError('Ingredient name is required.');
      setActionMessage('');
      return;
    }

    const stockNum = Number(newStock);
    const priceNum = Number(newPrice);
    const thresholdNum = Number(newThreshold);

    if (!Number.isFinite(stockNum) || stockNum < 0) {
      setActionError('Initial stock quantity must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setActionError('Price must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(thresholdNum) || thresholdNum < 0) {
      setActionError('Low-stock threshold must be 0 or greater.');
      return;
    }

    setCreating(true);
    setActionError('');
    setActionMessage('');

    try {
      const created = await createInventoryItem({
        name: trimmedName,
        category: newCategory,
        stockQuantity: stockNum,
        price: priceNum,
        lowStockThreshold: thresholdNum,
        isAvailable: newAvailable,
      });

      setInventory((prev) => [...prev, created]);
      setStockDrafts((prev) => ({ ...prev, [created._id]: String(created.stockQuantity) }));
      setNewName('');
      setActionMessage(`Added "${created.name}" (${created.category}) to inventory.`);
    } catch (err) {
      setActionError(err?.message || 'Unable to create ingredient.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdminLayout
      title="Inventory Management"
      subtitle="Monitor ingredient stock levels, replenish pantry items, and add new toppings."
    >
      {actionMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/10 px-4 py-3 text-sm text-[var(--color-basil)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/10 px-4 py-3 text-sm text-[var(--color-tomato)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Add Ingredient Form */}
      <section className="paper-surface space-y-4 p-6">
        <h2 className="border-b border-[var(--color-border)] pb-3 font-display text-xl font-semibold">
          Add New Ingredient
        </h2>

        <form onSubmit={handleCreateIngredient} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label htmlFor="ing-name" className="input-label">
              Ingredient Name
            </label>
            <input
              id="ing-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Roasted Red Peppers"
              className="input-field"
              disabled={creating}
              required
            />
          </div>

          <div>
            <label htmlFor="ing-category" className="input-label">
              Category
            </label>
            <select
              id="ing-category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="input-field capitalize"
              disabled={creating}
            >
              {INVENTORY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ing-stock" className="input-label">
              Initial Stock
            </label>
            <input
              id="ing-stock"
              type="number"
              min="0"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              className="input-field"
              disabled={creating}
              required
            />
          </div>

          <div>
            <label htmlFor="ing-price" className="input-label">
              Price (₹)
            </label>
            <input
              id="ing-price"
              type="number"
              min="0"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              className="input-field"
              disabled={creating}
              required
            />
          </div>

          <div>
            <label htmlFor="ing-threshold" className="input-label">
              Low Threshold
            </label>
            <input
              id="ing-threshold"
              type="number"
              min="0"
              value={newThreshold}
              onChange={(e) => setNewThreshold(e.target.value)}
              className="input-field"
              disabled={creating}
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2 lg:col-span-6">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
              <input
                type="checkbox"
                checked={newAvailable}
                onChange={(e) => setNewAvailable(e.target.checked)}
                disabled={creating}
                className="h-4 w-4 accent-[var(--color-basil)]"
              />
              <span>Available for custom pizza builder</span>
            </label>

            <button type="submit" disabled={creating} className="btn btn-secondary">
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Add Ingredient</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Filters */}
      <section className="paper-surface flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {['all', ...INVENTORY_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`ingredient-chip capitalize ${
                categoryFilter === cat ? 'ingredient-chip--active' : ''
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setLowStockOnly((prev) => !prev)}
            className={`ingredient-chip ${
              lowStockOnly
                ? 'border-[var(--color-tomato)] bg-[var(--color-tomato)] text-[var(--color-ivory)]'
                : ''
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Low Stock Only</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-olive)]" />
          <input
            type="search"
            aria-label="Search ingredients"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ingredient..."
            className="input-field py-2 pl-9 text-sm"
          />
        </div>
      </section>

      {/* Inventory List */}
      {loading && (
        <div className="paper-surface h-64 animate-pulse bg-[#E6DDD0]/45 p-6" aria-busy="true" />
      )}

      {!loading && error && (
        <div role="alert" className="paper-surface space-y-3 p-8 text-center">
          <p className="font-display text-xl font-semibold">Unable to load inventory</p>
          <p className="text-sm text-[var(--color-ink-muted)]">{error}</p>
          <button type="button" onClick={handleRetry} className="btn btn-primary">
            <RefreshCw className="h-4 w-4" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {!loading && !error && filteredItems.length === 0 && (
        <div className="paper-surface p-8 text-center text-sm text-[var(--color-ink-muted)]">
          No ingredients match your current filters.
        </div>
      )}

      {!loading && !error && filteredItems.length > 0 && (
        <div className="paper-surface overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-parchment)]/70 text-xs uppercase tracking-[0.12em] text-[var(--color-olive)]">
                <th className="px-4 py-3.5 font-semibold">Ingredient</th>
                <th className="px-4 py-3.5 font-semibold">Category</th>
                <th className="px-4 py-3.5 font-semibold">Price</th>
                <th className="px-4 py-3.5 font-semibold">Stock</th>
                <th className="px-4 py-3.5 font-semibold">Threshold</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-4 py-3.5 font-semibold text-right">Update Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredItems.map((item) => {
                const low = isLowStock(item);
                const draftVal = stockDrafts[item._id] ?? String(item.stockQuantity);
                const isSaving = savingStockId === item._id;

                return (
                  <tr
                    key={item._id}
                    className={low ? 'bg-[var(--color-tomato)]/5' : undefined}
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[var(--color-ink)]">{item.name}</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {item.isAvailable ? 'Available' : 'Unavailable'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-[var(--color-ink-muted)]">
                      {item.category}
                    </td>
                    <td className="px-4 py-3.5 font-medium">₹{item.price}</td>
                    <td className="px-4 py-3.5 font-semibold">{item.stockQuantity}</td>
                    <td className="px-4 py-3.5 text-[var(--color-ink-muted)]">
                      {item.lowStockThreshold}
                    </td>
                    <td className="px-4 py-3.5">
                      {low ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-tomato)]/30 bg-[var(--color-tomato)]/12 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-tomato)]">
                          <AlertTriangle className="h-3 w-3" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full border border-[var(--color-basil)]/30 bg-[var(--color-basil)]/12 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-basil)]">
                          In Stock
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <input
                          type="number"
                          min="0"
                          aria-label={`Stock quantity for ${item.name}`}
                          value={draftVal}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [item._id]: e.target.value,
                            }))
                          }
                          disabled={isSaving}
                          className="input-field w-24 py-1.5 px-2.5 text-right text-sm"
                        />
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleStockUpdate(item._id, draftVal)}
                          className="btn btn-outline py-1.5 px-3 text-xs"
                        >
                          {isSaving ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
