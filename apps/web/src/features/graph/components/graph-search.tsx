/**
 * GraphSearch Component
 *
 * Search interface for finding entities in the graph
 */

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import type { D3Graph, D3Node, NodeType } from "../types";
import { NODE_COLORS, NODE_SHAPES } from "../types";

/**
 * Props for GraphSearch
 */
interface GraphSearchProps {
  graph: D3Graph;
  onSelectNode: (nodeId: string) => void;
  onCenterOnNode: (nodeId: string) => void;
  className?: string;
}

/**
 * Search result item
 */
interface SearchResult {
  node: D3Node;
  matchType: "label" | "alias";
  matchedText: string;
}

/**
 * Graph search component
 */
export function GraphSearch({
  graph,
  onSelectNode,
  onCenterOnNode,
  className,
}: GraphSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Search results
  const results = useMemo<SearchResult[]>(() => {
    if (!query.trim() || query.length < 2) return [];

    const lowerQuery = query.toLowerCase();
    const matches: SearchResult[] = [];

    graph.nodes.forEach((node) => {
      // Match on label
      if (node.label.toLowerCase().includes(lowerQuery)) {
        matches.push({
          node,
          matchType: "label",
          matchedText: node.label,
        });
        return;
      }

      // Match on aliases
      const matchedAlias = node.data.aliases?.find((alias) =>
        alias.toLowerCase().includes(lowerQuery),
      );
      if (matchedAlias) {
        matches.push({
          node,
          matchType: "alias",
          matchedText: matchedAlias,
        });
      }
    });

    // Sort by relevance (exact matches first, then by label length)
    return matches
      .sort((a, b) => {
        const aExact = a.matchedText.toLowerCase() === lowerQuery;
        const bExact = b.matchedText.toLowerCase() === lowerQuery;
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        return a.matchedText.length - b.matchedText.length;
      })
      .slice(0, 10);
  }, [query, graph.nodes]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [results]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen || results.length === 0) return;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % results.length);
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex(
            (prev) => (prev - 1 + results.length) % results.length,
          );
          break;
        case "Enter":
          e.preventDefault();
          if (results[selectedIndex]) {
            handleSelectResult(results[selectedIndex]);
          }
          break;
        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          inputRef.current?.blur();
          break;
      }
    },
    [isOpen, results, selectedIndex],
  );

  // Handle result selection
  const handleSelectResult = useCallback(
    (result: SearchResult) => {
      onSelectNode(result.node.id);
      onCenterOnNode(result.node.id);
      setQuery("");
      setIsOpen(false);
      inputRef.current?.blur();
    },
    [onSelectNode, onCenterOnNode],
  );

  // Scroll selected result into view
  useEffect(() => {
    if (resultsRef.current && isOpen) {
      const selectedElement = resultsRef.current.children[
        selectedIndex
      ] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: "nearest" });
      }
    }
  }, [selectedIndex, isOpen]);

  // Highlight matched text
  const highlightMatch = (text: string, query: string) => {
    if (!query) return text;

    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return text;

    return (
      <>
        {text.slice(0, index)}
        <mark className="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">
          {text.slice(index, index + query.length)}
        </mark>
        {text.slice(index + query.length)}
      </>
    );
  };

  return (
    <div className={clsx("relative", className)}>
      {/* Search input */}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            // Delay to allow click on results
            setTimeout(() => setIsOpen(false), 200);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search entities..."
          className={clsx(
            "w-full px-4 py-2 pl-10",
            "bg-white dark:bg-slate-800",
            "border border-slate-200 dark:border-slate-700",
            "rounded-lg",
            "text-sm text-slate-700 dark:text-slate-300",
            "placeholder-slate-400 dark:placeholder-slate-500",
            "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent",
            "transition-all",
          )}
        />
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
            clipRule="evenodd"
          />
        </svg>
        {query && (
          <button
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <svg
              className="w-3 h-3 text-slate-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Results dropdown */}
      {isOpen && results.length > 0 && (
        <div
          ref={resultsRef}
          className={clsx(
            "absolute top-full left-0 right-0 mt-1 z-50",
            "bg-white dark:bg-slate-800",
            "border border-slate-200 dark:border-slate-700",
            "rounded-lg shadow-lg",
            "max-h-80 overflow-y-auto",
          )}
        >
          {results.map((result, index) => (
            <button
              key={result.node.id}
              onClick={() => handleSelectResult(result)}
              className={clsx(
                "w-full flex items-center gap-3 px-4 py-3 text-left",
                "hover:bg-slate-50 dark:hover:bg-slate-700/50",
                "border-b border-slate-100 dark:border-slate-700 last:border-0",
                index === selectedIndex && "bg-slate-50 dark:bg-slate-700/50",
              )}
            >
              {/* Node type indicator */}
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm flex-shrink-0"
                style={{ backgroundColor: NODE_COLORS[result.node.type] }}
              >
                {getNodeIcon(result.node.type)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                  {result.matchType === "label"
                    ? highlightMatch(result.node.label, query)
                    : result.node.label}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="capitalize">
                    {result.node.type.toLowerCase()}
                  </span>
                  {result.matchType === "alias" && (
                    <>
                      <span className="text-slate-300 dark:text-slate-600">
                        |
                      </span>
                      <span>
                        Alias: {highlightMatch(result.matchedText, query)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Confidence */}
              <div
                className={clsx(
                  "text-xs font-medium px-2 py-1 rounded",
                  result.node.confidence >= 0.8
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : result.node.confidence >= 0.5
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
                )}
              >
                {Math.round(result.node.confidence * 100)}%
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No results message */}
      {isOpen && query.length >= 2 && results.length === 0 && (
        <div
          className={clsx(
            "absolute top-full left-0 right-0 mt-1 z-50",
            "bg-white dark:bg-slate-800",
            "border border-slate-200 dark:border-slate-700",
            "rounded-lg shadow-lg",
            "p-4 text-center",
          )}
        >
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No entities found matching "{query}"
          </p>
        </div>
      )}

      {/* Keyboard hint */}
      {isOpen && results.length > 0 && (
        <div className="absolute -bottom-6 left-0 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs">
              Enter
            </kbd>
            select
          </span>
          <span className="inline-flex items-center gap-1 ml-2">
            <kbd className="px-1 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs">
              Esc
            </kbd>
            close
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Get icon character for node type
 */
function getNodeIcon(type: NodeType): string {
  const icons: Record<string, string> = {
    PERSON: "\u{1F464}",
    ORGANIZATION: "\u{1F3E2}",
    LOCATION: "\u{1F4CD}",
    EVENT: "\u{1F4C5}",
    DOCUMENT: "\u{1F4C4}",
    CLAIM: "\u{26A0}",
  };
  return icons[type] || "\u{2022}";
}
