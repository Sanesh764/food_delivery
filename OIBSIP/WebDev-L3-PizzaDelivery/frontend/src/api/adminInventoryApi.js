import apiClient from './client.js';

function extractAdminInventoryError(err, fallbackMessage) {
  const message = err?.response?.data?.message || err?.message || fallbackMessage;
  const error = new Error(message);
  error.status = err?.response?.status ?? null;
  error.data = err?.response?.data ?? null;
  return error;
}

/**
 * Fetch all inventory items (admin only).
 * GET /api/inventory
 */
export async function fetchInventory({ signal } = {}) {
  try {
    const response = await apiClient.get('/inventory', { signal });
    const data = response.data;
    if (!data || data.success !== true || !Array.isArray(data.inventory)) {
      throw new Error(data?.message || 'Unexpected response from inventory API');
    }
    return {
      count: data.count ?? data.inventory.length,
      inventory: data.inventory,
    };
  } catch (err) {
    throw extractAdminInventoryError(err, 'Unable to load inventory.');
  }
}

/**
 * Fetch low-stock inventory items (admin only).
 * GET /api/inventory/low-stock
 */
export async function fetchLowStockInventory({ signal } = {}) {
  try {
    const response = await apiClient.get('/inventory/low-stock', { signal });
    const data = response.data;
    if (!data || data.success !== true || !Array.isArray(data.inventory)) {
      throw new Error(data?.message || 'Unexpected response from low-stock inventory API');
    }
    return {
      count: data.count ?? data.inventory.length,
      inventory: data.inventory,
    };
  } catch (err) {
    throw extractAdminInventoryError(err, 'Unable to load low-stock inventory.');
  }
}

/**
 * Create a new inventory ingredient (admin only).
 * POST /api/inventory
 */
export async function createInventoryItem(payload) {
  try {
    const response = await apiClient.post('/inventory', payload);
    const data = response.data;
    if (!data || data.success !== true || !data.inventory?._id) {
      throw new Error(data?.message || 'Unexpected response creating inventory item');
    }
    return data.inventory;
  } catch (err) {
    throw extractAdminInventoryError(err, 'Unable to create ingredient.');
  }
}

/**
 * Update stock quantity for an inventory item (admin only).
 * PATCH /api/inventory/:id/stock
 */
export async function updateInventoryStock(id, stockQuantity) {
  try {
    const response = await apiClient.patch(`/inventory/${id}/stock`, { stockQuantity });
    const data = response.data;
    if (!data || data.success !== true || !data.inventory?._id) {
      throw new Error(data?.message || 'Unexpected response updating inventory stock');
    }
    return data.inventory;
  } catch (err) {
    throw extractAdminInventoryError(err, 'Unable to update stock quantity.');
  }
}
