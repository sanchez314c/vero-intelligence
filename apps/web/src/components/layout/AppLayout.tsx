import React from "react";
import { Titlebar } from "./Titlebar";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div className="app-shell">
      {/* Custom Titlebar */}
      <Titlebar />

      {/* Main Content Area */}
      <div className="app-body">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Content */}
        <main className="app-main">{children}</main>
      </div>

      {/* Status Bar */}
      <StatusBar />
    </div>
  );
};
