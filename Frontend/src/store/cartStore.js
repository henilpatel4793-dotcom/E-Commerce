import { create } from "zustand";
import { persist } from "zustand/middleware";

// Cart persists to localStorage so it survives page reloads (TICKET-03)
export const useCart = create(
  persist(
    (set, get) => ({
      items: [], // { productId, title, price, image, stock, qty }

      addToCart: (product, qty = 1) => {
        const items = [...get().items];
        const idx = items.findIndex((i) => i.productId === product._id);
        if (idx >= 0) {
          items[idx].qty += qty;
        } else {
          items.push({
            productId: product._id,
            title: product.title,
            price: product.price,
            image: product.images?.[0] || "",
            stock: product.stockQuantity,
            qty,
          });
        }
        set({ items });
      },

      removeFromCart: (productId, qty) => {
        const items = [...get().items];
        const idx = items.findIndex((i) => i.productId === productId);
        if (idx === -1) return 0;
        const currentQty = items[idx].qty;
        // If qty is not provided, remove the entire item
        if (qty === undefined || qty === null) {
          items.splice(idx, 1);
          set({ items });
          return 0;
        }
        const removeQty = Math.max(1, Number(qty) || 1);
        const newQty = Math.max(0, currentQty - removeQty);
        if (newQty === 0) {
          items.splice(idx, 1);
        } else {
          items[idx].qty = newQty;
        }
        set({ items });
        return newQty;
      },

      updateQty: (productId, qty) => {
        const items = get().items.map((i) =>
          i.productId === productId ? { ...i, qty: Math.max(1, qty) } : i
        );
        set({ items });
      },

      clearCart: () => set({ items: [] }),

      // Derived helpers
      count: () => get().items.reduce((n, i) => n + i.qty, 0),
      total: () => get().items.reduce((s, i) => s + i.price * i.qty, 0),
    }),
    { name: "shopai-cart" }
  )
);
