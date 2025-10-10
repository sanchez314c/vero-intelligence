/**
 * Dashboard Page
 * Main dashboard with recent cases, activity, and quick actions
 */

import { Metadata } from "next";
import { DashboardContent } from "./dashboard-content";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "VERO Investigation Dashboard",
};

export default function DashboardPage() {
  return <DashboardContent />;
}
