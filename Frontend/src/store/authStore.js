import { create } from "zustand";
import client, { AUTH_TOKEN_KEY } from "../api/client";

export const useAuth = create((set) => ({
  user: null,
  loading: true,

  fetchMe: async () => {
    try {
      const { data } = await client.get("/auth/me");
      set({ user: data.user, loading: false });
    } catch {
      try {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      } catch {
        // ignore
      }
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const { data } = await client.post("/auth/login", { email, password });
    if (data.token) {
      try {
        localStorage.setItem(AUTH_TOKEN_KEY, data.token);
      } catch {
        // ignore
      }
    }
    set({ user: data.user });
    return data.user;
  },

  register: async (payload) => {
    const { data } = await client.post("/auth/register", payload);
    if (data.token) {
      try {
        localStorage.setItem(AUTH_TOKEN_KEY, data.token);
      } catch {
        // ignore
      }
    }
    set({ user: data.user });
    return data.user;
  },

  logout: async () => {
    try {
      await client.post("/auth/logout");
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // ignore
    }
    set({ user: null });
  },

  setUser: (user) => set({ user }),
}));
