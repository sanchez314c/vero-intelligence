/**
 * NotificationBell Component
 * Notification dropdown with bell icon and badge
 */

"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";
import {
  Bell,
  X,
  Check,
  CheckCheck,
  Trash2,
  Settings,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useNotifications } from "../hooks/use-notifications";
import type { Notification, NotificationPriority } from "../types";

interface NotificationBellProps {
  className?: string;
}

const PRIORITY_COLORS: Record<NotificationPriority, string> = {
  URGENT: "bg-red-500",
  HIGH: "bg-orange-500",
  NORMAL: "bg-vero-500",
  LOW: "bg-surface-500",
};

export function NotificationBell({ className }: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    isMarkingRead,
  } = useNotifications({ limit: 10 });

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }

    if (notification.actionUrl) {
      // Navigate to action URL
      window.location.href = notification.actionUrl;
    }

    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className={clsx("relative", className)}>
      {/* Bell button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "relative p-2 rounded-lg transition-colors",
          isOpen
            ? "bg-surface-700 text-white"
            : "text-surface-400 hover:text-white hover:bg-surface-800",
        )}
      >
        <Bell className="w-5 h-5" />

        {/* Badge */}
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-medium"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </motion.span>
        )}
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-96 bg-surface-800 rounded-xl shadow-2xl border border-surface-700 overflow-hidden z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700">
              <h3 className="text-sm font-medium text-white">Notifications</h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllAsRead()}
                    disabled={isMarkingRead}
                    className="flex items-center gap-1 text-xs text-vero-400 hover:text-vero-300 disabled:opacity-50"
                  >
                    <CheckCheck className="w-3 h-3" />
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded hover:bg-surface-700 transition-colors"
                >
                  <X className="w-4 h-4 text-surface-400" />
                </button>
              </div>
            </div>

            {/* Notifications list */}
            <div className="max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-vero-500 animate-spin" />
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-12 text-center">
                  <Bell className="w-8 h-8 mx-auto text-surface-600 mb-2" />
                  <p className="text-sm text-surface-500">No notifications</p>
                </div>
              ) : (
                <div className="divide-y divide-surface-700">
                  {notifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onClick={() => handleNotificationClick(notification)}
                      onMarkRead={() => markAsRead(notification.id)}
                      onDelete={() => deleteNotification(notification.id)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-2 bg-surface-850 border-t border-surface-700">
              <button
                onClick={() => {
                  setIsOpen(false);
                  // Navigate to settings
                }}
                className="flex items-center gap-1 text-xs text-surface-400 hover:text-surface-300"
              >
                <Settings className="w-3 h-3" />
                Settings
              </button>
              <button
                onClick={() => {
                  setIsOpen(false);
                  // Navigate to all notifications
                }}
                className="flex items-center gap-1 text-xs text-vero-400 hover:text-vero-300"
              >
                View all
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface NotificationItemProps {
  notification: Notification;
  onClick: () => void;
  onMarkRead: () => void;
  onDelete: () => void;
}

function NotificationItem({
  notification,
  onClick,
  onMarkRead,
  onDelete,
}: NotificationItemProps) {
  const [showActions, setShowActions] = useState(false);

  return (
    <div
      className={clsx(
        "relative group",
        !notification.isRead && "bg-vero-500/5",
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <button
        onClick={onClick}
        className="w-full px-4 py-3 text-left hover:bg-surface-700/50 transition-colors"
      >
        <div className="flex items-start gap-3">
          {/* Priority indicator */}
          <div
            className={clsx(
              "w-2 h-2 rounded-full mt-1.5 flex-shrink-0",
              PRIORITY_COLORS[notification.priority],
            )}
          />

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p
                className={clsx(
                  "text-sm",
                  notification.isRead
                    ? "text-surface-400"
                    : "text-white font-medium",
                )}
              >
                {notification.title}
              </p>
              {!notification.isRead && (
                <span className="w-2 h-2 rounded-full bg-vero-500 flex-shrink-0 mt-1" />
              )}
            </div>
            <p className="text-xs text-surface-500 mt-0.5 line-clamp-2">
              {notification.message}
            </p>
            <div className="flex items-center gap-2 mt-1.5">
              {notification.actorName && (
                <span className="text-2xs text-surface-500">
                  by {notification.actorName}
                </span>
              )}
              <span className="text-2xs text-surface-600">
                {formatDistanceToNow(new Date(notification.createdAt), {
                  addSuffix: true,
                })}
              </span>
            </div>
          </div>
        </div>
      </button>

      {/* Quick actions */}
      <AnimatePresence>
        {showActions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-surface-700 rounded-lg p-1"
          >
            {!notification.isRead && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkRead();
                }}
                className="p-1.5 rounded hover:bg-surface-600 transition-colors"
                title="Mark as read"
              >
                <Check className="w-3.5 h-3.5 text-surface-400" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-1.5 rounded hover:bg-surface-600 transition-colors"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5 text-surface-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
