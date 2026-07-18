// Tracks recently viewed products (client-side) to power "Recommended for you".
const KEY = "homemart-history";

export const getHistory = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};

// Record a viewed product id (most-recent first, max 20, unique)
export const recordView = (productId) => {
  if (!productId) return;
  const id = String(productId);
  const list = [id, ...getHistory().filter((x) => x !== id)].slice(0, 20);
  localStorage.setItem(KEY, JSON.stringify(list));
};
