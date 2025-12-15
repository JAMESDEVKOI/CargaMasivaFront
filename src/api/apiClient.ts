import axios, { type AxiosError, type AxiosResponse } from "axios";

const API_URL = import.meta.env.VITE_API_GATEWAY_URL;

const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true, // ← IMPORTANTE: Envía cookies automáticamente
  headers: {
    "Content-Type": "application/json",
  },
});

// Ya NO necesitamos interceptor de request porque las cookies se envían automáticamente
// El backend lee el token de la cookie "access_token"

// Interceptor para manejar respuestas 401 (Unauthorized)
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    if (error.response && error.response.status === 401) {
      // Solo redirigir si NO estamos ya en login o register
      const currentPath = window.location.pathname;
      if (currentPath !== "/login" && currentPath !== "/register" && currentPath !== "/") {
        // Si el token expira o es inválido, redirigir a login
        // El backend automáticamente elimina las cookies
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
