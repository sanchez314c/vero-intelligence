/**
 * VERO Auth Store
 * Zustand store for authentication state management
 */

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

/**
 * User type for authenticated user data
 */
export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "analyst" | "reviewer" | "viewer";
  avatar?: string;
  createdAt: string;
  lastLoginAt?: string;
  preferences?: {
    theme?: "dark" | "light";
    notifications?: boolean;
    timezone?: string;
  };
}

/**
 * Auth state interface
 */
export interface AuthState {
  // State
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setTokens: (token: string, refreshToken: string) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  login: (user: User, token: string, refreshToken: string) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  clearError: () => void;
}

/**
 * Initial auth state
 */
const initialState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

/**
 * Auth store with persistence and devtools
 */
export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        /**
         * Set user data
         */
        setUser: (user) =>
          set({ user, isAuthenticated: !!user }, false, "auth/setUser"),

        /**
         * Set authentication tokens
         */
        setTokens: (token, refreshToken) =>
          set(
            { token, refreshToken, isAuthenticated: true },
            false,
            "auth/setTokens",
          ),

        /**
         * Set loading state
         */
        setLoading: (isLoading) => set({ isLoading }, false, "auth/setLoading"),

        /**
         * Set error state
         */
        setError: (error) =>
          set({ error, isLoading: false }, false, "auth/setError"),

        /**
         * Complete login action - sets user and tokens
         */
        login: (user, token, refreshToken) =>
          set(
            {
              user,
              token,
              refreshToken,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            },
            false,
            "auth/login",
          ),

        /**
         * Logout - clears all auth state
         */
        logout: () => {
          // Clear localStorage backup
          if (typeof window !== "undefined") {
            localStorage.removeItem("vero_token");
            localStorage.removeItem("vero-auth-storage");
          }
          set(initialState, false, "auth/logout");
        },

        /**
         * Update user data partially
         */
        updateUser: (updates) => {
          const currentUser = get().user;
          if (currentUser) {
            set(
              { user: { ...currentUser, ...updates } },
              false,
              "auth/updateUser",
            );
          }
        },

        /**
         * Clear error state
         */
        clearError: () => set({ error: null }, false, "auth/clearError"),
      }),
      {
        name: "vero-auth-storage",
        partialize: (state) => ({
          user: state.user,
          token: state.token,
          refreshToken: state.refreshToken,
          isAuthenticated: state.isAuthenticated,
        }),
      },
    ),
    { name: "AuthStore" },
  ),
);

/**
 * Selector hooks for optimized re-renders
 */
export const useUser = () => useAuthStore((state) => state.user);
export const useIsAuthenticated = () =>
  useAuthStore((state) => state.isAuthenticated);
export const useAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useAuthError = () => useAuthStore((state) => state.error);
export const useToken = () => useAuthStore((state) => state.token);

/**
 * Check if user has a specific role
 */
export const useHasRole = (roles: User["role"][]) =>
  useAuthStore((state) => state.user && roles.includes(state.user.role));

/**
 * Check if user is admin
 */
export const useIsAdmin = () =>
  useAuthStore((state) => state.user?.role === "admin");

export default useAuthStore;
