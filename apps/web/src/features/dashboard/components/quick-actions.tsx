/**
 * QuickActions Component
 * Quick action buttons for dashboard
 */

"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  Plus,
  Upload,
  Search,
  Lightbulb,
  FileText,
  Users,
  Settings,
  BarChart3,
} from "lucide-react";
import Link from "next/link";

interface QuickActionsProps {
  className?: string;
}

interface QuickAction {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  color: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "New Case",
    description: "Start a new investigation",
    icon: Plus,
    href: "/cases/new",
    color:
      "from-vero-500/20 to-vero-600/20 hover:from-vero-500/30 hover:to-vero-600/30 border-vero-500/30",
  },
  {
    label: "Upload Evidence",
    description: "Add new evidence files",
    icon: Upload,
    href: "/evidence/upload",
    color:
      "from-green-500/20 to-green-600/20 hover:from-green-500/30 hover:to-green-600/30 border-green-500/30",
  },
  {
    label: "Search",
    description: "Search across all cases",
    icon: Search,
    href: "/search",
    color:
      "from-blue-500/20 to-blue-600/20 hover:from-blue-500/30 hover:to-blue-600/30 border-blue-500/30",
  },
  {
    label: "AI Analysis",
    description: "Run AI-powered analysis",
    icon: Lightbulb,
    href: "/analysis",
    color:
      "from-purple-500/20 to-purple-600/20 hover:from-purple-500/30 hover:to-purple-600/30 border-purple-500/30",
  },
];

const SECONDARY_ACTIONS: QuickAction[] = [
  {
    label: "Reports",
    description: "View reports",
    icon: BarChart3,
    href: "/reports",
    color: "bg-surface-700/50 hover:bg-surface-700 border-surface-600",
  },
  {
    label: "Team",
    description: "Manage team",
    icon: Users,
    href: "/team",
    color: "bg-surface-700/50 hover:bg-surface-700 border-surface-600",
  },
  {
    label: "Settings",
    description: "Configure settings",
    icon: Settings,
    href: "/settings",
    color: "bg-surface-700/50 hover:bg-surface-700 border-surface-600",
  },
];

export function QuickActions({ className }: QuickActionsProps) {
  return (
    <div className={clsx("space-y-4", className)}>
      {/* Primary actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {QUICK_ACTIONS.map((action, index) => (
          <motion.div
            key={action.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Link
              href={action.href}
              className={clsx(
                "block p-4 rounded-xl border bg-gradient-to-br transition-all",
                "group",
                action.color,
              )}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/5">
                  <action.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-sm font-medium text-white group-hover:text-vero-400 transition-colors">
                    {action.label}
                  </div>
                  <div className="text-xs text-surface-400">
                    {action.description}
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Secondary actions */}
      <div className="flex items-center gap-2">
        {SECONDARY_ACTIONS.map((action, index) => (
          <motion.div
            key={action.label}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 + index * 0.1 }}
          >
            <Link
              href={action.href}
              className={clsx(
                "flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors",
                action.color,
              )}
            >
              <action.icon className="w-4 h-4 text-surface-400" />
              <span className="text-sm text-surface-300">{action.label}</span>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
