/**
 * Challenge Panel Component
 * Main interface for adversarial hypothesis challenges
 */

"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  Square,
  RotateCcw,
  Download,
  Share2,
  FileText,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { ModeSelector, ModeBadge, AgentMode } from "./mode-selector";
import { ChatInterface, ChatMessage } from "./chat-interface";
import { AgentStatus, AgentStatusType } from "./agent-status";
import { ConfidenceMeter } from "../../hypothesis/components/confidence-meter";
import { ResultCard, ChallengeResult } from "./result-card";

export interface HypothesisSummary {
  id: string;
  statement: string;
  confidence?: number;
  status: "DRAFT" | "ACTIVE" | "VALIDATED" | "REFUTED";
}

export interface ChallengePanelProps {
  hypothesis: HypothesisSummary;
  caseId: string;
  onClose?: () => void;
  onComplete?: (result: ChallengeResult) => void;
  className?: string;
}

type ChallengeStep = "select-mode" | "challenge" | "result";

/**
 * Challenge panel component
 */
export function ChallengePanel({
  hypothesis,
  caseId,
  onClose,
  onComplete,
  className,
}: ChallengePanelProps): React.ReactElement {
  const [step, setStep] = React.useState<ChallengeStep>("select-mode");
  const [selectedMode, setSelectedMode] = React.useState<
    AgentMode | undefined
  >();
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [currentConfidence, setCurrentConfidence] = React.useState(
    hypothesis.confidence ?? 0.5,
  );
  const [initialConfidence] = React.useState(hypothesis.confidence ?? 0.5);
  const [agentStatus, setAgentStatus] = React.useState<AgentStatusType>("idle");
  const [startTime, setStartTime] = React.useState<Date | undefined>();
  const [result, setResult] = React.useState<ChallengeResult | undefined>();
  const [isPaused, setIsPaused] = React.useState(false);

  const messageIdCounter = React.useRef(0);

  // Generate message ID
  const generateMessageId = () => {
    messageIdCounter.current += 1;
    return `msg-${Date.now()}-${messageIdCounter.current}`;
  };

  // Start challenge
  const handleStartChallenge = () => {
    if (!selectedMode) return;

    setStep("challenge");
    setStartTime(new Date());
    setAgentStatus("thinking");

    // Simulate initial AI response
    setTimeout(() => {
      const initialMessage: ChatMessage = {
        id: generateMessageId(),
        role: "assistant",
        content: getInitialMessage(selectedMode, hypothesis.statement),
        timestamp: new Date(),
        confidenceDelta: 0,
      };
      setMessages([initialMessage]);
      setAgentStatus("idle");
    }, 1500);
  };

  // Send message
  const handleSendMessage = (content: string) => {
    // Add user message
    const userMessage: ChatMessage = {
      id: generateMessageId(),
      role: "user",
      content,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);

    // Simulate AI response
    setAgentStatus("analyzing");
    setTimeout(() => {
      setAgentStatus("generating");

      setTimeout(() => {
        const confidenceDelta = getRandomDelta(selectedMode!);
        const newConfidence = Math.max(
          0,
          Math.min(1, currentConfidence + confidenceDelta),
        );
        setCurrentConfidence(newConfidence);

        const assistantMessage: ChatMessage = {
          id: generateMessageId(),
          role: "assistant",
          content: getResponseMessage(selectedMode!, content),
          timestamp: new Date(),
          confidenceDelta,
          reasoning: generateMockReasoning(),
          citations: generateMockCitations(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        setAgentStatus("idle");
      }, 1000);
    }, 1000);
  };

  // End challenge
  const handleEndChallenge = () => {
    const challengeResult: ChallengeResult = {
      sessionId: `session-${Date.now()}`,
      hypothesisId: hypothesis.id,
      mode: selectedMode!,
      initialConfidence,
      finalConfidence: currentConfidence,
      summary: generateMockSummary(selectedMode!, currentConfidence),
      strengths: [
        "Well-supported by primary evidence",
        "Consistent with known patterns",
      ],
      weaknesses: [
        "Limited corroborating sources",
        "Some temporal inconsistencies",
      ],
      suggestedFollowUps: [
        "Investigate alternative explanations",
        "Gather additional evidence from secondary sources",
        "Cross-reference with timeline data",
      ],
      contradictions: [
        {
          description: "Timeline conflict with witness statement",
          severity: "MEDIUM",
        },
      ],
      gaps: ["Missing documentation for key period", "Unverified claims"],
      completedAt: new Date(),
    };

    setResult(challengeResult);
    setStep("result");
    onComplete?.(challengeResult);
  };

  // Reset challenge
  const handleReset = () => {
    setStep("select-mode");
    setSelectedMode(undefined);
    setMessages([]);
    setCurrentConfidence(initialConfidence);
    setAgentStatus("idle");
    setStartTime(undefined);
    setResult(undefined);
  };

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-surface-950 rounded-xl border border-surface-800 overflow-hidden",
        className,
      )}
    >
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-surface-800 bg-surface-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step !== "select-mode" && (
              <button
                onClick={() =>
                  step === "challenge" ? handleReset() : setStep("challenge")
                }
                className="p-1 rounded hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <h2 className="text-lg font-semibold text-surface-100">
                Challenge Hypothesis
              </h2>
              <p className="text-xs text-surface-500 line-clamp-1">
                {hypothesis.statement}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {step === "challenge" && selectedMode && (
              <ModeBadge mode={selectedMode} />
            )}
            {onClose && (
              <button
                onClick={onClose}
                className="p-1 rounded hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {/* Step 1: Select Mode */}
          {step === "select-mode" && (
            <motion.div
              key="select-mode"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full p-6 overflow-y-auto"
            >
              <ModeSelector
                value={selectedMode}
                onChange={setSelectedMode}
                className="mb-6"
              />

              {/* Hypothesis preview */}
              <div className="p-4 rounded-lg bg-surface-900 border border-surface-700 mb-6">
                <h3 className="text-sm font-medium text-surface-400 mb-2">
                  Hypothesis to Challenge
                </h3>
                <p className="text-surface-200 mb-3">{hypothesis.statement}</p>
                {hypothesis.confidence !== undefined && (
                  <ConfidenceMeter
                    score={hypothesis.confidence}
                    size="sm"
                    showLabel
                  />
                )}
              </div>

              {/* Start button */}
              <button
                onClick={handleStartChallenge}
                disabled={!selectedMode}
                className={cn(
                  "w-full py-3 rounded-lg font-medium transition-all",
                  "bg-vero-600 text-white hover:bg-vero-500",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "flex items-center justify-center gap-2",
                )}
              >
                Start Challenge
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {/* Step 2: Challenge */}
          {step === "challenge" && (
            <motion.div
              key="challenge"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full flex flex-col"
            >
              {/* Status bar */}
              <div className="flex-shrink-0 px-4 py-2 border-b border-surface-800 bg-surface-900/50">
                <div className="flex items-center justify-between">
                  <AgentStatus
                    status={agentStatus}
                    startTime={agentStatus !== "idle" ? startTime : undefined}
                  />
                  <div className="flex items-center gap-4">
                    <ConfidenceMeter
                      score={currentConfidence}
                      previousScore={initialConfidence}
                      size="sm"
                      showLabel
                      showDelta
                      className="w-48"
                    />
                  </div>
                </div>
              </div>

              {/* Chat */}
              <div className="flex-1 overflow-hidden">
                <ChatInterface
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  isLoading={agentStatus !== "idle"}
                  disabled={isPaused}
                  placeholder="Ask a question or provide additional context..."
                />
              </div>

              {/* Controls */}
              <div className="flex-shrink-0 px-4 py-3 border-t border-surface-800 bg-surface-900">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsPaused(!isPaused)}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        "bg-surface-800 hover:bg-surface-700 text-surface-300",
                      )}
                    >
                      {isPaused ? (
                        <Play className="w-4 h-4" />
                      ) : (
                        <Pause className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={handleReset}
                      className="p-2 rounded-lg bg-surface-800 hover:bg-surface-700 text-surface-300 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    onClick={handleEndChallenge}
                    disabled={messages.length < 2}
                    className={cn(
                      "px-4 py-2 rounded-lg font-medium transition-all",
                      "bg-red-600 text-white hover:bg-red-500",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      "flex items-center gap-2",
                    )}
                  >
                    <Square className="w-4 h-4" />
                    End Challenge
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: Result */}
          {step === "result" && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full p-6 overflow-y-auto"
            >
              <ResultCard result={result} />

              {/* Actions */}
              <div className="mt-6 flex items-center justify-between">
                <button
                  onClick={handleReset}
                  className={cn(
                    "px-4 py-2 rounded-lg font-medium transition-colors",
                    "bg-surface-800 text-surface-200 hover:bg-surface-700",
                    "flex items-center gap-2",
                  )}
                >
                  <RotateCcw className="w-4 h-4" />
                  New Challenge
                </button>

                <div className="flex items-center gap-2">
                  <button
                    className={cn(
                      "p-2 rounded-lg transition-colors",
                      "bg-surface-800 hover:bg-surface-700 text-surface-300",
                    )}
                    title="Export results"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    className={cn(
                      "p-2 rounded-lg transition-colors",
                      "bg-surface-800 hover:bg-surface-700 text-surface-300",
                    )}
                    title="Share results"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Helper functions for mock data
function getInitialMessage(mode: AgentMode, hypothesis: string): string {
  const messages: Record<AgentMode, string> = {
    STEELMAN: `I'll help strengthen this hypothesis by identifying the strongest supporting arguments and evidence.\n\nLet me analyze: "${hypothesis}"\n\nTo begin, what evidence do you consider most compelling in support of this hypothesis?`,
    DEVIL_ADVOCATE: `I'll rigorously challenge this hypothesis by identifying potential weaknesses and counterarguments.\n\nLet me examine: "${hypothesis}"\n\nFirst, have you considered alternative explanations that could account for the same evidence?`,
    SOCRATIC: `I'll explore this hypothesis through strategic questioning to reveal assumptions and gaps.\n\nConsidering: "${hypothesis}"\n\nWhat is the single most important assumption underlying this hypothesis?`,
    ASSESSMENT: `I'll provide a balanced, objective analysis of this hypothesis, weighing both supporting and contradicting evidence.\n\nEvaluating: "${hypothesis}"\n\nWhat evidence would you say most strongly supports this hypothesis, and what might challenge it?`,
  };
  return messages[mode];
}

function getResponseMessage(mode: AgentMode, _userMessage: string): string {
  const responses: Record<AgentMode, string[]> = {
    STEELMAN: [
      "That's a strong point. Building on this, we can construct an even more robust argument by considering...",
      "The evidence you've cited aligns well with the hypothesis. Additionally, there are supporting patterns in...",
    ],
    DEVIL_ADVOCATE: [
      "While that may seem compelling, consider this counterpoint...",
      "There's a potential flaw in this reasoning. What if the evidence actually suggests...",
    ],
    SOCRATIC: [
      "Interesting. But let me ask: why do you believe that to be true?",
      "That raises another question: what would it take to disprove this assumption?",
    ],
    ASSESSMENT: [
      "Weighing both perspectives, the evidence presents a mixed picture...",
      "Based on objective analysis, the confidence level should be adjusted to reflect...",
    ],
  };
  return responses[mode][Math.floor(Math.random() * responses[mode].length)];
}

function getRandomDelta(mode: AgentMode): number {
  const ranges: Record<AgentMode, [number, number]> = {
    STEELMAN: [0, 0.1],
    DEVIL_ADVOCATE: [-0.1, 0],
    SOCRATIC: [-0.05, 0.05],
    ASSESSMENT: [-0.05, 0.05],
  };
  const [min, max] = ranges[mode];
  return Math.random() * (max - min) + min;
}

function generateMockReasoning() {
  return [
    {
      id: "step-1",
      stepNumber: 1,
      type: "OBSERVATION" as const,
      content:
        "Analyzed the primary evidence source and identified key patterns.",
      confidence: 0.85,
      supportingCitations: ["cite-1"],
      dependsOn: [],
    },
    {
      id: "step-2",
      stepNumber: 2,
      type: "INFERENCE" as const,
      content:
        "Based on the observed patterns, we can infer a causal relationship.",
      confidence: 0.72,
      supportingCitations: ["cite-1", "cite-2"],
      dependsOn: ["step-1"],
    },
  ];
}

function generateMockCitations() {
  return [
    {
      id: "cite-1",
      evidenceId: "ev-123",
      sourceType: "EVIDENCE" as const,
      title: "Primary Document Analysis",
      excerpt: "Key finding from the analysis...",
      confidence: 0.9,
      relevance: 0.85,
    },
    {
      id: "cite-2",
      sourceType: "INFERENCE" as const,
      title: "Cross-reference Analysis",
      confidence: 0.75,
      relevance: 0.7,
    },
  ];
}

function generateMockSummary(mode: AgentMode, confidence: number): string {
  const summaries: Record<AgentMode, string> = {
    STEELMAN: `After strengthening analysis, the hypothesis maintains a ${Math.round(confidence * 100)}% confidence level with solid supporting evidence.`,
    DEVIL_ADVOCATE: `Rigorous challenge revealed some weaknesses. The hypothesis now sits at ${Math.round(confidence * 100)}% confidence with identified vulnerabilities.`,
    SOCRATIC: `Through systematic questioning, key assumptions were examined. Current confidence: ${Math.round(confidence * 100)}% with areas requiring further investigation.`,
    ASSESSMENT: `Balanced evaluation complete. The hypothesis achieves ${Math.round(confidence * 100)}% confidence based on available evidence.`,
  };
  return summaries[mode];
}

export default ChallengePanel;
