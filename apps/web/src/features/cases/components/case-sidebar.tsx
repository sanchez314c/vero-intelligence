"use client";

/**
 * Case Sidebar Component
 * Navigation sidebar for case detail view
 */

import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  FileText,
  Lightbulb,
  Network,
  Clock,
  MessageSquare,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CaseWithRelations } from "@vero/core";

interface CaseSidebarProps {
  caseData: CaseWithRelations;
  className?: string;
}

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function CaseSidebar({ caseData, className }: CaseSidebarProps) {
  const pathname = usePathname();
  const baseHref = `/cases/${caseData.id}`;

  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: baseHref,
      icon: LayoutDashboard,
    },
    {
      label: "Evidence",
      href: `${baseHref}/evidence`,
      icon: FileText,
      badge: caseData.evidenceCount,
    },
    {
      label: "Hypotheses",
      href: `${baseHref}/hypotheses`,
      icon: Lightbulb,
      badge: caseData.hypothesisCount,
    },
    {
      label: "Knowledge Graph",
      href: `${baseHref}/graph`,
      icon: Network,
    },
    {
      label: "Timeline",
      href: `${baseHref}/timeline`,
      icon: Clock,
    },
    {
      label: "Adversarial",
      href: `${baseHref}/adversarial`,
      icon: MessageSquare,
    },
  ];

  const bottomNavItems: NavItem[] = [
    {
      label: "Team",
      href: `${baseHref}/team`,
      icon: Users,
      badge: caseData.assignedTo?.length,
    },
    {
      label: "Settings",
      href: `${baseHref}/settings`,
      icon: Settings,
    },
  ];

  const isActive = (href: string) => {
    if (href === baseHref) {
      return pathname === baseHref;
    }
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={cn(
        "flex w-56 flex-col border-r border-border bg-background",
        className,
      )}
    >
      {/* Main navigation */}
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => (
          <NavLink key={item.href} item={item} isActive={isActive(item.href)} />
        ))}
      </nav>

      {/* Bottom navigation */}
      <nav className="space-y-1 border-t border-border p-3">
        {bottomNavItems.map((item) => (
          <NavLink key={item.href} item={item} isActive={isActive(item.href)} />
        ))}
      </nav>

      {/* Stats panel */}
      <div className="border-t border-border p-4">
        <h4 className="mb-3 text-xs font-semibold uppercase text-text-muted">
          Case Stats
        </h4>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-text-muted">Evidence</span>
            <span className="font-medium text-text-primary">
              {caseData.evidenceCount || 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-text-muted">Hypotheses</span>
            <span className="font-medium text-text-primary">
              {caseData.hypothesisCount || 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-text-muted">Active</span>
            <span className="font-medium text-emerald-400">
              {caseData.activeHypothesisCount || 0}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}

interface NavLinkProps {
  item: NavItem;
  isActive: boolean;
}

function NavLink({ item, isActive }: NavLinkProps) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
        "transition-colors",
        isActive
          ? "bg-emerald-900/50 text-emerald-400"
          : "text-text-muted hover:bg-surface hover:text-text-primary",
      )}
    >
      {isActive && (
        <motion.div
          layoutId="sidebar-indicator"
          className="absolute left-0 h-full w-1 rounded-full bg-emerald-500"
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      )}
      <Icon
        size={18}
        className={cn(
          "flex-shrink-0",
          isActive
            ? "text-emerald-400"
            : "text-text-muted group-hover:text-text-muted",
        )}
      />
      <span className="flex-1">{item.label}</span>
      {item.badge !== undefined && item.badge > 0 && (
        <span
          className={cn(
            "flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs",
            isActive
              ? "bg-emerald-800 text-emerald-300"
              : "bg-surface-hover text-text-muted",
          )}
        >
          {item.badge}
        </span>
      )}
    </Link>
  );
}

// Loading skeleton
export function CaseSidebarSkeleton() {
  return (
    <aside className="flex w-56 flex-col border-r border-border bg-background">
      <nav className="flex-1 space-y-1 p-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex animate-pulse items-center gap-3 rounded-lg px-3 py-2"
          >
            <div className="h-5 w-5 rounded bg-surface-hover" />
            <div className="h-4 flex-1 rounded bg-surface-hover" />
          </div>
        ))}
      </nav>
      <nav className="space-y-1 border-t border-border p-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="flex animate-pulse items-center gap-3 rounded-lg px-3 py-2"
          >
            <div className="h-5 w-5 rounded bg-surface-hover" />
            <div className="h-4 flex-1 rounded bg-surface-hover" />
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-4">
        <div className="mb-3 h-3 w-20 rounded bg-surface-hover" />
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-4 w-16 rounded bg-surface-hover" />
              <div className="h-4 w-8 rounded bg-surface-hover" />
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default CaseSidebar;
