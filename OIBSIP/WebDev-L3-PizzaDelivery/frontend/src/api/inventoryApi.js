import apiClient from './client.js';

/**
 * Fetch available pizza builder ingredients grouped by category from GET /api/inventory/options.
 * Returns { base: [], sauce: [], cheese: [], vegetable: [] }.
 */
export async function fetchPizzaBuilderOptions({ signal } = {}) {
  const response = await apiClient.get('/inventory/options', { signal });
  const data = response.data;

  if (!data || data.success !== true || !data.options || typeof data.options !== 'object') {
    throw new Error(data?.message || 'Unexpected response from pizza builder options API');
  }

  return {
    base: Array.isArray(data.options.base) ? data.options.base : [],
    sauce: Array.isArray(data.options.sauce) ? data.options.sauce : [],
    cheese: Array.isArray(data.options.cheese) ? data.options.cheese : [],
    vegetable: Array.isArray(data.options.vegetable) ? data.options.vegetable : [],
  };
}
