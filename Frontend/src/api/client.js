import axios from "axios";

// All requests go through the Vite proxy to the Express backend.
// withCredentials lets the HttpOnly auth cookie travel with requests.
const client = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

// Normalize error messages so UI can show them directly
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.message || err.message || "Something went wrong.";
    return Promise.reject(new Error(message));
  }
);

export default client;
