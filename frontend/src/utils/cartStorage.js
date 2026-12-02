const CART_STORAGE_KEY = 'cart_items';

function isNonNegativeNumber(val) {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function isIngredientAvailable(ing) {
  if (!ing || typeof ing !== 'object' || typeof ing._id !== 'string' || !ing._id.trim()) {
    return false;
  }
  if (ing.isAvailable === false) return false;
  if (typeof ing.stockQuantity === 'number' && ing.stockQuantity <= 0) return false;
  return isNonNegativeNumber(ing.price);
}

export function getLineTotal(item) {
  return (item?.unitPrice ?? 0) * (item?.quantity ?? 0);
}

export function calculateCartTotals(items = []) {
  return items.reduce(
    (acc, item) => {
      const qty = Number.isInteger(item?.quantity) && item.quantity > 0 ? item.quantity : 0;
      const price = isNonNegativeNumber(item?.unitPrice) ? item.unitPrice : 0;
      acc.totalItems += qty;
      acc.subtotal += price * qty;
      return acc;
    },
    { totalItems: 0, subtotal: 0 }
  );
}

export function addMenuPizzaToList(items = [], pizza, quantity = 1) {
  if (!pizza || typeof pizza !== 'object' || typeof pizza._id !== 'string' || !pizza._id.trim()) {
    throw new Error('Valid pizza is required');
  }
  if (pizza.isAvailable === false) {
    throw new Error('Unavailable pizza cannot be added to cart');
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError('Quantity must be a positive integer');
  }
  if (!isNonNegativeNumber(pizza.price)) {
    throw new Error('Pizza price must be a valid non-negative number');
  }

  const id = `menu:${pizza._id}`;
  const existingIndex = items.findIndex((item) => item.id === id);

  if (existingIndex !== -1) {
    return items.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: item.quantity + quantity, unitPrice: pizza.price }
        : item
    );
  }

  return [
    ...items,
    {
      id,
      type: 'menu',
      pizza: pizza._id,
      name: pizza.name || 'Menu Pizza',
      imageUrl: pizza.imageUrl || '',
      category: pizza.category || 'Classic',
      quantity,
      unitPrice: pizza.price,
    },
  ];
}

export function addCustomPizzaToList(items = [], configuration) {
  const { base, sauce, cheese, vegetables = [], quantity = 1 } = configuration || {};

  if (!isIngredientAvailable(base) || !isIngredientAvailable(sauce) || !isIngredientAvailable(cheese)) {
    throw new Error('Custom pizza requires an available base, sauce, and cheese');
  }
  if (!Array.isArray(vegetables)) {
    throw new Error('Vegetables must be an array');
  }
  for (const veg of vegetables) {
    if (!isIngredientAvailable(veg)) {
      throw new Error('Selected vegetable is unavailable');
    }
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError('Quantity must be a positive integer');
  }

  const vegIds = Array.from(new Set(vegetables.map((v) => v._id))).sort();
  const id = `custom:${base._id}:${sauce._id}:${cheese._id}:${vegIds.join(',')}`;
  const unitPrice =
    base.price +
    sauce.price +
    cheese.price +
    vegetables.reduce((sum, v) => sum + v.price, 0);

  const existingIndex = items.findIndex((item) => item.id === id);
  if (existingIndex !== -1) {
    return items.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: item.quantity + quantity, unitPrice }
        : item
    );
  }

  return [
    ...items,
    {
      id,
      type: 'custom',
      name: `Custom Pizza (${base.name || 'Artisanal'})`,
      base: base._id,
      sauce: sauce._id,
      cheese: cheese._id,
      vegetables: vegIds,
      labels: {
        base: base.name || '',
        sauce: sauce.name || '',
        cheese: cheese.name || '',
        vegetables: vegetables.map((v) => v.name || '').filter(Boolean),
      },
      quantity,
      unitPrice,
    },
  ];
}

export function removeItemFromList(items = [], itemId) {
  return items.filter((item) => item.id !== itemId);
}

export function updateItemQuantityInList(items = [], itemId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError('Quantity must be at least 1');
  }
  return items.map((item) => (item.id === itemId ? { ...item, quantity } : item));
}

function isValidStoredItem(item) {
  if (!item || typeof item !== 'object' || typeof item.id !== 'string') return false;
  if (!Number.isInteger(item.quantity) || item.quantity < 1) return false;
  if (!isNonNegativeNumber(item.unitPrice)) return false;

  if (item.type === 'menu') {
    return typeof item.pizza === 'string' && item.pizza.trim().length > 0;
  }
  if (item.type === 'custom') {
    return (
      typeof item.base === 'string' &&
      typeof item.sauce === 'string' &&
      typeof item.cheese === 'string' &&
      Array.isArray(item.vegetables)
    );
  }
  return false;
}

export function readCartStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidStoredItem);
  } catch {
    return [];
  }
}

export function writeCartStorage(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage write errors
  }
}

export function clearCartStorage() {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Ignore storage remove errors
  }
}
