import apiClient from './client.js';

/**
 * Fetch all pizzas from GET /api/pizzas.
 * Returns the array of pizza objects from { success, count, pizzas }.
 */
export async function fetchPizzas({ signal } = {}) {
  const response = await apiClient.get('/pizzas', { signal });
  const data = response.data;

  if (!data || data.success !== true || !Array.isArray(data.pizzas)) {
    throw new Error(data?.message || 'Unexpected response from pizza menu API');
  }

  return data.pizzas;
}
