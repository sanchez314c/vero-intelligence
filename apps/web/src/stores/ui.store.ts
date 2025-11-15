/**
 * VERO UI Store
 * Zustand store for UI state management
 */

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

/**
 * Modal types for the application
 */
export type ModalType =
  | "create-case"
  | "edit-case"
  | "delete-case"
  | "add-evidence"
  | "edit-evidence"
  | "delete-evidence"
  | "create-hypothesis"
  | "edit-hypothesis"
  | "delete-hypothesis"
  | "user-settings"
  | "keyboard-shortcuts"
  | "confirm"
  | "alert"
  | null;

/**
 * Toast notification type
 */
export interface Toast {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
  duration?: number;
  dismissible?: boolean;
}

/**
 * Command palette state
 */
export interface CommandPaletteState {
  isOpen: boolean;
  query: string;
  recentCommands: string[];
}

/**
 * UI State interface
 */
export interface UIState {
  // Sidebar state
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;

  // Theme
  theme: "dark" | "light" | "system";

  // Modal state
  activeModal: ModalType;
  modalData: Record<string, unknown> | null;

  // Command palette
  commandPalette: CommandPaletteState;

  // Toasts
  toasts: Toast[];

  // Loading states
  globalLoading: boolean;
  loadingMessage: string | null;

  // Panel states
  rightPanelOpen: boolean;
  rightPanelContent: "details" | "activity" | "comments" | null;

  // View preferences
  caseListView: "grid" | "list" | "table";
  evidenceListView: "grid" | "list";

  // Actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  setTheme: (theme: "dark" | "light" | "system") => void;

  openModal: (type: ModalType, data?: Record<string, unknown>) => void;
  closeModal: () => void;

  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  setCommandPaletteQuery: (query: string) => void;
  addRecentCommand: (command: string) => void;

  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;

  setGlobalLoading: (loading: boolean, message?: string) => void;

  toggleRightPanel: () => void;
  setRightPanelContent: (
    content: "details" | "activity" | "comments" | null,
  ) => void;

  setCaseListView: (view: "grid" | "list" | "table") => void;
  setEvidenceListView: (view: "grid" | "list") => void;
}

/**
 * Generate unique toast ID
 */
function generateToastId(): string {
  return `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Initial UI state
 */
const initialState = {
  sidebarOpen: true,
  sidebarCollapsed: false,
  theme: "dark" as const,
  activeModal: null as ModalType,
  modalData: null,
  commandPalette: {
    isOpen: false,
    query: "",
    recentCommands: [],
  },
  toasts: [] as Toast[],
  globalLoading: false,
  loadingMessage: null,
  rightPanelOpen: false,
  rightPanelContent: null as "details" | "activity" | "comments" | null,
  caseListView: "grid" as const,
  evidenceListView: "grid" as const,
};

/**
 * UI store with persistence and devtools
 */
export const useUIStore = create<UIState>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // Sidebar actions
        toggleSidebar: () =>
          set(
            (state) => ({ sidebarOpen: !state.sidebarOpen }),
            false,
            "ui/toggleSidebar",
          ),

        setSidebarOpen: (open) =>
          set({ sidebarOpen: open }, false, "ui/setSidebarOpen"),

        setSidebarCollapsed: (collapsed) =>
          set({ sidebarCollapsed: collapsed }, false, "ui/setSidebarCollapsed"),

        // Theme actions
        setTheme: (theme) => {
          // Apply theme to document
          if (typeof document !== "undefined") {
            document.documentElement.classList.remove("dark", "light");
            if (theme === "system") {
              const prefersDark = window.matchMedia(
                "(prefers-color-scheme: dark)",
              ).matches;
              document.documentElement.classList.add(
                prefersDark ? "dark" : "light",
              );
            } else {
              document.documentElement.classList.add(theme);
            }
          }
          set({ theme }, false, "ui/setTheme");
        },

        // Modal actions
        openModal: (type, data = null) =>
          set({ activeModal: type, modalData: data }, false, "ui/openModal"),

        closeModal: () =>
          set({ activeModal: null, modalData: null }, false, "ui/closeModal"),

        // Command palette actions
        openCommandPalette: () =>
          set(
            (state) => ({
              commandPalette: { ...state.commandPalette, isOpen: true },
            }),
            false,
            "ui/openCommandPalette",
          ),

        closeCommandPalette: () =>
          set(
            (state) => ({
              commandPalette: {
                ...state.commandPalette,
                isOpen: false,
                query: "",
              },
            }),
            false,
            "ui/closeCommandPalette",
          ),

        setCommandPaletteQuery: (query) =>
          set(
            (state) => ({
              commandPalette: { ...state.commandPalette, query },
            }),
            false,
            "ui/setCommandPaletteQuery",
          ),

        addRecentCommand: (command) =>
          set(
            (state) => {
              const recentCommands = [
                command,
                ...state.commandPalette.recentCommands.filter(
                  (c) => c !== command,
                ),
              ].slice(0, 10);
              return {
                commandPalette: { ...state.commandPalette, recentCommands },
              };
            },
            false,
            "ui/addRecentCommand",
          ),

        // Toast actions
        addToast: (toast) => {
          const id = generateToastId();
          const newToast: Toast = {
            ...toast,
            id,
            duration: toast.duration ?? 5000,
            dismissible: toast.dismissible ?? true,
          };

          set(
            (state) => ({ toasts: [...state.toasts, newToast] }),
            false,
            "ui/addToast",
          );

          // Auto-remove toast after duration
          if (newToast.duration && newToast.duration > 0) {
            setTimeout(() => {
              get().removeToast(id);
            }, newToast.duration);
          }
        },

        removeToast: (id) =>
          set(
            (state) => ({
              toasts: state.toasts.filter((t) => t.id !== id),
            }),
            false,
            "ui/removeToast",
          ),

        clearToasts: () => set({ toasts: [] }, false, "ui/clearToasts"),

        // Global loading
        setGlobalLoading: (loading, message = null) =>
          set(
            { globalLoading: loading, loadingMessage: message },
            false,
            "ui/setGlobalLoading",
          ),

        // Right panel actions
        toggleRightPanel: () =>
          set(
            (state) => ({ rightPanelOpen: !state.rightPanelOpen }),
            false,
            "ui/toggleRightPanel",
          ),

        setRightPanelContent: (content) =>
          set(
            { rightPanelContent: content, rightPanelOpen: content !== null },
            false,
            "ui/setRightPanelContent",
          ),

        // View preferences
        setCaseListView: (view) =>
          set({ caseListView: view }, false, "ui/setCaseListView"),

        setEvidenceListView: (view) =>
          set({ evidenceListView: view }, false, "ui/setEvidenceListView"),
      }),
      {
        name: "vero-ui-storage",
        partialize: (state) => ({
          sidebarCollapsed: state.sidebarCollapsed,
          theme: state.theme,
          caseListView: state.caseListView,
          evidenceListView: state.evidenceListView,
          commandPalette: {
            recentCommands: state.commandPalette.recentCommands,
          },
        }),
      },
    ),
    { name: "UIStore" },
  ),
);

/**
 * Selector hooks for optimized re-renders
 */
export const useSidebarOpen = () => useUIStore((state) => state.sidebarOpen);
export const useSidebarCollapsed = () =>
  useUIStore((state) => state.sidebarCollapsed);
export const useTheme = () => useUIStore((state) => state.theme);
export const useActiveModal = () => useUIStore((state) => state.activeModal);
export const useModalData = () => useUIStore((state) => state.modalData);
export const useToasts = () => useUIStore((state) => state.toasts);
export const useGlobalLoading = () =>
  useUIStore((state) => state.globalLoading);
export const useCommandPaletteOpen = () =>
  useUIStore((state) => state.commandPalette.isOpen);

/**
 * Convenience function for showing toast notifications
 */
export function showToast(
  type: Toast["type"],
  title: string,
  message?: string,
): void {
  useUIStore.getState().addToast({ type, title, message });
}

/**
 * Convenience function for showing success toast
 */
export function showSuccess(title: string, message?: string): void {
  showToast("success", title, message);
}

/**
 * Convenience function for showing error toast
 */
export function showError(title: string, message?: string): void {
  showToast("error", title, message);
}

/**
 * Convenience function for showing warning toast
 */
export function showWarning(title: string, message?: string): void {
  showToast("warning", title, message);
}

/**
 * Convenience function for showing info toast
 */
export function showInfo(title: string, message?: string): void {
  showToast("info", title, message);
}

export default useUIStore;
