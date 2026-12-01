import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useLocationStore = create(
  persist(
    (set) => ({
      city: "Ahmedabad",
      pincode: "380009",
      setLocation: ({ city, pincode }) =>
        set({
          city: String(city || "India").trim(),
          pincode: String(pincode || "380009").trim(),
        }),
    }),
    { name: "shopzone-location" }
  )
);
