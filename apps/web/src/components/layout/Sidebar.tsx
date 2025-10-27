"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  FileSearch,
  GitBranch,
  Clock,
  Network,
  Users,
  Search,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface NavItem {
  icon: React.ElementType;
  label: string;
  id: string;
}

const primaryNavItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", id: "dashboard" },
  { icon: FolderKanban, label: "Cases", id: "cases" },
  { icon: FileSearch, label: "Evidence", id: "evidence" },
  { icon: GitBranch, label: "Hypotheses", id: "hypotheses" },
  { icon: Clock, label: "Timeline", id: "timeline" },
  { icon: Network, label: "Graph", id: "graph" },
  { icon: Users, label: "Collaboration", id: "collaboration" },
  { icon: Search, label: "Search", id: "search" },
];

export const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("dashboard");

  return (
    <div
      className={`sidebar ${collapsed ? "sidebar-collapsed" : "sidebar-expanded"}`}
    >
      {/* Collapse toggle — at top, no logo section */}
      <div className="sidebar-toggle-row">
        {!collapsed && (
          <span className="sidebar-section-label">NAVIGATION</span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="sidebar-toggle-btn"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Navigation Items */}
      <nav className="sidebar-nav">
        <ul className="sidebar-nav-list">
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeItem === item.id;
            return (
              <li key={item.id}>
                <button
                  onClick={() => setActiveItem(item.id)}
                  className={`sidebar-item ${isActive ? "sidebar-item-active" : ""} ${collapsed ? "sidebar-item-collapsed" : ""}`}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={16} className="sidebar-item-icon" />
                  {!collapsed && (
                    <span className="sidebar-item-label">{item.label}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="sidebar-divider" />

        {/* Settings at bottom */}
        <ul className="sidebar-nav-list">
          <li>
            <button
              onClick={() => setActiveItem("settings")}
              className={`sidebar-item ${activeItem === "settings" ? "sidebar-item-active" : ""} ${collapsed ? "sidebar-item-collapsed" : ""}`}
              title={collapsed ? "Settings" : undefined}
            >
              <Settings size={16} className="sidebar-item-icon" />
              {!collapsed && (
                <span className="sidebar-item-label">Settings</span>
              )}
            </button>
          </li>
        </ul>
      </nav>

      {/* Status indicator at bottom */}
      <div
        className={`sidebar-status ${collapsed ? "sidebar-status-collapsed" : ""}`}
      >
        <span className="status-dot" />
        {!collapsed && (
          <span className="sidebar-status-text">System Online</span>
        )}
      </div>
    </div>
  );
};
