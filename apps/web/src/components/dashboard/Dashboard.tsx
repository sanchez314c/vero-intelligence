"use client";

import React from "react";
import { motion } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import {
  FolderKanban,
  FileSearch,
  GitBranch,
  Target,
  Loader2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { StatCard } from "./StatCard";
import { RecentActivity } from "./RecentActivity";
import { QuickActions } from "./QuickActions";
import { dashboardApi, casesApi } from "../../lib/api";

const MOCK_STATS = {
  activeCases: 12,
  evidenceItems: 247,
  openHypotheses: 8,
  confidenceScore: 87,
  evidenceTrend: 18,
  confidenceTrend: 5,
};

const MOCK_CASES = [
  {
    id: "CASE-001",
    title: "Financial Fraud Investigation",
    status: "Active",
    updated: "2 hours ago",
  },
  {
    id: "CASE-002",
    title: "Identity Theft Analysis",
    status: "Review",
    updated: "5 hours ago",
  },
  {
    id: "CASE-003",
    title: "Corporate Espionage",
    status: "Active",
    updated: "1 day ago",
  },
];

interface DashboardStats {
  activeCases: number;
  evidenceItems: number;
  openHypotheses: number;
  confidenceScore: number;
  evidenceTrend?: number;
  confidenceTrend?: number;
}

interface CaseItem {
  id: string;
  title: string;
  status: string;
  updatedAt?: string;
  updated?: string;
}

export function Dashboard() {
  const currentDate = format(new Date(), "EEEE, MMMM d, yyyy");

  const {
    data: statsData,
    isLoading: statsLoading,
    isError: statsError,
  } = useQuery<DashboardStats>({
    queryKey: ["dashboard", "stats"],
    queryFn: async () => {
      const response = await dashboardApi.getStats();
      return response.data;
    },
    staleTime: 30000,
    retry: 2,
  });

  const {
    data: casesData,
    isLoading: casesLoading,
    isError: casesError,
  } = useQuery<CaseItem[]>({
    queryKey: ["dashboard", "recentCases"],
    queryFn: async () => {
      const response = await casesApi.list({ limit: 3 });
      return response.data?.cases || response.data || [];
    },
    staleTime: 30000,
    retry: 2,
  });

  const stats: DashboardStats =
    statsError || !statsData ? MOCK_STATS : statsData;
  const recentCases: CaseItem[] =
    casesError || !casesData || casesData.length === 0 ? MOCK_CASES : casesData;

  const formatCaseForDisplay = (caseItem: CaseItem) => ({
    id: caseItem.id,
    title: caseItem.title,
    status: caseItem.status,
    updated:
      caseItem.updated ||
      (caseItem.updatedAt
        ? formatDistanceToNow(new Date(caseItem.updatedAt), { addSuffix: true })
        : "recently"),
  });

  return (
    <div className="dashboard-page">
      {/* Ambient dot grid decoration */}
      <div className="dot-grid" aria-hidden="true" />

      <div className="dashboard-inner">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="dashboard-header"
        >
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="dashboard-date">{currentDate}</p>
        </motion.div>

        {/* Stat Cards */}
        <div className="stats-grid">
          <StatCard
            label="Active Cases"
            value={statsLoading ? "..." : stats.activeCases}
            icon={FolderKanban}
            delay={0}
          />
          <StatCard
            label="Evidence Items"
            value={statsLoading ? "..." : stats.evidenceItems}
            trend={
              stats.evidenceTrend
                ? { value: stats.evidenceTrend, direction: "up" }
                : undefined
            }
            icon={FileSearch}
            valueClassName="stat-value-teal"
            delay={0.1}
          />
          <StatCard
            label="Open Hypotheses"
            value={statsLoading ? "..." : stats.openHypotheses}
            icon={GitBranch}
            delay={0.2}
          />
          <StatCard
            label="Confidence Score"
            value={statsLoading ? "..." : `${stats.confidenceScore}%`}
            trend={
              stats.confidenceTrend
                ? { value: stats.confidenceTrend, direction: "up" }
                : undefined
            }
            icon={Target}
            valueClassName="stat-value-teal"
            delay={0.3}
          />
        </div>

        {/* Quick Actions */}
        <QuickActions />

        {/* Two-column layout */}
        <div className="dashboard-cols">
          {/* Main col */}
          <div className="dashboard-col-main">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="glass-card recent-cases-card"
            >
              <div className="card-mesh" aria-hidden="true" />
              <h3 className="card-heading">Recent Cases</h3>
              <div className="cases-list">
                {casesLoading ? (
                  <div className="cases-loading">
                    <Loader2 className="loading-spinner" />
                    <span>Loading cases...</span>
                  </div>
                ) : (
                  recentCases.map((rawCase, index) => {
                    const caseItem = formatCaseForDisplay(rawCase);
                    return (
                      <motion.div
                        key={caseItem.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 + index * 0.1 }}
                        className="case-row"
                      >
                        <div className="case-row-info">
                          <div className="case-row-meta">
                            <span className="case-id">{caseItem.id}</span>
                            <span
                              className={`case-status-badge ${caseItem.status === "Active" ? "badge-active" : "badge-review"}`}
                            >
                              {caseItem.status}
                            </span>
                          </div>
                          <h4 className="case-title">{caseItem.title}</h4>
                          <p className="case-updated">
                            Updated {caseItem.updated}
                          </p>
                        </div>
                        <svg
                          className="case-chevron"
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
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>

          {/* Activity col */}
          <div className="dashboard-col-side">
            <RecentActivity />
          </div>
        </div>
      </div>
    </div>
  );
}
