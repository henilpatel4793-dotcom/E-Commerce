import { create } from "zustand";
import client from "../api/client";

export const useAuth = create((set) => ({
  user: null,
  loading: true,

  // Called once on app load to restore session from the cookie
  fetchMe: async () => {
    try {
      const { data } = await client.get("/auth/me");
      set({ user: data.user, loading: false });
    } catch {
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const { data } = await client.post("/auth/login", { email, password });
    set({ user: data.user });
    return data.user;
  },

  register: async (payload) => {
    const { data } = await client.post("/auth/register", payload);
    set({ user: data.user });
    return data.user;
  },

  logout: async () => {
    await client.post("/auth/logout");
    set({ user: null });
  },

  setUser: (user) => set({ user }),
}));
