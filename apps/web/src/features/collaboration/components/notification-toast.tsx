/**
 * NotificationToast Component
 * Toast notifications for real-time events
 */

"use client";

import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import {
  X,
  CheckCircle,
  AlertCircle,
  Info,
  AlertTriangle,
  Bell,
} from "lucide-react";
import { useSocket } from "../providers/socket-provider";
import { SocketEvent } from "../types";
import type { Notification, NotificationPriority } from "../types";

interface Toast {
  id: string;
  type: "success" | "error" | "warning" | "info" | "notification";
  title: string;
  message?: string;
  priority?: NotificationPriority;
  duration?: number;
  actionUrl?: string;
}

const TOAST_ICONS = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  notification: Bell,
};

const TOAST_COLORS = {
  success: "bg-green-500/10 border-green-500/30 text-green-400",
  error: "bg-red-500/10 border-red-500/30 text-red-400",
  warning: "bg-yellow-500/10 border-yellow-500/30 text-yellow-400",
  info: "bg-blue-500/10 border-blue-500/30 text-blue-400",
  notification: "bg-vero-500/10 border-vero-500/30 text-vero-400",
};

const PRIORITY_DURATIONS: Record<NotificationPriority, number> = {
  URGENT: 10000,
  HIGH: 7000,
  NORMAL: 5000,
  LOW: 3000,
};

interface NotificationToastProviderProps {
  children: React.ReactNode;
}

export function NotificationToastProvider({
  children,
}: NotificationToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const { socket, isConnected } = useSocket();

  const addToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const duration =
      toast.duration ?? PRIORITY_DURATIONS[toast.priority ?? "NORMAL"];

    setToasts((prev) => [...prev, { ...toast, id }]);

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Listen for real-time notifications
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleNewNotification = (notification: Notification) => {
      addToast({
        type: "notification",
        title: notification.title,
        message: notification.message,
        priority: notification.priority,
        actionUrl: notification.actionUrl,
      });
    };

    socket.on(SocketEvent.NOTIFICATION_NEW, handleNewNotification);

    return () => {
      socket.off(SocketEvent.NOTIFICATION_NEW, handleNewNotification);
    };
  }, [socket, isConnected, addToast]);

  // Expose addToast globally
  useEffect(() => {
    (window as unknown as { showToast: typeof addToast }).showToast = addToast;
  }, [addToast]);

  return (
    <>
      {children}

      {/* Toast container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <ToastItem
              key={toast.id}
              toast={toast}
              onClose={() => removeToast(toast.id)}
            />
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

interface ToastItemProps {
  toast: Toast;
  onClose: () => void;
}

function ToastItem({ toast, onClose }: ToastItemProps) {
  const Icon = TOAST_ICONS[toast.type];
  const colorClass = TOAST_COLORS[toast.type];

  const handleClick = () => {
    if (toast.actionUrl) {
      window.location.href = toast.actionUrl;
    }
    onClose();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.95 }}
      transition={{ type: "spring", damping: 25, stiffness: 350 }}
      className={clsx(
        "relative flex items-start gap-3 p-4 rounded-xl border backdrop-blur-sm shadow-lg cursor-pointer",
        colorClass,
        toast.actionUrl && "hover:bg-white/5",
      )}
      onClick={handleClick}
    >
      {/* Icon */}
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white">{toast.title}</p>
        {toast.message && (
          <p className="text-xs text-surface-400 mt-0.5 line-clamp-2">
            {toast.message}
          </p>
        )}
        {toast.actionUrl && (
          <p className="text-xs text-vero-400 mt-1">Click to view</p>
        )}
      </div>

      {/* Close button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="p-1 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0"
      >
        <X className="w-4 h-4 text-surface-400" />
      </button>

      {/* Progress bar */}
      <motion.div
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{
          duration:
            (toast.duration ?? PRIORITY_DURATIONS[toast.priority ?? "NORMAL"]) /
            1000,
          ease: "linear",
        }}
        className="absolute bottom-0 left-0 right-0 h-0.5 bg-current origin-left rounded-b-xl opacity-30"
      />
    </motion.div>
  );
}

/**
 * Utility function to show toast from anywhere
 */
export function showToast(toast: Omit<Toast, "id">) {
  const showToastFn = (
    window as unknown as { showToast?: (t: Omit<Toast, "id">) => void }
  ).showToast;
  if (showToastFn) {
    showToastFn(toast);
  } else {
    console.warn("Toast provider not mounted");
  }
}

/**
 * Convenience methods
 */
export const toast = {
  success: (title: string, message?: string) =>
    showToast({ type: "success", title, message }),
  error: (title: string, message?: string) =>
    showToast({ type: "error", title, message }),
  warning: (title: string, message?: string) =>
    showToast({ type: "warning", title, message }),
  info: (title: string, message?: string) =>
    showToast({ type: "info", title, message }),
  notification: (
    title: string,
    message?: string,
    priority?: NotificationPriority,
  ) => showToast({ type: "notification", title, message, priority }),
};
