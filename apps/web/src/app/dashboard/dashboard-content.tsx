/**
 * Dashboard Content Component
 * Wraps the Dashboard in the AppLayout with Electron-style UI
 */

"use client";

import React from "react";
import { AppLayout } from "@/components/layout";
import { Dashboard } from "@/components/dashboard";

export function DashboardContent() {
  return (
    <AppLayout>
      <Dashboard />
    </AppLayout>
  );
}
