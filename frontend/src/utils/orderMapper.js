/**
 * Transform CartContext items and deliveryAddress into the exact payload
 * accepted by POST /api/orders. Never includes client-side price fields.
 */
export function buildCreateOrderPayload(deliveryAddress, cartItems = []) {
  if (typeof deliveryAddress !== 'string' || !deliveryAddress.trim()) {
    throw new Error('Delivery address is required.');
  }

  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('Your cart must contain at least one item.');
  }

  const items = cartItems.map((item) => {
    if (!item || typeof item !== 'object') {
      throw new Error('Invalid cart item.');
    }

    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error('Item quantity must be at least 1.');
    }

    if (item.type === 'menu') {
      if (typeof item.pizza !== 'string' || !item.pizza.trim()) {
        throw new Error('Menu pizza ID is missing.');
      }
      return {
        type: 'menu',
        pizza: item.pizza,
        quantity: item.quantity,
      };
    }

    if (item.type === 'custom') {
      if (
        typeof item.base !== 'string' ||
        !item.base.trim() ||
        typeof item.sauce !== 'string' ||
        !item.sauce.trim() ||
        typeof item.cheese !== 'string' ||
        !item.cheese.trim()
      ) {
        throw new Error('Custom pizza is missing required ingredient IDs.');
      }

      return {
        type: 'custom',
        base: item.base,
        sauce: item.sauce,
        cheese: item.cheese,
        vegetables: Array.isArray(item.vegetables) ? [...item.vegetables] : [],
        quantity: item.quantity,
      };
    }

    throw new Error('Unsupported cart item type.');
  });

  return {
    deliveryAddress: deliveryAddress.trim(),
    items,
  };
}
