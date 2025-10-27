/**
 * Chat Interface Component
 * Dialogue conversation UI for adversarial challenges
 */

"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  User,
  Bot,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronDown,
  FileText,
  Copy,
  Check,
} from "lucide-react";
import { cn, formatRelativeTime, formatConfidence } from "@/lib/utils";
import { ReasoningChain, ReasoningStep, Citation } from "./reasoning-chain";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  confidenceDelta?: number;
  reasoning?: ReasoningStep[];
  citations?: Citation[];
}

export interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  onCitationClick?: (citation: Citation) => void;
  isLoading?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Message bubble component
 */
function MessageBubble({
  message,
  onCitationClick,
}: {
  message: ChatMessage;
  onCitationClick?: (citation: Citation) => void;
}): React.ReactElement {
  const [showReasoning, setShowReasoning] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const isUser = message.role === "user";

  // Copy message content
  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Get delta indicator
  const getDeltaIndicator = () => {
    if (message.confidenceDelta === undefined) return null;

    if (message.confidenceDelta > 0.01) {
      return {
        icon: TrendingUp,
        text: `+${formatConfidence(message.confidenceDelta)}`,
        color: "text-green-400",
        bgColor: "bg-green-900/30",
      };
    }
    if (message.confidenceDelta < -0.01) {
      return {
        icon: TrendingDown,
        text: formatConfidence(message.confidenceDelta),
        color: "text-red-400",
        bgColor: "bg-red-900/30",
      };
    }
    return {
      icon: Minus,
      text: "0%",
      color: "text-surface-400",
      bgColor: "bg-surface-800",
    };
  };

  const deltaInfo = getDeltaIndicator();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
          isUser ? "bg-vero-600" : "bg-surface-700",
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Bot className="w-4 h-4 text-vero-400" />
        )}
      </div>

      {/* Content */}
      <div
        className={cn(
          "flex-1 max-w-[80%] space-y-2",
          isUser ? "items-end" : "items-start",
        )}
      >
        {/* Message bubble */}
        <div
          className={cn(
            "relative group rounded-2xl px-4 py-3",
            isUser
              ? "bg-vero-600 text-white rounded-tr-md"
              : "bg-surface-800 text-surface-100 rounded-tl-md",
          )}
        >
          {/* Content */}
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {message.content}
          </div>

          {/* Copy button */}
          <button
            onClick={handleCopy}
            className={cn(
              "absolute top-2 right-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity",
              isUser ? "hover:bg-vero-500" : "hover:bg-surface-700",
            )}
          >
            {copied ? (
              <Check className="w-3 h-3" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        </div>

        {/* Delta and meta row */}
        <div
          className={cn(
            "flex items-center gap-3",
            isUser ? "flex-row-reverse" : "flex-row",
          )}
        >
          {/* Confidence delta */}
          {deltaInfo && (
            <span
              className={cn(
                "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs",
                deltaInfo.bgColor,
                deltaInfo.color,
              )}
            >
              <deltaInfo.icon className="w-3 h-3" />
              {deltaInfo.text}
            </span>
          )}

          {/* Timestamp */}
          <span className="text-2xs text-surface-500">
            {formatRelativeTime(message.timestamp)}
          </span>

          {/* Reasoning toggle */}
          {!isUser && message.reasoning && message.reasoning.length > 0 && (
            <button
              onClick={() => setShowReasoning(!showReasoning)}
              className="flex items-center gap-1 text-2xs text-vero-400 hover:text-vero-300 transition-colors"
            >
              <FileText className="w-3 h-3" />
              {showReasoning ? "Hide" : "Show"} reasoning
              <ChevronDown
                className={cn(
                  "w-3 h-3 transition-transform",
                  showReasoning && "rotate-180",
                )}
              />
            </button>
          )}
        </div>

        {/* Reasoning chain */}
        <AnimatePresence>
          {showReasoning && message.reasoning && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 rounded-lg bg-surface-850 border border-surface-700 mt-2">
                <ReasoningChain
                  steps={message.reasoning}
                  citations={message.citations ?? []}
                  onCitationClick={onCitationClick}
                  defaultExpanded={false}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/**
 * Typing indicator component
 */
function TypingIndicator(): React.ReactElement {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-3"
    >
      <div className="w-8 h-8 rounded-full bg-surface-700 flex items-center justify-center">
        <Bot className="w-4 h-4 text-vero-400" />
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-tl-md bg-surface-800">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full bg-surface-500"
              animate={{ y: [0, -5, 0] }}
              transition={{
                duration: 0.6,
                repeat: Infinity,
                delay: i * 0.2,
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Chat interface component
 */
export function ChatInterface({
  messages,
  onSendMessage,
  onCitationClick,
  isLoading = false,
  disabled = false,
  placeholder = "Type your message...",
  className,
}: ChatInterfaceProps): React.ReactElement {
  const [input, setInput] = React.useState("");
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Handle send
  const handleSend = () => {
    if (!input.trim() || isLoading || disabled) return;
    onSendMessage(input.trim());
    setInput("");
  };

  // Handle key press
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence mode="popLayout">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              onCitationClick={onCitationClick}
            />
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>{isLoading && <TypingIndicator />}</AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 p-4 border-t border-surface-800">
        <div className="flex items-end gap-3">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled || isLoading}
              rows={1}
              className={cn(
                "w-full px-4 py-3 rounded-xl border bg-surface-900",
                "text-surface-100 placeholder:text-surface-500",
                "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:border-transparent",
                "transition-colors duration-200 resize-none",
                "border-surface-700 hover:border-surface-600",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                "min-h-[48px] max-h-32",
              )}
              style={{
                height: "auto",
                minHeight: "48px",
              }}
            />
          </div>

          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading || disabled}
            className={cn(
              "p-3 rounded-xl transition-all",
              "bg-vero-600 text-white hover:bg-vero-500",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "disabled:hover:bg-vero-600",
            )}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>

        {/* Helper text */}
        <p className="mt-2 text-2xs text-surface-500 text-center">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

export default ChatInterface;
