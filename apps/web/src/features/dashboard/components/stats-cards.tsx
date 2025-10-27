/**
 * StatsCards Component
 * Dashboard summary statistics cards
 */

"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  Briefcase,
  FileText,
  Clock,
  Users,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";

interface StatsCardsProps {
  className?: string;
}

interface StatCardData {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export function StatsCards({ className }: StatsCardsProps) {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: () => apiClient.getDashboardStats(),
    staleTime: 60000, // 1 minute
  });

  const stats: StatCardData[] = [
    {
      label: "Active Cases",
      value: data?.activeCases ?? 0,
      icon: Briefcase,
      color: "text-vero-400 bg-vero-500/10",
      trend: { value: 12, isPositive: true },
    },
    {
      label: "Evidence Items",
      value: data?.evidenceItems ?? 0,
      icon: FileText,
      color: "text-green-400 bg-green-500/10",
      trend: { value: 8, isPositive: true },
    },
    {
      label: "Pending Reviews",
      value: data?.pendingReviews ?? 0,
      icon: Clock,
      color: "text-yellow-400 bg-yellow-500/10",
      trend: { value: 3, isPositive: false },
    },
    {
      label: "Team Members",
      value: data?.teamMembers ?? 0,
      icon: Users,
      color: "text-purple-400 bg-purple-500/10",
    },
  ];

  if (isLoading) {
    return (
      <div
        className={clsx(
          "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",
          className,
        )}
      >
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-surface-800 rounded-xl p-6 border border-surface-700 animate-pulse"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-lg bg-surface-700" />
              <div className="w-16 h-4 bg-surface-700 rounded" />
            </div>
            <div className="mt-4">
              <div className="w-20 h-8 bg-surface-700 rounded" />
              <div className="w-24 h-4 bg-surface-700 rounded mt-2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={clsx(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",
        className,
      )}
    >
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-surface-800 rounded-xl p-6 border border-surface-700 hover:border-surface-600 transition-colors"
        >
          <div className="flex items-start justify-between">
            <div className={clsx("p-2.5 rounded-lg", stat.color)}>
              <stat.icon className="w-5 h-5" />
            </div>
            {stat.trend && (
              <div
                className={clsx(
                  "flex items-center gap-1 text-xs font-medium",
                  stat.trend.isPositive ? "text-green-400" : "text-red-400",
                )}
              >
                {stat.trend.isPositive ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {stat.trend.value}%
              </div>
            )}
          </div>

          <div className="mt-4">
            <div className="text-3xl font-bold text-white">
              {stat.value.toLocaleString()}
            </div>
            <div className="text-sm text-surface-400 mt-1">{stat.label}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
