/**
 * usePresence Hook
 * Manages real-time presence via WebSocket connection
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import type { UserPresence, PresenceStatus } from "../types";
import { SocketEvent } from "../types";
import { useSocket } from "../providers/socket-provider";

interface UsePresenceOptions {
  caseId?: string;
  updateInterval?: number;
}

interface UsePresenceReturn {
  users: UserPresence[];
  currentUserStatus: PresenceStatus;
  isLoading: boolean;
  error: Error | null;
  setStatus: (status: PresenceStatus) => void;
  getActiveUsers: () => UserPresence[];
  getUserById: (userId: string) => UserPresence | undefined;
}

export function usePresence({
  caseId,
  updateInterval = 30000,
}: UsePresenceOptions = {}): UsePresenceReturn {
  const { socket, isConnected } = useSocket();
  const [users, setUsers] = useState<UserPresence[]>([]);
  const [currentUserStatus, setCurrentUserStatus] =
    useState<PresenceStatus>("ACTIVE");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Handle presence list updates
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handlePresenceList = (data: { users: UserPresence[] }) => {
      setUsers(data.users);
      setIsLoading(false);
    };

    const handlePresenceJoin = (user: UserPresence) => {
      setUsers((prev) => {
        const existing = prev.find((u) => u.userId === user.userId);
        if (existing) {
          return prev.map((u) => (u.userId === user.userId ? user : u));
        }
        return [...prev, user];
      });
    };

    const handlePresenceLeave = (data: { userId: string }) => {
      setUsers((prev) => prev.filter((u) => u.userId !== data.userId));
    };

    const handlePresenceUpdate = (user: UserPresence) => {
      setUsers((prev) =>
        prev.map((u) => (u.userId === user.userId ? { ...u, ...user } : u)),
      );
    };

    socket.on(SocketEvent.PRESENCE_LIST, handlePresenceList);
    socket.on(SocketEvent.PRESENCE_JOIN, handlePresenceJoin);
    socket.on(SocketEvent.PRESENCE_LEAVE, handlePresenceLeave);
    socket.on(SocketEvent.PRESENCE_UPDATE, handlePresenceUpdate);

    // Request initial presence list
    socket.emit(SocketEvent.PRESENCE_LIST, { caseId });

    return () => {
      socket.off(SocketEvent.PRESENCE_LIST, handlePresenceList);
      socket.off(SocketEvent.PRESENCE_JOIN, handlePresenceJoin);
      socket.off(SocketEvent.PRESENCE_LEAVE, handlePresenceLeave);
      socket.off(SocketEvent.PRESENCE_UPDATE, handlePresenceUpdate);
    };
  }, [socket, isConnected, caseId]);

  // Handle idle detection
  useEffect(() => {
    if (!socket || !isConnected) return;

    let idleTimer: NodeJS.Timeout;
    let awayTimer: NodeJS.Timeout;

    const resetTimers = () => {
      clearTimeout(idleTimer);
      clearTimeout(awayTimer);

      if (currentUserStatus !== "ACTIVE") {
        setCurrentUserStatus("ACTIVE");
        socket.emit(SocketEvent.PRESENCE_UPDATE, { status: "ACTIVE" });
      }

      // Set idle after 2 minutes
      idleTimer = setTimeout(() => {
        setCurrentUserStatus("IDLE");
        socket.emit(SocketEvent.PRESENCE_UPDATE, { status: "IDLE" });
      }, 120000);

      // Set away after 5 minutes
      awayTimer = setTimeout(() => {
        setCurrentUserStatus("AWAY");
        socket.emit(SocketEvent.PRESENCE_UPDATE, { status: "AWAY" });
      }, 300000);
    };

    const events = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
    ];
    events.forEach((event) => document.addEventListener(event, resetTimers));
    resetTimers();

    return () => {
      events.forEach((event) =>
        document.removeEventListener(event, resetTimers),
      );
      clearTimeout(idleTimer);
      clearTimeout(awayTimer);
    };
  }, [socket, isConnected, currentUserStatus]);

  // Periodic heartbeat
  useEffect(() => {
    if (!socket || !isConnected) return;

    const interval = setInterval(() => {
      socket.emit(SocketEvent.PRESENCE_UPDATE, {
        status: currentUserStatus,
        caseId,
        lastActiveAt: new Date(),
      });
    }, updateInterval);

    return () => clearInterval(interval);
  }, [socket, isConnected, currentUserStatus, caseId, updateInterval]);

  const setStatus = useCallback(
    (status: PresenceStatus) => {
      setCurrentUserStatus(status);
      if (socket && isConnected) {
        socket.emit(SocketEvent.PRESENCE_UPDATE, { status });
      }
    },
    [socket, isConnected],
  );

  const getActiveUsers = useCallback(() => {
    return users.filter((u) => u.status === "ACTIVE" || u.status === "IDLE");
  }, [users]);

  const getUserById = useCallback(
    (userId: string) => {
      return users.find((u) => u.userId === userId);
    },
    [users],
  );

  return {
    users,
    currentUserStatus,
    isLoading,
    error,
    setStatus,
    getActiveUsers,
    getUserById,
  };
}
