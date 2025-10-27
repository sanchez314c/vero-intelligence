/**
 * RecentActivity Component
 * Recent activity widget for dashboard
 * Neo-Noir Glass Monitor design system
 */

"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Upload,
  GitBranch,
  MessageSquare,
  UserPlus,
  CheckCircle,
  type LucideIcon,
} from "lucide-react";

interface ActivityItem {
  id: string;
  type: "evidence" | "hypothesis" | "comment" | "user" | "case" | "completed";
  title: string;
  subtitle: string;
  timestamp: string;
  icon: LucideIcon;
}

const mockActivities: ActivityItem[] = [
  {
    id: "1",
    type: "evidence",
    title: "Evidence uploaded",
    subtitle: "Financial records added to CASE-001",
    timestamp: "5m ago",
    icon: Upload,
  },
  {
    id: "2",
    type: "hypothesis",
    title: "Hypothesis created",
    subtitle: "Money laundering theory by Sarah Chen",
    timestamp: "12m ago",
    icon: GitBranch,
  },
  {
    id: "3",
    type: "comment",
    title: "New comment",
    subtitle: "John Doe commented on CASE-002",
    timestamp: "25m ago",
    icon: MessageSquare,
  },
  {
    id: "4",
    type: "completed",
    title: "Analysis completed",
    subtitle: "Timeline analysis for CASE-001",
    timestamp: "1h ago",
    icon: CheckCircle,
  },
  {
    id: "5",
    type: "user",
    title: "Team member added",
    subtitle: "Alex Rivera joined the investigation",
    timestamp: "2h ago",
    icon: UserPlus,
  },
  {
    id: "6",
    type: "evidence",
    title: "Evidence reviewed",
    subtitle: "Digital forensics report approved",
    timestamp: "3h ago",
    icon: FileText,
  },
];

export function RecentActivity() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="glass-card activity-card"
    >
      {/* Ambient mesh */}
      <div className="card-mesh" aria-hidden="true" />

      {/* Header */}
      <div className="activity-header">
        <h3 className="card-heading" style={{ marginBottom: 0 }}>
          Recent Activity
        </h3>
        <p className="activity-subheading">Last 24 hours</p>
      </div>

      {/* Activity List */}
      <div className="activity-list scrollable">
        <div className="activity-list-inner">
          {mockActivities.map((activity, index) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + index * 0.05 }}
              className="activity-row"
            >
              {/* Icon */}
              <div className="activity-icon-wrap">
                <activity.icon size={14} color="var(--text-muted)" />
              </div>

              {/* Content */}
              <div className="activity-content">
                <p className="activity-title">{activity.title}</p>
                <p className="activity-subtitle">{activity.subtitle}</p>
                <p className="activity-timestamp">{activity.timestamp}</p>
              </div>

              {/* Indicator dot */}
              <div className="activity-dot" aria-hidden="true" />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="activity-footer">
        <button className="activity-view-all">View all activity →</button>
      </div>
    </motion.div>
  );
}
