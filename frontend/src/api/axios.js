import axios from 'axios';

// VITE_API_URL overrides; otherwise production builds use the deployed Render backend.
const rawBaseURL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? "https://uninext-backend.onrender.com" : "http://localhost:8080")
).replace(/\/+$/, "");

const api = axios.create({
<<<<<<< HEAD
  baseURL: rawBaseURL,
  withCredentials: true,
=======
  baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
>>>>>>> 3bccf7b2f5ed7491e5e0af6e7e2f7067c5520880
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const user = localStorage.getItem("user");
    if (user) {
      try {
        const { token } = JSON.parse(user);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (e) {
        console.error("Error parsing user token", e);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear user session on token expiration or invalid token
      const currentPath = window.location.pathname;
      if (currentPath !== "/login" && currentPath !== "/signup" && currentPath !== "/") {
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Turn an axios error into a message that tells the user what actually went wrong.
export const getErrorMessage = (err, fallback = "Something went wrong") => {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.request && !err.response) {
    return `Cannot reach the server at ${rawBaseURL}. Make sure the backend is running.`;
  }
  return fallback;
};

export default api;