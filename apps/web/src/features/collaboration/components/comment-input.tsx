/**
 * CommentInput Component
 * Rich input for adding comments with @mentions
 */

"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { clsx } from "clsx";
import { Send, X, Loader2, AtSign } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { MentionSuggestion } from "../types";

interface CommentInputProps {
  initialValue?: string;
  onSubmit: (content: string, mentions?: string[]) => void;
  onCancel?: () => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
  isSubmitting?: boolean;
  placeholder?: string;
  showCancel?: boolean;
  className?: string;
}

export function CommentInput({
  initialValue = "",
  onSubmit,
  onCancel,
  onTypingStart,
  onTypingStop,
  isSubmitting = false,
  placeholder = "Add a comment...",
  showCancel = false,
  className,
}: CommentInputProps) {
  const [content, setContent] = useState(initialValue);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionPosition, setMentionPosition] = useState({ start: 0, end: 0 });
  const [selectedMentionIndex, setSelectedMentionIndex] = useState(0);
  const [mentions, setMentions] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const isTypingRef = useRef(false);

  // Fetch mention suggestions
  const { data: suggestions } = useQuery({
    queryKey: ["mentions", mentionQuery],
    queryFn: async () => {
      // In a real implementation, this would call the API
      // For now, return mock data
      return [
        { id: "1", name: "John Doe", email: "john@example.com" },
        { id: "2", name: "Jane Smith", email: "jane@example.com" },
        { id: "3", name: "Bob Wilson", email: "bob@example.com" },
      ].filter((u) =>
        mentionQuery
          ? u.name.toLowerCase().includes(mentionQuery.toLowerCase())
          : true,
      ) as MentionSuggestion[];
    },
    enabled: mentionQuery !== null && mentionQuery.length > 0,
  });

  // Handle typing indicators
  const handleTyping = useCallback(() => {
    if (!isTypingRef.current && onTypingStart) {
      isTypingRef.current = true;
      onTypingStart();
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current && onTypingStop) {
        isTypingRef.current = false;
        onTypingStop();
      }
    }, 2000);
  }, [onTypingStart, onTypingStop]);

  useEffect(() => {
    return () => {
      clearTimeout(typingTimeoutRef.current);
      if (isTypingRef.current && onTypingStop) {
        onTypingStop();
      }
    };
  }, [onTypingStop]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [content]);

  // Handle input changes
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const cursorPosition = e.target.selectionStart;
    setContent(value);
    handleTyping();

    // Check for @ mention
    const textBeforeCursor = value.slice(0, cursorPosition);
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

    if (mentionMatch) {
      const start = cursorPosition - mentionMatch[0].length;
      setMentionQuery(mentionMatch[1]);
      setMentionPosition({ start, end: cursorPosition });
      setSelectedMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  // Handle mention selection
  const handleSelectMention = (user: MentionSuggestion) => {
    const before = content.slice(0, mentionPosition.start);
    const after = content.slice(mentionPosition.end);
    const newContent = `${before}@${user.name} ${after}`;

    setContent(newContent);
    setMentions([...mentions, user.id]);
    setMentionQuery(null);

    // Focus and set cursor position
    if (textareaRef.current) {
      const newPosition = before.length + user.name.length + 2;
      textareaRef.current.focus();
      setTimeout(() => {
        textareaRef.current?.setSelectionRange(newPosition, newPosition);
      }, 0);
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Mention navigation
    if (mentionQuery !== null && suggestions && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedMentionIndex((i) => Math.min(i + 1, suggestions.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedMentionIndex((i) => Math.max(i - 1, 0));
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        handleSelectMention(suggestions[selectedMentionIndex]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }

    // Submit on Enter (without Shift)
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Handle submit
  const handleSubmit = () => {
    if (!content.trim() || isSubmitting) return;

    // Extract mentions from content
    const mentionRegex = /@(\w+\s\w+)/g;
    const extractedMentions: string[] = [];
    let match;
    while ((match = mentionRegex.exec(content)) !== null) {
      extractedMentions.push(match[1]);
    }

    onSubmit(content.trim(), mentions.length > 0 ? mentions : undefined);
    setContent("");
    setMentions([]);

    if (isTypingRef.current && onTypingStop) {
      isTypingRef.current = false;
      onTypingStop();
    }
  };

  return (
    <div className={clsx("relative", className)}>
      {/* Mention suggestions dropdown */}
      {mentionQuery !== null && suggestions && suggestions.length > 0 && (
        <div className="absolute bottom-full left-0 mb-2 w-64 bg-surface-700 rounded-lg shadow-xl border border-surface-600 overflow-hidden z-10">
          <div className="px-3 py-2 text-xs text-surface-400 border-b border-surface-600">
            <AtSign className="w-3 h-3 inline mr-1" />
            Mention someone
          </div>
          <div className="max-h-48 overflow-y-auto">
            {suggestions.map((user, index) => (
              <button
                key={user.id}
                onClick={() => handleSelectMention(user)}
                className={clsx(
                  "w-full flex items-center gap-3 px-3 py-2 text-left transition-colors",
                  index === selectedMentionIndex
                    ? "bg-vero-600/20 text-white"
                    : "text-surface-300 hover:bg-surface-600",
                )}
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-6 h-6 rounded-full"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-vero-600 flex items-center justify-center text-xs text-white">
                    {user.name.charAt(0)}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {user.name}
                  </div>
                  <div className="text-xs text-surface-500 truncate">
                    {user.email}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input container */}
      <div className="flex items-end gap-2 bg-surface-700 rounded-lg border border-surface-600 focus-within:border-vero-500 transition-colors">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isSubmitting}
          rows={1}
          className={clsx(
            "flex-1 px-3 py-2 bg-transparent text-sm text-white placeholder-surface-500",
            "focus:outline-none resize-none max-h-32",
            isSubmitting && "opacity-50",
          )}
        />

        {/* Actions */}
        <div className="flex items-center gap-1 pr-2 pb-2">
          {showCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="p-1.5 rounded-lg text-surface-400 hover:text-surface-300 hover:bg-surface-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!content.trim() || isSubmitting}
            className={clsx(
              "p-1.5 rounded-lg transition-colors",
              content.trim() && !isSubmitting
                ? "text-vero-400 hover:text-vero-300 hover:bg-vero-500/10"
                : "text-surface-500 cursor-not-allowed",
            )}
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Hint */}
      <div className="flex items-center justify-between mt-1 px-1">
        <span className="text-2xs text-surface-500">
          Press Enter to send, Shift+Enter for new line
        </span>
        <span className="text-2xs text-surface-500">Type @ to mention</span>
      </div>
    </div>
  );
}
