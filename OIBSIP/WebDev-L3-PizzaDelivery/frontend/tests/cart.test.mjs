import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  addCustomPizzaToList,
  addMenuPizzaToList,
  calculateCartTotals,
  clearCartStorage,
  getLineTotal,
  readCartStorage,
  removeItemFromList,
  updateItemQuantityInList,
  writeCartStorage,
} from '../src/utils/cartStorage.js';

function createMockLocalStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

const sampleMenuPizza = {
  _id: '65f000000000000000000001',
  name: 'Margherita di Bufala',
  price: 449,
  imageUrl: '',
  category: 'Classic',
  isAvailable: true,
};

const unavailablePizza = {
  _id: '65f000000000000000000002',
  name: 'Truffle Bianco',
  price: 699,
  isAvailable: false,
};

const baseA = { _id: 'b1', name: 'Sourdough', category: 'base', price: 140, isAvailable: true };
const baseB = { _id: 'b2', name: 'Thin Roman', category: 'base', price: 120, isAvailable: true };
const sauceA = { _id: 's1', name: 'San Marzano', category: 'sauce', price: 60, isAvailable: true };
const cheeseA = { _id: 'c1', name: 'Fior di Latte', category: 'cheese', price: 95, isAvailable: true };
const vegA = { _id: 'v1', name: 'Basil', category: 'vegetable', price: 30, isAvailable: true };
const vegB = { _id: 'v2', name: 'Olives', category: 'vegetable', price: 55, isAvailable: true };
const outOfStockVeg = {
  _id: 'v3',
  name: 'Artichoke',
  category: 'vegetable',
  price: 70,
  isAvailable: true,
  stockQuantity: 0,
};

describe('Cart storage and operations', () => {
  beforeEach(() => {
    globalThis.localStorage = createMockLocalStorage();
  });

  it('1. adds a menu pizza', () => {
    const items = addMenuPizzaToList([], sampleMenuPizza, 1);
    assert.equal(items.length, 1);
    assert.equal(items[0].type, 'menu');
    assert.equal(items[0].pizza, sampleMenuPizza._id);
    assert.equal(items[0].quantity, 1);
    assert.equal(items[0].unitPrice, 449);
  });

  it('2. increases quantity when adding the same menu pizza again', () => {
    let items = addMenuPizzaToList([], sampleMenuPizza, 1);
    items = addMenuPizzaToList(items, sampleMenuPizza, 2);
    assert.equal(items.length, 1);
    assert.equal(items[0].quantity, 3);
    assert.equal(getLineTotal(items[0]), 449 * 3);
  });

  it('3. adds two different custom configurations as separate items', () => {
    let items = addCustomPizzaToList([], {
      base: baseA,
      sauce: sauceA,
      cheese: cheeseA,
      vegetables: [vegA],
      quantity: 1,
    });
    items = addCustomPizzaToList(items, {
      base: baseB,
      sauce: sauceA,
      cheese: cheeseA,
      vegetables: [vegA, vegB],
      quantity: 1,
    });
    assert.equal(items.length, 2);
    assert.equal(items[0].type, 'custom');
    assert.equal(items[0].unitPrice, 140 + 60 + 95 + 30);
    assert.equal(items[1].unitPrice, 120 + 60 + 95 + 30 + 55);
  });

  it('4. removes an item', () => {
    let items = addMenuPizzaToList([], sampleMenuPizza, 1);
    items = removeItemFromList(items, items[0].id);
    assert.equal(items.length, 0);
  });

  it('5. updates item quantity', () => {
    let items = addMenuPizzaToList([], sampleMenuPizza, 1);
    items = updateItemQuantityInList(items, items[0].id, 4);
    assert.equal(items[0].quantity, 4);
  });

  it('6. rejects quantity below 1', () => {
    const items = addMenuPizzaToList([], sampleMenuPizza, 1);
    assert.throws(() => updateItemQuantityInList(items, items[0].id, 0), RangeError);
    assert.throws(() => updateItemQuantityInList(items, items[0].id, -2), RangeError);
    assert.throws(() => addMenuPizzaToList([], sampleMenuPizza, 0), RangeError);
  });

  it('7 & 8. calculates subtotal and total item count correctly', () => {
    let items = addMenuPizzaToList([], sampleMenuPizza, 2); // 2 * 449 = 898
    items = addCustomPizzaToList(items, {
      base: baseA,
      sauce: sauceA,
      cheese: cheeseA,
      vegetables: [vegA],
      quantity: 1,
    }); // 1 * 325 = 325
    const totals = calculateCartTotals(items);
    assert.equal(totals.totalItems, 3);
    assert.equal(totals.subtotal, 898 + 325);
  });

  it('9 & 10. persists, restores after refresh, and clears cart', () => {
    const items = addMenuPizzaToList([], sampleMenuPizza, 2);
    writeCartStorage(items);
    const restored = readCartStorage();
    assert.equal(restored.length, 1);
    assert.equal(restored[0].quantity, 2);
    assert.equal(restored[0].pizza, sampleMenuPizza._id);

    clearCartStorage();
    assert.deepEqual(readCartStorage(), []);
  });

  it('11. rejects unavailable pizzas, out-of-stock ingredients, and incomplete custom configurations', () => {
    assert.throws(() => addMenuPizzaToList([], unavailablePizza, 1), /Unavailable pizza/);
    assert.throws(
      () => addCustomPizzaToList([], { base: baseA, sauce: sauceA, cheese: null, vegetables: [] }),
      /requires an available base, sauce, and cheese/
    );
    assert.throws(
      () =>
        addCustomPizzaToList([], {
          base: baseA,
          sauce: sauceA,
          cheese: cheeseA,
          vegetables: [outOfStockVeg],
        }),
      /unavailable/
    );
  });

  it('12. preserves MongoDB IDs, ingredient labels, and recalculates line totals/subtotal across updates and clear', () => {
    let items = addMenuPizzaToList([], sampleMenuPizza, 1);
    items = addCustomPizzaToList(items, {
      base: baseA,
      sauce: sauceA,
      cheese: cheeseA,
      vegetables: [vegA, vegB],
      quantity: 1,
    });

    // Custom item preserves MongoDB IDs and display labels
    const customItem = items.find((i) => i.type === 'custom');
    assert.equal(customItem.base, 'b1');
    assert.equal(customItem.sauce, 's1');
    assert.equal(customItem.cheese, 'c1');
    assert.deepEqual(customItem.vegetables, ['v1', 'v2']);
    assert.equal(customItem.labels.base, 'Sourdough');
    assert.equal(customItem.labels.sauce, 'San Marzano');
    assert.equal(customItem.labels.cheese, 'Fior di Latte');
    assert.deepEqual(customItem.labels.vegetables, ['Basil', 'Olives']);

    // Quantity update recalculates line total and subtotal
    items = updateItemQuantityInList(items, customItem.id, 3);
    const updatedCustom = items.find((i) => i.id === customItem.id);
    assert.equal(getLineTotal(updatedCustom), 380 * 3);
    assert.deepEqual(calculateCartTotals(items), {
      totalItems: 4,
      subtotal: 449 + 380 * 3,
    });

    // Removing menu item updates subtotal
    items = removeItemFromList(items, items[0].id);
    assert.deepEqual(calculateCartTotals(items), {
      totalItems: 3,
      subtotal: 380 * 3,
    });

    // Persistence + clear resets all values
    writeCartStorage(items);
    const restored = readCartStorage();
    assert.equal(restored.length, 1);
    assert.deepEqual(restored[0].vegetables, ['v1', 'v2']);

    clearCartStorage();
    const empty = readCartStorage();
    assert.deepEqual(empty, []);
    assert.deepEqual(calculateCartTotals(empty), { totalItems: 0, subtotal: 0 });
  });
});
