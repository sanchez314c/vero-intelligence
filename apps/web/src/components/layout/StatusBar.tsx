"use client";

import React from "react";

export const StatusBar: React.FC = () => {
  return (
    <div className="statusbar">
      {/* Left: Status indicator */}
      <div className="statusbar-left">
        <span className="status-dot" />
        <span className="status-text">Status: Ready</span>
        <span className="status-sep">|</span>
        <span className="status-count">0 items</span>
      </div>

      {/* Right: Version only (no app name) */}
      <div className="statusbar-right">
        <span className="statusbar-version">v0.0.1</span>
      </div>
    </div>
  );
};
