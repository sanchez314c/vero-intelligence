/**
 * GraphLegend Component
 *
 * Legend showing node type colors and meanings
 */

"use client";

import { clsx } from "clsx";
import type { NodeType } from "../types";
import { NODE_COLORS, NODE_SHAPES } from "../types";

/**
 * Props for GraphLegend
 */
interface GraphLegendProps {
  activeTypes?: NodeType[];
  onToggleType?: (type: NodeType) => void;
  compact?: boolean;
  className?: string;
}

/**
 * Node type configuration
 */
const NODE_TYPE_CONFIG: {
  type: NodeType;
  label: string;
  description: string;
}[] = [
  { type: "PERSON", label: "Person", description: "Individuals" },
  {
    type: "ORGANIZATION",
    label: "Organization",
    description: "Companies, groups",
  },
  { type: "LOCATION", label: "Location", description: "Places, addresses" },
  { type: "EVENT", label: "Event", description: "Meetings, incidents" },
  { type: "DOCUMENT", label: "Document", description: "Files, reports" },
  { type: "CLAIM", label: "Claim", description: "Statements, allegations" },
];

/**
 * Render shape SVG based on node type
 */
function ShapeIcon({
  shape,
  color,
  size = 16,
}: {
  shape: (typeof NODE_SHAPES)[NodeType];
  color: string;
  size?: number;
}) {
  const half = size / 2;

  switch (shape) {
    case "circle":
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={half} cy={half} r={half - 1} fill={color} />
        </svg>
      );

    case "rect":
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <rect
            x={1}
            y={1}
            width={size - 2}
            height={size - 2}
            rx={2}
            fill={color}
          />
        </svg>
      );

    case "diamond":
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <polygon
            points={`${half},1 ${size - 1},${half} ${half},${size - 1} 1,${half}`}
            fill={color}
          />
        </svg>
      );

    case "hexagon":
      const hexPoints = Array.from({ length: 6 }, (_, i) => {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const r = half - 1;
        return `${half + r * Math.cos(angle)},${half + r * Math.sin(angle)}`;
      }).join(" ");
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <polygon points={hexPoints} fill={color} />
        </svg>
      );

    case "triangle":
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <polygon
            points={`${half},1 ${size - 1},${size - 1} 1,${size - 1}`}
            fill={color}
          />
        </svg>
      );

    default:
      return null;
  }
}

/**
 * Graph legend component
 */
export function GraphLegend({
  activeTypes,
  onToggleType,
  compact = false,
  className,
}: GraphLegendProps) {
  const allActive =
    !activeTypes || activeTypes.length === NODE_TYPE_CONFIG.length;

  if (compact) {
    return (
      <div
        className={clsx(
          "flex flex-wrap gap-3 p-3",
          "bg-white dark:bg-slate-800",
          "border border-slate-200 dark:border-slate-700",
          "rounded-lg shadow-sm",
          className,
        )}
      >
        {NODE_TYPE_CONFIG.map(({ type, label }) => {
          const isActive = !activeTypes || activeTypes.includes(type);

          return (
            <button
              key={type}
              onClick={() => onToggleType?.(type)}
              className={clsx(
                "flex items-center gap-1.5 transition-opacity",
                !isActive && "opacity-40",
              )}
              title={label}
            >
              <ShapeIcon
                shape={NODE_SHAPES[type]}
                color={NODE_COLORS[type]}
                size={14}
              />
              <span className="text-xs text-slate-600 dark:text-slate-400">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={clsx(
        "flex flex-col gap-2 p-4",
        "bg-white dark:bg-slate-800",
        "border border-slate-200 dark:border-slate-700",
        "rounded-lg shadow-sm",
        className,
      )}
    >
      <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
        Node Types
      </h4>

      <div className="space-y-1">
        {NODE_TYPE_CONFIG.map(({ type, label, description }) => {
          const isActive = !activeTypes || activeTypes.includes(type);

          return (
            <button
              key={type}
              onClick={() => onToggleType?.(type)}
              className={clsx(
                "w-full flex items-center gap-3 p-2 rounded",
                "hover:bg-slate-50 dark:hover:bg-slate-700/50",
                "transition-all",
                !isActive && "opacity-40",
              )}
            >
              <ShapeIcon
                shape={NODE_SHAPES[type]}
                color={NODE_COLORS[type]}
                size={20}
              />
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {description}
                </p>
              </div>
              {onToggleType && (
                <div
                  className={clsx(
                    "w-4 h-4 rounded border-2 flex items-center justify-center",
                    isActive
                      ? "border-blue-500 bg-blue-500"
                      : "border-slate-300 dark:border-slate-600",
                  )}
                >
                  {isActive && (
                    <svg
                      className="w-2.5 h-2.5 text-white"
                      viewBox="0 0 12 12"
                      fill="none"
                    >
                      <path
                        d="M2 6l3 3 5-5"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                    </svg>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Edge styles legend */}
      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">
          Edge Styles
        </h4>
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <svg width="32" height="2" className="flex-shrink-0">
              <line
                x1="0"
                y1="1"
                x2="32"
                y2="1"
                stroke="#475569"
                strokeWidth="2"
              />
            </svg>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Confirmed
            </span>
          </div>
          <div className="flex items-center gap-3">
            <svg width="32" height="2" className="flex-shrink-0">
              <line
                x1="0"
                y1="1"
                x2="32"
                y2="1"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeDasharray="6,3"
              />
            </svg>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Inferred
            </span>
          </div>
          <div className="flex items-center gap-3">
            <svg width="32" height="2" className="flex-shrink-0">
              <line
                x1="0"
                y1="1"
                x2="32"
                y2="1"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeDasharray="2,3"
              />
            </svg>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Uncertain
            </span>
          </div>
        </div>
      </div>

      {/* Confidence indicator */}
      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">
          Confidence
        </h4>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-3 rounded-full bg-gradient-to-r from-red-500 via-amber-500 to-green-500 opacity-80" />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Low
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            High
          </span>
        </div>
      </div>
    </div>
  );
}
