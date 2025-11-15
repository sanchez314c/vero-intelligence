/**
 * VERO Stores Barrel Export
 * Centralized exports for all Zustand stores
 */

// Auth store
export {
  useAuthStore,
  useUser,
  useIsAuthenticated,
  useAuthLoading,
  useAuthError,
  useToken,
  useHasRole,
  useIsAdmin,
  type User,
  type AuthState,
} from "./auth.store";

// UI store
export {
  useUIStore,
  useSidebarOpen,
  useSidebarCollapsed,
  useTheme,
  useActiveModal,
  useModalData,
  useToasts,
  useGlobalLoading,
  useCommandPaletteOpen,
  showToast,
  showSuccess,
  showError,
  showWarning,
  showInfo,
  type Toast,
  type ModalType,
  type CommandPaletteState,
  type UIState,
} from "./ui.store";
