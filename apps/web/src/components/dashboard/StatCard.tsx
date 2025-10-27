"use client";

import React from "react";
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

export interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: number;
    direction: "up" | "down";
  };
  icon: LucideIcon;
  iconClassName?: string;
  valueClassName?: string;
  delay?: number;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  trend,
  icon: Icon,
  iconClassName,
  valueClassName,
  delay = 0,
  className,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className={`glass-card stat-card ${className || ""}`}
    >
      {/* Ambient gradient mesh */}
      <div className="card-mesh" aria-hidden="true" />

      {/* Icon — top right */}
      <div className="stat-card-icon">
        <Icon size={18} className={iconClassName || "stat-icon-default"} />
      </div>

      {/* Label */}
      <div className="stat-label">{label}</div>

      {/* Value */}
      <div className={`stat-value ${valueClassName || ""}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>

      {/* Subtitle / Trend */}
      {(subtitle || trend) && (
        <div className="stat-meta">
          {trend && (
            <span
              className={`stat-trend ${trend.direction === "up" ? "stat-trend-up" : "stat-trend-down"}`}
            >
              {trend.direction === "up" ? (
                <svg
                  width="12"
                  height="12"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 10l7-7m0 0l7 7m-7-7v18"
                  />
                </svg>
              ) : (
                <svg
                  width="12"
                  height="12"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 14l-7 7m0 0l-7-7m7 7V3"
                  />
                </svg>
              )}
              {trend.value}%
            </span>
          )}
          {subtitle && <span className="stat-subtitle">{subtitle}</span>}
        </div>
      )}
    </motion.div>
  );
}
