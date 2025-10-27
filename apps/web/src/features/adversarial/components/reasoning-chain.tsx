/**
 * Reasoning Chain Component
 * Collapsible tree view of reasoning steps
 */

"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  ChevronDown,
  Eye,
  Lightbulb,
  ArrowRight,
  HelpCircle,
  AlertTriangle,
  FileText,
  ExternalLink,
} from "lucide-react";
import { cn, formatConfidence } from "@/lib/utils";

export type ReasoningType =
  | "OBSERVATION"
  | "INFERENCE"
  | "CONCLUSION"
  | "QUESTION"
  | "ASSUMPTION";

export interface Citation {
  id: string;
  evidenceId?: string;
  sourceType: "EVIDENCE" | "EXTERNAL" | "INFERENCE";
  title: string;
  excerpt?: string;
  confidence: number;
  relevance: number;
}

export interface ReasoningStep {
  id: string;
  stepNumber: number;
  type: ReasoningType;
  content: string;
  confidence: number;
  supportingCitations: string[];
  dependsOn: string[];
}

export interface ReasoningChainProps {
  steps: ReasoningStep[];
  citations: Citation[];
  onCitationClick?: (citation: Citation) => void;
  defaultExpanded?: boolean;
  className?: string;
}

const STEP_TYPE_CONFIG: Record<
  ReasoningType,
  { icon: React.ElementType; label: string; color: string }
> = {
  OBSERVATION: {
    icon: Eye,
    label: "Observation",
    color: "text-cyan-400",
  },
  INFERENCE: {
    icon: ArrowRight,
    label: "Inference",
    color: "text-purple-400",
  },
  CONCLUSION: {
    icon: Lightbulb,
    label: "Conclusion",
    color: "text-amber-400",
  },
  QUESTION: {
    icon: HelpCircle,
    label: "Question",
    color: "text-blue-400",
  },
  ASSUMPTION: {
    icon: AlertTriangle,
    label: "Assumption",
    color: "text-orange-400",
  },
};

/**
 * Single reasoning step node
 */
function ReasoningNode({
  step,
  citations,
  allSteps,
  onCitationClick,
  defaultExpanded,
}: {
  step: ReasoningStep;
  citations: Citation[];
  allSteps: ReasoningStep[];
  onCitationClick?: (citation: Citation) => void;
  defaultExpanded?: boolean;
}): React.ReactElement {
  const [isExpanded, setIsExpanded] = React.useState(defaultExpanded ?? false);
  const config = STEP_TYPE_CONFIG[step.type];
  const Icon = config.icon;

  // Get citations for this step
  const stepCitations = citations.filter((c) =>
    step.supportingCitations.includes(c.id),
  );

  // Get dependent steps
  const dependentSteps = allSteps.filter((s) => step.dependsOn.includes(s.id));

  const hasDetails = stepCitations.length > 0 || dependentSteps.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="relative"
    >
      {/* Vertical connector line */}
      <div className="absolute left-5 top-10 bottom-0 w-px bg-surface-700" />

      {/* Main node */}
      <div className="relative flex items-start gap-3 pb-4">
        {/* Step number indicator */}
        <div
          className={cn(
            "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center",
            "border-2 bg-surface-900",
            config.color.replace("text-", "border-"),
          )}
        >
          <span className="text-sm font-bold text-surface-300">
            {step.stepNumber}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <button
            onClick={() => hasDetails && setIsExpanded(!isExpanded)}
            disabled={!hasDetails}
            className={cn(
              "flex items-center gap-2 w-full text-left",
              hasDetails &&
                "cursor-pointer hover:text-vero-400 transition-colors",
            )}
          >
            <Icon className={cn("w-4 h-4 flex-shrink-0", config.color)} />
            <span className={cn("text-xs font-medium uppercase", config.color)}>
              {config.label}
            </span>
            <span className="text-xs text-surface-500 font-mono">
              ({formatConfidence(step.confidence)} confidence)
            </span>
            {hasDetails && (
              <span className="ml-auto">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-surface-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-surface-500" />
                )}
              </span>
            )}
          </button>

          {/* Content */}
          <p className="mt-2 text-sm text-surface-200 leading-relaxed">
            {step.content}
          </p>

          {/* Expanded details */}
          <AnimatePresence>
            {isExpanded && hasDetails && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 space-y-3 overflow-hidden"
              >
                {/* Citations */}
                {stepCitations.length > 0 && (
                  <div className="p-3 rounded-lg bg-surface-850 border border-surface-700">
                    <h5 className="text-xs font-medium text-surface-400 mb-2 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      Supporting Citations
                    </h5>
                    <div className="space-y-2">
                      {stepCitations.map((citation) => (
                        <button
                          key={citation.id}
                          onClick={() => onCitationClick?.(citation)}
                          className={cn(
                            "flex items-start gap-2 w-full p-2 rounded text-left",
                            "bg-surface-800 hover:bg-surface-750 transition-colors",
                            "group",
                          )}
                        >
                          <div className="flex-1 min-w-0">
                            <span className="text-xs text-surface-300 line-clamp-1 flex items-center gap-1">
                              {citation.title}
                              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </span>
                            {citation.excerpt && (
                              <p className="text-2xs text-surface-500 line-clamp-2 mt-1">
                                "{citation.excerpt}"
                              </p>
                            )}
                          </div>
                          <span
                            className={cn(
                              "text-2xs font-mono px-1.5 py-0.5 rounded",
                              citation.confidence >= 0.7
                                ? "bg-green-900/30 text-green-400"
                                : "bg-surface-700 text-surface-400",
                            )}
                          >
                            {formatConfidence(citation.confidence)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Dependencies */}
                {dependentSteps.length > 0 && (
                  <div className="p-3 rounded-lg bg-surface-850 border border-surface-700">
                    <h5 className="text-xs font-medium text-surface-400 mb-2">
                      Depends on
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {dependentSteps.map((dep) => (
                        <span
                          key={dep.id}
                          className="px-2 py-1 rounded-full bg-surface-800 text-xs text-surface-300"
                        >
                          Step {dep.stepNumber}:{" "}
                          {STEP_TYPE_CONFIG[dep.type].label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Reasoning chain visualization component
 */
export function ReasoningChain({
  steps,
  citations,
  onCitationClick,
  defaultExpanded = false,
  className,
}: ReasoningChainProps): React.ReactElement {
  const [expandAll, setExpandAll] = React.useState(defaultExpanded);

  // Sort steps by step number
  const sortedSteps = React.useMemo(
    () => [...steps].sort((a, b) => a.stepNumber - b.stepNumber),
    [steps],
  );

  if (steps.length === 0) {
    return (
      <div className={cn("p-6 text-center text-surface-400", className)}>
        <Lightbulb className="w-8 h-8 mx-auto mb-2 text-surface-600" />
        <p className="text-sm">No reasoning chain available</p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-surface-300 flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-400" />
          Reasoning Chain
          <span className="px-1.5 py-0.5 rounded bg-surface-800 text-xs text-surface-400">
            {steps.length} steps
          </span>
        </h3>
        <button
          onClick={() => setExpandAll(!expandAll)}
          className="text-xs text-vero-400 hover:text-vero-300 transition-colors"
        >
          {expandAll ? "Collapse all" : "Expand all"}
        </button>
      </div>

      {/* Steps */}
      <div className="relative pl-2">
        {sortedSteps.map((step) => (
          <ReasoningNode
            key={step.id}
            step={step}
            citations={citations}
            allSteps={steps}
            onCitationClick={onCitationClick}
            defaultExpanded={expandAll}
          />
        ))}
      </div>
    </div>
  );
}

export default ReasoningChain;
