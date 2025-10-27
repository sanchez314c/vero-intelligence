/**
 * Mode Selector Component
 * Select adversarial challenge mode with visual cards
 */

"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Shield, Flame, HelpCircle, Scale, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type AgentMode =
  | "STEELMAN"
  | "DEVIL_ADVOCATE"
  | "SOCRATIC"
  | "ASSESSMENT";

export interface ModeSelectorProps {
  value?: AgentMode;
  onChange: (mode: AgentMode) => void;
  disabled?: boolean;
  className?: string;
}

interface ModeConfig {
  mode: AgentMode;
  icon: React.ElementType;
  title: string;
  description: string;
  color: {
    border: string;
    bg: string;
    icon: string;
    text: string;
    glow: string;
  };
}

const MODE_CONFIGS: ModeConfig[] = [
  {
    mode: "STEELMAN",
    icon: Shield,
    title: "Steelman",
    description:
      "Strengthen your argument with the best possible supporting evidence and reasoning.",
    color: {
      border: "border-green-600",
      bg: "bg-green-950/50",
      icon: "text-green-400",
      text: "text-green-300",
      glow: "shadow-green-500/20",
    },
  },
  {
    mode: "DEVIL_ADVOCATE",
    icon: Flame,
    title: "Devil's Advocate",
    description:
      "Challenge your hypothesis with counterarguments, weaknesses, and contradicting evidence.",
    color: {
      border: "border-red-600",
      bg: "bg-red-950/50",
      icon: "text-red-400",
      text: "text-red-300",
      glow: "shadow-red-500/20",
    },
  },
  {
    mode: "SOCRATIC",
    icon: HelpCircle,
    title: "Socratic",
    description:
      "Explore your hypothesis through probing questions that reveal assumptions and gaps.",
    color: {
      border: "border-purple-600",
      bg: "bg-purple-950/50",
      icon: "text-purple-400",
      text: "text-purple-300",
      glow: "shadow-purple-500/20",
    },
  },
  {
    mode: "ASSESSMENT",
    icon: Scale,
    title: "Assessment",
    description:
      "Get an objective, balanced evaluation weighing all evidence for and against.",
    color: {
      border: "border-blue-600",
      bg: "bg-blue-950/50",
      icon: "text-blue-400",
      text: "text-blue-300",
      glow: "shadow-blue-500/20",
    },
  },
];

/**
 * Mode card component
 */
function ModeCard({
  config,
  isSelected,
  onClick,
  disabled,
}: {
  config: ModeConfig;
  isSelected: boolean;
  onClick: () => void;
  disabled?: boolean;
}): React.ReactElement {
  const Icon = config.icon;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? {} : { scale: 1.02 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      className={cn(
        "relative w-full p-5 rounded-xl border-2 transition-all duration-200 text-left",
        "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:ring-offset-2 focus:ring-offset-surface-950",
        disabled && "opacity-50 cursor-not-allowed",
        isSelected
          ? cn(
              config.color.border,
              config.color.bg,
              "shadow-lg",
              config.color.glow,
            )
          : "border-surface-700 bg-surface-900 hover:border-surface-600 hover:bg-surface-850",
      )}
    >
      {/* Selected indicator */}
      {isSelected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className={cn(
            "absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center",
            config.color.bg,
            config.color.border,
            "border",
          )}
        >
          <Check className={cn("w-4 h-4", config.color.icon)} />
        </motion.div>
      )}

      {/* Icon */}
      <div
        className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center mb-4",
          isSelected ? config.color.bg : "bg-surface-800",
        )}
      >
        <Icon
          className={cn(
            "w-6 h-6",
            isSelected ? config.color.icon : "text-surface-400",
          )}
        />
      </div>

      {/* Title */}
      <h3
        className={cn(
          "text-lg font-semibold mb-2",
          isSelected ? config.color.text : "text-surface-200",
        )}
      >
        {config.title}
      </h3>

      {/* Description */}
      <p
        className={cn(
          "text-sm leading-relaxed",
          isSelected ? "text-surface-300" : "text-surface-500",
        )}
      >
        {config.description}
      </p>
    </motion.button>
  );
}

/**
 * Mode selector component with visual cards
 */
export function ModeSelector({
  value,
  onChange,
  disabled = false,
  className,
}: ModeSelectorProps): React.ReactElement {
  return (
    <div className={cn("space-y-4", className)}>
      <h2 className="text-lg font-semibold text-surface-200">
        Select Challenge Mode
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MODE_CONFIGS.map((config) => (
          <ModeCard
            key={config.mode}
            config={config}
            isSelected={value === config.mode}
            onClick={() => onChange(config.mode)}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Compact mode badge for display
 */
export function ModeBadge({
  mode,
  className,
}: {
  mode: AgentMode;
  className?: string;
}): React.ReactElement {
  const config = MODE_CONFIGS.find((c) => c.mode === mode);
  if (!config) return <span>{mode}</span>;

  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium",
        config.color.bg,
        config.color.text,
        className,
      )}
    >
      <Icon className="w-4 h-4" />
      {config.title}
    </span>
  );
}

export default ModeSelector;
