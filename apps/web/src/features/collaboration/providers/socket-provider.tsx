/**
 * Socket Provider
 * WebSocket context for real-time collaboration features
 */

"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { io, Socket } from "socket.io-client";
import type { SocketState, SocketRoom } from "../types";
import { SocketEvent } from "../types";

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:47231";
const RECONNECTION_ATTEMPTS = 5;
const RECONNECTION_DELAY = 1000;

interface SocketContextValue extends SocketState {
  socket: Socket | null;
  connect: () => void;
  disconnect: () => void;
  joinRoom: (room: SocketRoom) => void;
  leaveRoom: (room: SocketRoom) => void;
  emit: <T = unknown>(event: string, data: T) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

interface SocketProviderProps {
  children: React.ReactNode;
  autoConnect?: boolean;
}

export function SocketProvider({
  children,
  autoConnect = true,
}: SocketProviderProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [state, setState] = useState<SocketState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    lastPingAt: null,
  });
  const reconnectAttempts = useRef(0);
  const joinedRooms = useRef<Set<string>>(new Set());

  const getAuthToken = useCallback(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("vero_token");
    }
    return null;
  }, []);

  const connect = useCallback(() => {
    if (socket?.connected) return;

    setState((prev) => ({ ...prev, isConnecting: true, error: null }));

    const token = getAuthToken();
    if (!token) {
      setState((prev) => ({
        ...prev,
        isConnecting: false,
        error: new Error("No authentication token"),
      }));
      return;
    }

    const newSocket = io(SOCKET_URL, {
      path: "/collaboration",
      transports: ["websocket", "polling"],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: RECONNECTION_ATTEMPTS,
      reconnectionDelay: RECONNECTION_DELAY,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    newSocket.on(SocketEvent.CONNECT, () => {
      setState({
        isConnected: true,
        isConnecting: false,
        error: null,
        lastPingAt: new Date(),
      });
      reconnectAttempts.current = 0;

      // Rejoin previously joined rooms
      joinedRooms.current.forEach((roomKey) => {
        const [type, id] = roomKey.split(":");
        newSocket.emit("room:join", { type, id });
      });
    });

    newSocket.on(SocketEvent.DISCONNECT, (reason) => {
      setState((prev) => ({
        ...prev,
        isConnected: false,
        isConnecting: false,
      }));

      if (reason === "io server disconnect") {
        // Server initiated disconnect - don't auto reconnect
        newSocket.disconnect();
      }
    });

    newSocket.on("connect_error", (error) => {
      reconnectAttempts.current += 1;
      setState((prev) => ({
        ...prev,
        isConnected: false,
        isConnecting: reconnectAttempts.current < RECONNECTION_ATTEMPTS,
        error: error as Error,
      }));
    });

    newSocket.on("ping", () => {
      setState((prev) => ({ ...prev, lastPingAt: new Date() }));
    });

    setSocket(newSocket);
  }, [socket, getAuthToken]);

  const disconnect = useCallback(() => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
      joinedRooms.current.clear();
      setState({
        isConnected: false,
        isConnecting: false,
        error: null,
        lastPingAt: null,
      });
    }
  }, [socket]);

  const joinRoom = useCallback(
    (room: SocketRoom) => {
      if (socket?.connected) {
        const roomKey = `${room.type}:${room.id}`;
        if (!joinedRooms.current.has(roomKey)) {
          socket.emit("room:join", room);
          joinedRooms.current.add(roomKey);
        }
      }
    },
    [socket],
  );

  const leaveRoom = useCallback(
    (room: SocketRoom) => {
      if (socket?.connected) {
        const roomKey = `${room.type}:${room.id}`;
        if (joinedRooms.current.has(roomKey)) {
          socket.emit("room:leave", room);
          joinedRooms.current.delete(roomKey);
        }
      }
    },
    [socket],
  );

  const emit = useCallback(
    <T = unknown,>(event: string, data: T) => {
      if (socket?.connected) {
        socket.emit(event, data);
      }
    },
    [socket],
  );

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [autoConnect]); // Only run on mount

  // Handle token changes (login/logout)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "vero_token") {
        if (e.newValue) {
          // Token added - connect
          connect();
        } else {
          // Token removed - disconnect
          disconnect();
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [connect, disconnect]);

  const value: SocketContextValue = {
    socket,
    ...state,
    connect,
    disconnect,
    joinRoom,
    leaveRoom,
    emit,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket(): SocketContextValue {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}

/**
 * Hook to join a room automatically when component mounts
 */
export function useSocketRoom(room: SocketRoom | null) {
  const { joinRoom, leaveRoom, isConnected } = useSocket();

  useEffect(() => {
    if (room && isConnected) {
      joinRoom(room);
      return () => {
        leaveRoom(room);
      };
    }
  }, [room, isConnected, joinRoom, leaveRoom]);
}
