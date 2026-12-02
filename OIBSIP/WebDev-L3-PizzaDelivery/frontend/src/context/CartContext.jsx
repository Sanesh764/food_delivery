import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addCustomPizzaToList,
  addMenuPizzaToList,
  calculateCartTotals,
  clearCartStorage,
  readCartStorage,
  removeItemFromList,
  updateItemQuantityInList,
  writeCartStorage,
} from '../utils/cartStorage.js';
import { CartContext } from './useCart.js';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readCartStorage());

  useEffect(() => {
    writeCartStorage(items);
  }, [items]);

  useEffect(() => {
    const handleStorageSync = (event) => {
      if (event.key === 'cart_items' || event.key === null) {
        setItems(readCartStorage());
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  const addMenuPizza = useCallback((pizza, quantity = 1) => {
    setItems((prev) => addMenuPizzaToList(prev, pizza, quantity));
  }, []);

  const addCustomPizza = useCallback((configuration) => {
    setItems((prev) => addCustomPizzaToList(prev, configuration));
  }, []);

  const removeItem = useCallback((itemId) => {
    setItems((prev) => removeItemFromList(prev, itemId));
  }, []);

  const updateQuantity = useCallback((itemId, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) {
      return false;
    }
    setItems((prev) => updateItemQuantityInList(prev, itemId, quantity));
    return true;
  }, []);

  const clearCart = useCallback(() => {
    clearCartStorage();
    setItems([]);
  }, []);

  const value = useMemo(() => {
    const { totalItems, subtotal } = calculateCartTotals(items);
    return {
      items,
      totalItems,
      subtotal,
      addMenuPizza,
      addCustomPizza,
      removeItem,
      updateQuantity,
      clearCart,
    };
  }, [items, addMenuPizza, addCustomPizza, removeItem, updateQuantity, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
