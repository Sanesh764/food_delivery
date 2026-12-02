export const INVENTORY_CATEGORIES = ['base', 'sauce', 'cheese', 'vegetable'];

export function isLowStock(item) {
  if (!item || typeof item !== 'object') return false;
  return Number(item.stockQuantity) < Number(item.lowStockThreshold);
}

export function filterInventoryItems(
  items = [],
  { category = 'all', lowStockOnly = false, search = '' } = {}
) {
  const normalizedSearch = String(search || '').trim().toLowerCase();

  return items.filter((item) => {
    if (category && category !== 'all' && item.category !== category) {
      return false;
    }
    if (lowStockOnly && !isLowStock(item)) {
      return false;
    }
    if (normalizedSearch && !String(item.name || '').toLowerCase().includes(normalizedSearch)) {
      return false;
    }
    return true;
  });
}

const NEXT_ORDER_STATUS = {
  'Order Received': 'In Kitchen',
  'In Kitchen': 'Sent to Delivery',
};

export function getNextOrderStatus(currentStatus) {
  return NEXT_ORDER_STATUS[currentStatus] || null;
}

export function canAdvanceOrderStatus(order) {
  if (!order || order.payment?.status !== 'paid') {
    return false;
  }
  return Boolean(getNextOrderStatus(order.orderStatus));
}
