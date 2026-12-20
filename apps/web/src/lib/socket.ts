/**
 * VERO Socket.io Client
 * Real-time communication for collaboration and agent updates
 */

import { io, Socket } from "socket.io-client";

/**
 * WebSocket server URL - connects to Gateway service
 */
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:47231";

/**
 * Socket.io connection options
 */
const SOCKET_OPTIONS = {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000,
  transports: ["websocket", "polling"],
};

/**
 * Server to Client event types for type safety
 */
export interface ServerToClientEvents {
  // Connection events
  connect: () => void;
  disconnect: (reason: string) => void;
  error: (error: Error) => void;

  // Case events
  "case:updated": (data: { caseId: string; updatedAt: string }) => void;
  "case:deleted": (data: { caseId: string }) => void;

  // Evidence events
  "evidence:created": (data: { caseId: string; evidenceId: string }) => void;
  "evidence:updated": (data: { caseId: string; evidenceId: string }) => void;
  "evidence:deleted": (data: { caseId: string; evidenceId: string }) => void;

  // Hypothesis events
  "hypothesis:created": (data: {
    caseId: string;
    hypothesisId: string;
  }) => void;
  "hypothesis:updated": (data: {
    caseId: string;
    hypothesisId: string;
  }) => void;
  "hypothesis:scored": (data: {
    caseId: string;
    hypothesisId: string;
    score: number;
  }) => void;

  // Graph events
  "graph:nodeAdded": (data: {
    caseId: string;
    nodeId: string;
    type: string;
  }) => void;
  "graph:edgeAdded": (data: { caseId: string; edgeId: string }) => void;
  "graph:updated": (data: { caseId: string }) => void;

  // Agent events
  "agent:started": (data: { taskId: string; type: string }) => void;
  "agent:progress": (data: {
    taskId: string;
    progress: number;
    message?: string;
  }) => void;
  "agent:completed": (data: { taskId: string; result: unknown }) => void;
  "agent:error": (data: { taskId: string; error: string }) => void;

  // Adversarial dialogue events
  "adversarial:response": (data: {
    sessionId: string;
    mode: string;
    content: string;
    isComplete: boolean;
  }) => void;

  // Collaboration events
  "user:joined": (data: {
    caseId: string;
    userId: string;
    username: string;
  }) => void;
  "user:left": (data: { caseId: string; userId: string }) => void;
  "cursor:moved": (data: { userId: string; x: number; y: number }) => void;

  // Notification events
  notification: (data: {
    id: string;
    type: "info" | "warning" | "error" | "success";
    title: string;
    message: string;
  }) => void;
}

/**
 * Client to Server event types
 */
export interface ClientToServerEvents {
  // Room management
  "join:case": (caseId: string) => void;
  "leave:case": (caseId: string) => void;

  // Presence
  "cursor:move": (data: { caseId: string; x: number; y: number }) => void;
  "presence:update": (data: { caseId: string; status: string }) => void;

  // Agent commands
  "agent:start": (data: {
    type: string;
    caseId: string;
    params?: Record<string, unknown>;
  }) => void;
  "agent:cancel": (data: { taskId: string }) => void;

  // Adversarial dialogue
  "adversarial:start": (data: {
    caseId: string;
    hypothesisId: string;
    mode: "steelman" | "stress-test" | "devils-advocate" | "socratic";
  }) => void;
  "adversarial:respond": (data: {
    sessionId: string;
    response: string;
  }) => void;
  "adversarial:end": (data: { sessionId: string }) => void;
}

/**
 * Typed Socket.io client
 */
export type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Singleton socket instance
 */
let socket: TypedSocket | null = null;

/**
 * Auth token getter — set via registerSocketAuthGetter() to avoid circular deps
 * and CJS require() in ESM context.
 */
let _tokenGetter: (() => string | null) | null = null;

export function registerSocketAuthGetter(getter: () => string | null): void {
  _tokenGetter = getter;
}

/**
 * Get auth token from registered getter or localStorage fallback
 */
function getAuthToken(): string | null {
  if (_tokenGetter) {
    return _tokenGetter();
  }
  return typeof window !== "undefined"
    ? localStorage.getItem("vero_token")
    : null;
}

/**
 * Get or create the socket connection
 */
export function getSocket(): TypedSocket {
  if (!socket) {
    socket = io(WS_URL, SOCKET_OPTIONS) as TypedSocket;
    setupSocketListeners(socket);
  }
  return socket;
}

/**
 * Connect to the WebSocket server with authentication
 */
export function connectSocket(): TypedSocket {
  const socketInstance = getSocket();
  const token = getAuthToken();

  if (token) {
    socketInstance.auth = { token };
  }

  if (!socketInstance.connected) {
    socketInstance.connect();
  }

  return socketInstance;
}

/**
 * Disconnect from the WebSocket server
 */
export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect();
  }
}

/**
 * Setup default socket event listeners
 */
function setupSocketListeners(socketInstance: TypedSocket): void {
  socketInstance.on("connect", () => {
    console.log("[Socket] Connected to VERO Gateway");
  });

  socketInstance.on("disconnect", (reason) => {
    console.log("[Socket] Disconnected:", reason);

    // Attempt reconnection for certain disconnect reasons
    if (reason === "io server disconnect") {
      // Server initiated disconnect, try to reconnect
      setTimeout(() => {
        connectSocket();
      }, 1000);
    }
  });

  socketInstance.on("error", (error) => {
    console.error("[Socket] Error:", error);
  });
}

/**
 * Join a case room for real-time updates
 */
export function joinCase(caseId: string): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("join:case", caseId);
    console.log(`[Socket] Joined case room: ${caseId}`);
  } else {
    // Queue join after connection
    socketInstance.once("connect", () => {
      socketInstance.emit("join:case", caseId);
      console.log(`[Socket] Joined case room after connect: ${caseId}`);
    });
    connectSocket();
  }
}

/**
 * Leave a case room
 */
export function leaveCase(caseId: string): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("leave:case", caseId);
    console.log(`[Socket] Left case room: ${caseId}`);
  }
}

/**
 * Start an agent task
 */
export function startAgentTask(
  type: string,
  caseId: string,
  params?: Record<string, unknown>,
): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("agent:start", { type, caseId, params });
    console.log(`[Socket] Started agent task: ${type} for case ${caseId}`);
  } else {
    console.warn("[Socket] Cannot start agent - not connected");
  }
}

/**
 * Cancel an agent task
 */
export function cancelAgentTask(taskId: string): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("agent:cancel", { taskId });
    console.log(`[Socket] Cancelled agent task: ${taskId}`);
  }
}

/**
 * Start an adversarial dialogue session
 */
export function startAdversarialDialogue(
  caseId: string,
  hypothesisId: string,
  mode: "steelman" | "stress-test" | "devils-advocate" | "socratic",
): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("adversarial:start", { caseId, hypothesisId, mode });
    console.log(
      `[Socket] Started ${mode} dialogue for hypothesis ${hypothesisId}`,
    );
  }
}

/**
 * Send response in adversarial dialogue
 */
export function respondToAdversarial(
  sessionId: string,
  response: string,
): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("adversarial:respond", { sessionId, response });
  }
}

/**
 * End adversarial dialogue session
 */
export function endAdversarialDialogue(sessionId: string): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("adversarial:end", { sessionId });
    console.log(`[Socket] Ended adversarial session: ${sessionId}`);
  }
}

/**
 * Update cursor position for collaboration
 */
export function updateCursorPosition(
  caseId: string,
  x: number,
  y: number,
): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("cursor:move", { caseId, x, y });
  }
}

/**
 * Update presence status
 */
export function updatePresence(caseId: string, status: string): void {
  const socketInstance = getSocket();
  if (socketInstance.connected) {
    socketInstance.emit("presence:update", { caseId, status });
  }
}

/**
 * Subscribe to a socket event with type safety
 * Returns unsubscribe function
 */
export function subscribeToEvent<K extends keyof ServerToClientEvents>(
  event: K,
  handler: ServerToClientEvents[K],
): () => void {
  const socketInstance = getSocket();
  socketInstance.on(event, handler as never);

  return () => {
    socketInstance.off(event, handler as never);
  };
}

/**
 * Check if socket is connected
 */
export function isSocketConnected(): boolean {
  return socket?.connected ?? false;
}

/**
 * Get socket connection state
 */
export function getSocketState(): {
  connected: boolean;
  id?: string;
  rooms: string[];
} {
  return {
    connected: socket?.connected ?? false,
    id: socket?.id,
    rooms: [], // Rooms are server-side only
  };
}

export default getSocket;
