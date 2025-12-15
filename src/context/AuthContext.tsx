import { createContext, useEffect, useState, useCallback, useRef } from "react";
import type { ReactNode } from "react";
import apiClient from "../api/apiClient";

interface RegisterData {
  name: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}

interface User {
  userId: string;
  email: string;
  name: string;
  lastName?: string;
  phone?: string;
  sessionId?: string;
  roles?: string[];
  permissions?: string[];
}

interface AuthContextType {
  isAuthenticated: boolean;
  loading: boolean;
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const refreshTokenTimeoutRef = useRef<number | null>(null);

  // Función de logout (sin dependencias)
  const logout = async (): Promise<void> => {
    // Limpiar el timeout de refresh
    if (refreshTokenTimeoutRef.current) {
      clearTimeout(refreshTokenTimeoutRef.current);
    }

    try {
      // Intentar hacer logout en el backend
      // El backend eliminará las cookies automáticamente
      await apiClient.post("/auth/logout");
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      // Solo limpiar el estado de React, NO hay localStorage
      setIsAuthenticated(false);
      setUser(null);
    }
  };

  // Función para refrescar el token automáticamente (usando cookies)
  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      // El refreshToken se lee automáticamente de las cookies por el backend
      // Solo necesitamos enviar el userId del estado actual
      const currentUser = user;
      if (!currentUser?.userId) {
        console.log("No userId available for refresh");
        await logout();
        return false;
      }

      await apiClient.post("/auth/refresh-token", {
        userId: currentUser.userId,
        refreshToken: "", // No enviamos refreshToken, el backend lo lee de cookies
      });

      // Los nuevos tokens se establecen automáticamente en cookies por el backend
      return true;
    } catch (error) {
      console.error("Token refresh failed:", error);
      // Si falla el refresh, hacer logout
      await logout();
      return false;
    }
  }, [user]);

  // Programar el refresh automático cuando el usuario cambia
  useEffect(() => {
    if (isAuthenticated && user) {
      // Limpiar timeout anterior si existe
      if (refreshTokenTimeoutRef.current) {
        clearTimeout(refreshTokenTimeoutRef.current);
      }

      // Programar refresh para 55 minutos (5 minutos antes de expirar)
      const refreshTime = 55 * 60 * 1000; // 55 minutos en milisegundos
      refreshTokenTimeoutRef.current = setTimeout(() => {
        refreshToken();
      }, refreshTime);

      // Limpiar al desmontar
      return () => {
        if (refreshTokenTimeoutRef.current) {
          clearTimeout(refreshTokenTimeoutRef.current);
        }
      };
    }
  }, [isAuthenticated, user, refreshToken]);

  // Validar sesión al cargar (usando cookies)
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Llamar al backend para verificar la sesión actual
        // El backend lee el access_token de las cookies y devuelve los datos del usuario
        const response = await apiClient.get("/auth/me");

        // Mapear CurrentUserResponse del backend
        const userData: User = {
          userId: response.data.id.toString(), // Convertir Guid a string
          email: response.data.email,
          name: `${response.data.name} ${response.data.lastName}`, // Combinar nombre completo
          lastName: response.data.lastName,
          phone: response.data.phone,
          roles: response.data.roles,
          permissions: response.data.permissions,
        };

        setUser(userData);
        setIsAuthenticated(true);
        // El refresh automático se programa automáticamente en el useEffect de arriba
      } catch (error) {
        console.log("No active session or session expired");
        // No hay sesión válida, el usuario no está autenticado
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await apiClient.post("/auth/login", {
        email,
        password,
      });

      // Mapear LoginResponse del backend
      // IMPORTANTE: Ignoramos AccessToken y RefreshToken porque ya están en cookies httpOnly
      const {
        userId,
        sessionId,
        email: userEmail,
        name,
      } = response.data;

      // Con cookies: NO guardamos NADA en localStorage
      // El backend establece las cookies automáticamente (access_token, refresh_token)
      // Solo mantenemos los datos del usuario en el estado de React

      const userData: User = {
        userId: userId.toString(), // Convertir Guid a string
        email: userEmail,
        name,
        sessionId,
      };

      setUser(userData);
      setIsAuthenticated(true);
      // El refresh automático se programa automáticamente en el useEffect

      return { success: true };
    } catch (error: any) {
      console.error("Login failed:", error);
      setIsAuthenticated(false);
      setUser(null);

      // Extraer mensaje de error del backend
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Credenciales inválidas";

      return { success: false, error: errorMessage };
    }
  };

  const register = async (
    data: RegisterData
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      await apiClient.post("/auth/register", {
        name: data.name,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        phone: data.phone,
      });

      return { success: true };
    } catch (error: any) {
      console.error("Registration failed:", error);

      // Extraer mensaje de error del backend
      let errorMessage = "Error al registrar usuario";

      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        // Si es un error de validación con estructura de FluentValidation
        const errors = error.response.data.errors;
        errorMessage = errors
          .map((e: any) => e.messages?.join(", ") || e.message)
          .join(". ");
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      return { success: false, error: errorMessage };
    }
  };

  const value: AuthContextType = {
    isAuthenticated,
    loading,
    user,
    login,
    register,
    logout,
    refreshToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};