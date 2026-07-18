import { create } from "zustand";
import client from "../api/client";

// Global wishlist (server-backed). Holds product ids so the navbar badge,
// product cards and wishlist page all stay in sync.
export const useWishlist = create((set, get) => ({
  ids: [],

  fetch: async () => {
    try {
      const { data } = await client.get("/users/wishlist/ids");
      set({ ids: data.ids.map(String) });
    } catch {
      set({ ids: [] });
    }
  },

  toggle: async (productId) => {
    const { data } = await client.post(`/users/wishlist/${productId}`);
    set({ ids: data.wishlist.map(String) });
  },

  has: (productId) => get().ids.includes(String(productId)),
  count: () => get().ids.length,
  clear: () => set({ ids: [] }),
}));
