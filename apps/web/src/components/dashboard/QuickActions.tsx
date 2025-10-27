"use client";

import React from "react";
import { motion } from "framer-motion";
import { Plus, Upload, GitBranch, Zap, LucideIcon } from "lucide-react";

interface QuickAction {
  label: string;
  description?: string;
  icon: LucideIcon;
  onClick: () => void;
  variant?: "primary" | "secondary";
}

const quickActions: QuickAction[] = [
  {
    label: "New Case",
    description: "Start investigation",
    icon: Plus,
    onClick: () => console.log("New case"),
    variant: "primary",
  },
  {
    label: "Upload Evidence",
    description: "Add documents",
    icon: Upload,
    onClick: () => console.log("Upload evidence"),
    variant: "secondary",
  },
  {
    label: "Create Hypothesis",
    description: "New theory",
    icon: GitBranch,
    onClick: () => console.log("Create hypothesis"),
    variant: "secondary",
  },
  {
    label: "Start Analysis",
    description: "AI powered",
    icon: Zap,
    onClick: () => console.log("Start analysis"),
    variant: "primary",
  },
];

export function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="quick-actions-grid"
    >
      {quickActions.map((action, index) => (
        <motion.button
          key={action.label}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.45 + index * 0.05 }}
          onClick={action.onClick}
          className={`quick-action-btn ${action.variant === "primary" ? "qa-primary" : "qa-secondary"}`}
        >
          {/* Mesh overlay */}
          <div className="card-mesh" aria-hidden="true" />

          {/* Icon */}
          <div
            className={`qa-icon-wrap ${action.variant === "primary" ? "qa-icon-primary" : "qa-icon-secondary"}`}
          >
            <action.icon size={18} />
          </div>

          {/* Text */}
          <div className="qa-text">
            <div
              className={`qa-label ${action.variant === "primary" ? "qa-label-primary" : ""}`}
            >
              {action.label}
            </div>
            {action.description && (
              <div className="qa-desc">{action.description}</div>
            )}
          </div>

          {/* Arrow for primary */}
          {action.variant === "primary" && (
            <div className="qa-arrow">
              <svg
                width="14"
                height="14"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          )}
        </motion.button>
      ))}
    </motion.div>
  );
}
