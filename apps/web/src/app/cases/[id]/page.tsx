"use client";

/**
 * Case Detail Page
 * Neo-Noir Glass Monitor design system
 */

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  FileText,
  Lightbulb,
  Network,
  Clock,
  MessageSquare,
  ArrowRight,
  Activity,
  TrendingUp,
} from "lucide-react";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";
import {
  CaseHeader,
  CaseHeaderSkeleton,
  CaseSidebar,
  CaseSidebarSkeleton,
  CaseForm,
} from "@/features/cases/components";
import { useCase, useUpdateCase } from "@/features/cases/hooks";

export default function CaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const caseId = params.id as string;

  const [isEditing, setIsEditing] = useState(false);

  const { caseData, isLoading, isError, error, refetch } = useCase(caseId);
  const { updateCase, isUpdating } = useUpdateCase(caseId, {
    onSuccess: () => {
      setIsEditing(false);
    },
  });

  if (isLoading) {
    return (
      <div style={{ display: "flex", minHeight: "100vh" }}>
        <CaseSidebarSkeleton />
        <div style={{ flex: 1 }}>
          <CaseHeaderSkeleton />
          <main style={{ padding: "24px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "14px",
                marginBottom: "24px",
              }}
            >
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    height: "96px",
                    borderRadius: "var(--radius-md)",
                    background: "var(--bg-elevated)",
                    animation: "pulse 1.5s ease-in-out infinite",
                  }}
                />
              ))}
            </div>
            <div
              style={{
                height: "256px",
                borderRadius: "var(--radius-md)",
                background: "var(--bg-elevated)",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            />
          </main>
        </div>
      </div>
    );
  }

  if (isError || !caseData) {
    return (
      <div
        style={{
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, color: "#ef4444" }}>
            Failed to load case
          </h2>
          <p
            style={{
              marginTop: "8px",
              color: "var(--text-muted)",
              fontSize: "13px",
            }}
          >
            {(error as Error)?.message ||
              "Case not found or you do not have permission to view it."}
          </p>
          <div
            style={{
              marginTop: "16px",
              display: "flex",
              justifyContent: "center",
              gap: "10px",
            }}
          >
            <button
              onClick={() => refetch()}
              style={{
                borderRadius: "var(--radius-md)",
                background: "rgba(255,255,255,0.06)",
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: 500,
                color: "var(--text-secondary)",
                border: "1px solid var(--glass-border)",
                cursor: "pointer",
              }}
            >
              Retry
            </button>
            <Link
              href="/cases"
              style={{
                borderRadius: "var(--radius-md)",
                background: "var(--accent-teal)",
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: 600,
                color: "#0a0b0e",
                textDecoration: "none",
              }}
            >
              Back to Cases
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const quickStats = [
    {
      label: "Evidence Items",
      value: caseData.evidenceCount || 0,
      icon: FileText,
      href: `/cases/${caseId}/evidence`,
      color: "var(--accent-teal)",
    },
    {
      label: "Hypotheses",
      value: caseData.hypothesisCount || 0,
      icon: Lightbulb,
      href: `/cases/${caseId}/hypotheses`,
      color: "#eab308",
    },
    {
      label: "Active Hypotheses",
      value: caseData.activeHypothesisCount || 0,
      icon: TrendingUp,
      href: `/cases/${caseId}/hypotheses`,
      color: "var(--accent-teal)",
    },
    {
      label: "Last Activity",
      value: caseData.lastActivityAt
        ? formatRelativeTime(caseData.lastActivityAt)
        : "N/A",
      icon: Activity,
      color: "#a78bfa",
    },
  ];

  const quickLinks = [
    {
      label: "Evidence",
      description: "View and manage case evidence",
      icon: FileText,
      href: `/cases/${caseId}/evidence`,
    },
    {
      label: "Hypotheses",
      description: "Explore and test hypotheses",
      icon: Lightbulb,
      href: `/cases/${caseId}/hypotheses`,
    },
    {
      label: "Knowledge Graph",
      description: "Visualize entity relationships",
      icon: Network,
      href: `/cases/${caseId}/graph`,
    },
    {
      label: "Timeline",
      description: "View chronological events",
      icon: Clock,
      href: `/cases/${caseId}/timeline`,
    },
    {
      label: "Adversarial Analysis",
      description: "Challenge assumptions with AI",
      icon: MessageSquare,
      href: `/cases/${caseId}/adversarial`,
    },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <CaseSidebar caseData={caseData} />

      <div style={{ flex: 1, overflow: "auto" }}>
        <CaseHeader caseData={caseData} onEdit={() => setIsEditing(true)} />

        <main style={{ padding: "24px" }}>
          {/* Edit modal */}
          {isEditing && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 50,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(0,0,0,0.65)",
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  width: "100%",
                  maxWidth: "640px",
                  maxHeight: "90vh",
                  overflowY: "auto",
                  borderRadius: "var(--radius-xl)",
                  border: "1px solid var(--glass-border)",
                  background:
                    "linear-gradient(135deg, rgba(22,24,36,0.97) 0%, rgba(14,16,24,0.98) 100%)",
                  padding: "24px",
                  boxShadow: "var(--shadow-modal)",
                }}
              >
                <h2
                  style={{
                    marginBottom: "20px",
                    fontSize: "18px",
                    fontWeight: 700,
                    color: "var(--text-primary)",
                  }}
                >
                  Edit Case
                </h2>
                <CaseForm
                  mode="edit"
                  initialData={caseData}
                  isLoading={isUpdating}
                  onSubmit={(data) => updateCase(data)}
                  onCancel={() => setIsEditing(false)}
                />
              </motion.div>
            </div>
          )}

          {/* Quick stats */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "14px",
            }}
          >
            {quickStats.map((stat) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
                style={{
                  padding: "16px",
                  cursor: stat.href ? "pointer" : "default",
                }}
                onClick={() => stat.href && router.push(stat.href)}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <stat.icon size={18} style={{ color: stat.color }} />
                  {stat.href && (
                    <ArrowRight
                      size={14}
                      style={{ color: "var(--text-disabled)" }}
                    />
                  )}
                </div>
                <p
                  style={{
                    marginTop: "12px",
                    fontSize: "22px",
                    fontWeight: 700,
                    color: "var(--text-primary)",
                  }}
                >
                  {stat.value}
                </p>
                <p
                  style={{
                    fontSize: "12px",
                    color: "var(--text-muted)",
                    marginTop: "2px",
                  }}
                >
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Quick links */}
          <div style={{ marginTop: "28px" }}>
            <h2
              style={{
                marginBottom: "14px",
                fontSize: "15px",
                fontWeight: 600,
                color: "var(--text-primary)",
              }}
            >
              Quick Access
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "14px",
              }}
            >
              {quickLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "14px",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--glass-border)",
                    background: "var(--glass-bg-1)",
                    padding: "16px",
                    textDecoration: "none",
                    transition:
                      "border-color var(--transition-fast), background var(--transition-fast)",
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor =
                      "var(--glass-border-hover)";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = "var(--glass-border)";
                  }}
                >
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "var(--radius-md)",
                      background: "rgba(255,255,255,0.05)",
                      color: "var(--text-muted)",
                      flexShrink: 0,
                    }}
                  >
                    <link.icon size={18} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3
                      style={{
                        fontWeight: 600,
                        fontSize: "13px",
                        color: "var(--text-primary)",
                      }}
                    >
                      {link.label}
                    </h3>
                    <p
                      style={{
                        marginTop: "2px",
                        fontSize: "11px",
                        color: "var(--text-muted)",
                      }}
                    >
                      {link.description}
                    </p>
                  </div>
                  <ArrowRight
                    size={16}
                    style={{
                      color: "var(--text-disabled)",
                      flexShrink: 0,
                      marginTop: "2px",
                    }}
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* Case details */}
          <div
            style={{
              marginTop: "28px",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
            }}
          >
            {/* Description */}
            <div className="glass-card" style={{ padding: "20px" }}>
              <h3
                style={{
                  marginBottom: "12px",
                  fontWeight: 600,
                  fontSize: "13px",
                  color: "var(--text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                }}
              >
                Description
              </h3>
              <p
                style={{
                  fontSize: "13px",
                  color: "var(--text-muted)",
                  lineHeight: 1.6,
                }}
              >
                {caseData.description || "No description provided."}
              </p>
            </div>

            {/* Case metadata */}
            <div className="glass-card" style={{ padding: "20px" }}>
              <h3
                style={{
                  marginBottom: "12px",
                  fontWeight: 600,
                  fontSize: "13px",
                  color: "var(--text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                }}
              >
                Details
              </h3>
              <dl
                style={{ display: "flex", flexDirection: "column", gap: "8px" }}
              >
                {[
                  { label: "Created", value: formatDate(caseData.createdAt) },
                  {
                    label: "Last Updated",
                    value: formatRelativeTime(caseData.updatedAt),
                  },
                  ...(caseData.dueDate
                    ? [
                        {
                          label: "Due Date",
                          value: formatDate(caseData.dueDate),
                          overdue: new Date(caseData.dueDate) < new Date(),
                        },
                      ]
                    : []),
                  ...(caseData.closedAt
                    ? [
                        {
                          label: "Closed",
                          value: formatDate(caseData.closedAt),
                        },
                      ]
                    : []),
                ].map(({ label, value, overdue }) => (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                    }}
                  >
                    <dt style={{ color: "var(--text-muted)" }}>{label}</dt>
                    <dd
                      style={{
                        color: overdue ? "#ef4444" : "var(--text-secondary)",
                      }}
                    >
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
