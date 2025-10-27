/**
 * PresenceAvatars Component
 * Displays who's online with stacked avatars
 */

"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { X, Users } from "lucide-react";
import { usePresence } from "../hooks/use-presence";
import type { UserPresence } from "../types";
import { PRESENCE_COLORS } from "../types";

interface PresenceAvatarsProps {
  caseId?: string;
  maxVisible?: number;
  className?: string;
}

export function PresenceAvatars({
  caseId,
  maxVisible = 5,
  className,
}: PresenceAvatarsProps) {
  const { users, isLoading, getActiveUsers } = usePresence({ caseId });
  const [showModal, setShowModal] = useState(false);

  const activeUsers = getActiveUsers();
  const visibleUsers = activeUsers.slice(0, maxVisible);
  const overflowCount = Math.max(0, activeUsers.length - maxVisible);

  if (isLoading) {
    return (
      <div className={clsx("flex items-center", className)}>
        <div className="w-8 h-8 rounded-full bg-surface-700 animate-pulse" />
      </div>
    );
  }

  if (activeUsers.length === 0) {
    return (
      <div
        className={clsx(
          "flex items-center gap-2 text-surface-500 text-sm",
          className,
        )}
      >
        <Users className="w-4 h-4" />
        <span>No one else online</span>
      </div>
    );
  }

  return (
    <>
      <div className={clsx("flex items-center", className)}>
        {/* Stacked avatars */}
        <div className="flex -space-x-2">
          {visibleUsers.map((user, index) => (
            <motion.div
              key={user.userId}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: index * 0.05 }}
              className="relative"
              style={{ zIndex: visibleUsers.length - index }}
            >
              <Avatar user={user} size="md" />
            </motion.div>
          ))}

          {/* Overflow indicator */}
          {overflowCount > 0 && (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={() => setShowModal(true)}
              className="relative z-0 w-8 h-8 rounded-full bg-surface-600 border-2 border-surface-800 flex items-center justify-center text-xs font-medium text-white hover:bg-surface-500 transition-colors"
            >
              +{overflowCount}
            </motion.button>
          )}
        </div>

        {/* Label */}
        <button
          onClick={() => setShowModal(true)}
          className="ml-3 text-sm text-surface-400 hover:text-surface-300 transition-colors"
        >
          {activeUsers.length} online
        </button>
      </div>

      {/* All users modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-surface-800 rounded-xl shadow-2xl border border-surface-700 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700">
                <h3 className="text-sm font-medium text-white">
                  Online Team Members ({activeUsers.length})
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-lg hover:bg-surface-700 transition-colors"
                >
                  <X className="w-4 h-4 text-surface-400" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {users.map((user) => (
                  <div
                    key={user.userId}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-700/50 transition-colors"
                  >
                    <Avatar user={user} size="lg" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {user.userName}
                      </div>
                      <div className="text-xs text-surface-500">
                        {user.currentView || "Browsing"}
                      </div>
                    </div>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: `${PRESENCE_COLORS[user.status]}20`,
                        color: PRESENCE_COLORS[user.status],
                      }}
                    >
                      {user.status.toLowerCase()}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

interface AvatarProps {
  user: UserPresence;
  size?: "sm" | "md" | "lg";
}

function Avatar({ user, size = "md" }: AvatarProps) {
  const sizeClasses = {
    sm: "w-6 h-6 text-2xs",
    md: "w-8 h-8 text-xs",
    lg: "w-10 h-10 text-sm",
  };

  const statusSizeClasses = {
    sm: "w-2 h-2 -bottom-0 -right-0",
    md: "w-2.5 h-2.5 -bottom-0.5 -right-0.5",
    lg: "w-3 h-3 -bottom-0.5 -right-0.5",
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="relative group">
      {user.userAvatar ? (
        <img
          src={user.userAvatar}
          alt={user.userName}
          className={clsx(
            "rounded-full border-2 border-surface-800 object-cover",
            sizeClasses[size],
          )}
        />
      ) : (
        <div
          className={clsx(
            "rounded-full border-2 border-surface-800 bg-vero-600 flex items-center justify-center font-medium text-white",
            sizeClasses[size],
          )}
        >
          {getInitials(user.userName)}
        </div>
      )}

      {/* Status indicator */}
      <div
        className={clsx(
          "absolute rounded-full border-2 border-surface-800",
          statusSizeClasses[size],
        )}
        style={{ backgroundColor: PRESENCE_COLORS[user.status] }}
      />

      {/* Tooltip */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-2 py-1 bg-surface-800 rounded text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
        {user.userName}
        <div
          className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0"
          style={{
            borderLeft: "4px solid transparent",
            borderRight: "4px solid transparent",
            borderTop: "4px solid rgb(39, 39, 42)",
          }}
        />
      </div>
    </div>
  );
}
