import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useCart = create(
  persist(
    (set, get) => ({
      items: [], // { productId, title, brand, price, mrp, image, stock, qty }
      savedItems: [], // "Save for later" items

      addToCart: (product, qty = 1) => {
        const items = [...get().items];
        const savedItems = get().savedItems.filter((s) => s.productId !== product._id);
        const idx = items.findIndex((i) => i.productId === product._id);
        const maxStock = Math.max(1, Number(product.stockQuantity ?? product.stock ?? 99));
        if (idx >= 0) {
          items[idx].qty = Math.min(maxStock, items[idx].qty + qty);
        } else {
          items.push({
            productId: product._id || product.productId,
            title: product.title,
            brand: product.brand || "",
            price: product.price,
            mrp: product.mrp || product.price,
            image: product.images?.[0] || product.image || "",
            stock: maxStock,
            qty: Math.min(maxStock, Math.max(1, qty)),
          });
        }
        set({ items, savedItems });
      },

      removeFromCart: (productId, qty) => {
        const items = [...get().items];
        const idx = items.findIndex((i) => i.productId === productId);
        if (idx === -1) return 0;
        if (qty === undefined || qty === null) {
          items.splice(idx, 1);
          set({ items });
          return 0;
        }
        const removeQty = Math.max(1, Number(qty) || 1);
        const newQty = Math.max(0, items[idx].qty - removeQty);
        if (newQty === 0) items.splice(idx, 1);
        else items[idx].qty = newQty;
        set({ items });
        return newQty;
      },

      updateQty: (productId, qty) => {
        if (qty <= 0) {
          set({ items: get().items.filter((i) => i.productId !== productId) });
          return;
        }
        const items = get().items.map((i) =>
          i.productId === productId
            ? { ...i, qty: Math.min(i.stock || 99, Math.max(1, qty)) }
            : i
        );
        set({ items });
      },

      saveForLater: (productId) => {
        const target = get().items.find((i) => i.productId === productId);
        if (!target) return;
        const items = get().items.filter((i) => i.productId !== productId);
        const savedItems = [
          target,
          ...get().savedItems.filter((s) => s.productId !== productId),
        ];
        set({ items, savedItems });
      },

      moveToCart: (productId) => {
        const target = get().savedItems.find((s) => s.productId === productId);
        if (!target) return;
        const savedItems = get().savedItems.filter((s) => s.productId !== productId);
        const items = [...get().items];
        const idx = items.findIndex((i) => i.productId === productId);
        if (idx >= 0) items[idx].qty += target.qty || 1;
        else items.push({ ...target, qty: target.qty || 1 });
        set({ items, savedItems });
      },

      removeSaved: (productId) => {
        set({ savedItems: get().savedItems.filter((s) => s.productId !== productId) });
      },

      clearCart: () => set({ items: [] }),

      count: () => get().items.reduce((n, i) => n + i.qty, 0),
      total: () => get().items.reduce((s, i) => s + i.price * i.qty, 0),
      savings: () =>
        get().items.reduce(
          (s, i) => s + Math.max(0, (i.mrp || i.price) - i.price) * i.qty,
          0
        ),
    }),
    { name: "shopzone-cart" }
  )
);
