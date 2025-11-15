/**
 * VERO Auth Hook
 * Custom hook for authentication operations
 */

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { queryKeys, resetAllQueries } from "@/lib/query-client";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import {
  useAuthStore,
  useUser,
  useIsAuthenticated,
  useAuthLoading,
  useAuthError,
  type User,
} from "@/stores/auth.store";
import { showSuccess, showError } from "@/stores/ui.store";

/**
 * Login credentials interface
 */
interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Registration data interface
 */
interface RegisterData {
  email: string;
  password: string;
  name: string;
}

/**
 * Password change data interface
 */
interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
}

/**
 * Auth hook return type
 */
interface UseAuthReturn {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Queries
  isCheckingAuth: boolean;

  // Mutations
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (data: PasswordChangeData) => Promise<void>;

  // Loading states
  isLoginLoading: boolean;
  isRegisterLoading: boolean;
  isLogoutLoading: boolean;
  isPasswordChangeLoading: boolean;

  // Helpers
  clearError: () => void;
  refreshUser: () => Promise<void>;
}

/**
 * Custom hook for authentication
 */
export function useAuth(): UseAuthReturn {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Get state from Zustand store
  const user = useUser();
  const isAuthenticated = useIsAuthenticated();
  const isLoading = useAuthLoading();
  const error = useAuthError();

  // Get actions from store
  const {
    login: storeLogin,
    logout: storeLogout,
    setUser,
    setLoading,
    setError,
    clearError,
  } = useAuthStore();

  // Check auth status on mount
  const { isLoading: isCheckingAuth, refetch: refreshUser } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async () => {
      try {
        const userData = await apiClient.getCurrentUser();
        setUser(userData as User);
        return userData;
      } catch {
        // If check fails, clear auth state
        storeLogout();
        return null;
      }
    },
    enabled: isAuthenticated,
    staleTime: Infinity,
    retry: false,
  });

  // Connect socket when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      connectSocket();
    } else {
      disconnectSocket();
    }
  }, [isAuthenticated]);

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      setLoading(true);
      setError(null);
      return apiClient.login(credentials.email, credentials.password);
    },
    onSuccess: (data) => {
      storeLogin(data.user as User, data.accessToken, data.refreshToken);
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      showSuccess("Welcome back", "You have been logged in successfully");
      router.push("/dashboard");
    },
    onError: (err: Error) => {
      setError(err.message || "Login failed");
      showError("Login failed", err.message);
    },
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      setLoading(true);
      setError(null);
      return apiClient.register(data);
    },
    onSuccess: (data) => {
      storeLogin(data.user as User, data.accessToken, data.refreshToken);
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      showSuccess("Account created", "Welcome to VERO");
      router.push("/dashboard");
    },
    onError: (err: Error) => {
      setError(err.message || "Registration failed");
      showError("Registration failed", err.message);
    },
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiClient.logout();
    },
    onSuccess: () => {
      storeLogout();
      resetAllQueries();
      disconnectSocket();
      showSuccess("Logged out", "You have been logged out successfully");
      router.push("/login");
    },
    onError: () => {
      // Even if API call fails, clear local state
      storeLogout();
      resetAllQueries();
      disconnectSocket();
      router.push("/login");
    },
  });

  // Password change mutation
  const passwordChangeMutation = useMutation({
    mutationFn: async (data: PasswordChangeData) => {
      return apiClient.changePassword(data);
    },
    onSuccess: () => {
      showSuccess("Password changed", "Your password has been updated");
    },
    onError: (err: Error) => {
      showError("Password change failed", err.message);
    },
  });

  // Memoized handlers
  const login = useCallback(
    async (credentials: LoginCredentials) => {
      await loginMutation.mutateAsync(credentials);
    },
    [loginMutation],
  );

  const register = useCallback(
    async (data: RegisterData) => {
      await registerMutation.mutateAsync(data);
    },
    [registerMutation],
  );

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync();
  }, [logoutMutation]);

  const changePassword = useCallback(
    async (data: PasswordChangeData) => {
      await passwordChangeMutation.mutateAsync(data);
    },
    [passwordChangeMutation],
  );

  const handleRefreshUser = useCallback(async () => {
    await refetch();
  }, [refreshUser]);

  return {
    // State
    user,
    isAuthenticated,
    isLoading,
    error,

    // Queries
    isCheckingAuth,

    // Mutations
    login,
    register,
    logout,
    changePassword,

    // Loading states
    isLoginLoading: loginMutation.isPending,
    isRegisterLoading: registerMutation.isPending,
    isLogoutLoading: logoutMutation.isPending,
    isPasswordChangeLoading: passwordChangeMutation.isPending,

    // Helpers
    clearError,
    refreshUser: handleRefreshUser,
  };
}

/**
 * Hook to require authentication - redirects to login if not authenticated
 */
export function useRequireAuth(): UseAuthReturn {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!auth.isCheckingAuth && !auth.isAuthenticated) {
      router.push("/login");
    }
  }, [auth.isCheckingAuth, auth.isAuthenticated, router]);

  return auth;
}

/**
 * Hook to redirect authenticated users (for login/register pages)
 */
export function useRedirectIfAuthenticated(): UseAuthReturn {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!auth.isCheckingAuth && auth.isAuthenticated) {
      router.push("/dashboard");
    }
  }, [auth.isCheckingAuth, auth.isAuthenticated, router]);

  return auth;
}

export default useAuth;
