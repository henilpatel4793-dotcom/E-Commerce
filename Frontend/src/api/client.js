import axios from "axios";

export const AUTH_TOKEN_KEY = "shopzone-auth-token";

const client = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

// Attach Bearer token fallback alongside HttpOnly cookie so sessions also work
// seamlessly inside third-party preview iframes where cookies may be restricted.
client.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage errors
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.message || err.message || "Something went wrong.";
    return Promise.reject(new Error(message));
  }
);

export default client;
