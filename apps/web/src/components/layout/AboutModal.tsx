"use client";

import React from "react";
import { X, Github, Mail } from "lucide-react";

interface AboutModalProps {
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  return (
    <div
      className="about-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="About VERO"
    >
      <div className="about-card" onClick={(e) => e.stopPropagation()}>
        {/* Close button */}
        <button className="about-close" onClick={onClose} aria-label="Close">
          <X size={14} />
        </button>

        {/* App Icon */}
        <div className="about-icon">
          <span>V</span>
        </div>

        {/* App Name */}
        <h2 className="about-name">VERO</h2>
        <span className="about-version">v0.0.1</span>

        {/* Description */}
        <p className="about-description">
          AI-powered adversarial truth discovery platform for investigative
          professionals. Systematically challenges assumptions, synthesizes
          evidence, and reveals coherent narratives.
        </p>

        {/* Divider */}
        <div className="about-divider" />

        {/* License */}
        <p className="about-license">MIT License | Jason Paul Michaels</p>

        {/* Links */}
        <div className="about-links">
          <a
            href="https://github.com/sanchez314c"
            target="_blank"
            rel="noopener noreferrer"
            className="about-pill"
          >
            <Github size={13} />
            <span>sanchez314c</span>
          </a>
          <a href="mailto:software@jasonpaulmichaels.co" className="about-pill">
            <Mail size={13} />
            <span>software@jasonpaulmichaels.co</span>
          </a>
        </div>
      </div>
    </div>
  );
};
