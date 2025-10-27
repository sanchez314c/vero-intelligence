"use client";

import React, { useState, useEffect } from "react";
import { Minus, Square, X, Info, Settings } from "lucide-react";
import { AboutModal } from "./AboutModal";

export const Titlebar: React.FC = () => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.electron?.onMaximized) {
      window.electron.onMaximized((maximized: boolean) => {
        setIsMaximized(maximized);
      });
      return () => {
        window.electron?.removeMaximizedListener?.();
      };
    }
  }, []);

  const handleMinimize = () => {
    if (typeof window !== "undefined" && window.electron?.minimize) {
      window.electron.minimize();
    }
  };

  const handleMaximize = () => {
    if (typeof window !== "undefined" && window.electron?.maximize) {
      window.electron.maximize();
    }
  };

  const handleClose = () => {
    if (typeof window !== "undefined" && window.electron?.close) {
      window.electron.close();
    }
  };

  return (
    <>
      <div
        className="titlebar"
        style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
      >
        {/* Left: App Icon + Name + Tagline */}
        <div className="titlebar-left">
          {/* App Icon */}
          <div className="titlebar-icon">
            <span>V</span>
          </div>
          <span className="titlebar-app-name">VERO</span>
          <span className="titlebar-tagline">Adversarial Truth Discovery</span>
        </div>

        {/* Spacer */}
        <div className="titlebar-spacer" />

        {/* Right: About + Settings + Window Controls */}
        <div
          className="titlebar-right"
          style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
        >
          {/* Flat icon buttons */}
          <button
            className="titlebar-icon-btn"
            onClick={() => setShowAbout(true)}
            title="About VERO"
            aria-label="About"
          >
            <Info size={15} />
          </button>
          <button
            className="titlebar-icon-btn"
            title="Settings"
            aria-label="Settings"
          >
            <Settings size={15} />
          </button>

          <div className="titlebar-controls-gap" />

          {/* Window controls — circular 28px */}
          <div className="titlebar-controls">
            <button
              className="wc-btn wc-minimize"
              onClick={handleMinimize}
              aria-label="Minimize"
              title="Minimize"
            >
              <Minus size={10} />
            </button>
            <button
              className="wc-btn wc-maximize"
              onClick={handleMaximize}
              aria-label={isMaximized ? "Restore" : "Maximize"}
              title={isMaximized ? "Restore" : "Maximize"}
            >
              <Square size={9} />
            </button>
            <button
              className="wc-btn wc-close"
              onClick={handleClose}
              aria-label="Close"
              title="Close"
            >
              <X size={11} />
            </button>
          </div>
        </div>
      </div>

      {/* About Modal */}
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
    </>
  );
};
