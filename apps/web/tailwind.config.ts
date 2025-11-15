import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Neo-Noir Glass Monitor palette
        background: {
          DEFAULT: "#0a0b0e",
          secondary: "#0d0e12",
        },
        surface: {
          DEFAULT: "#111318",
          secondary: "#161820",
          hover: "#1c1f2a",
          // Legacy compat aliases
          300: "#8892a4",
          400: "#545d6e",
          500: "#545d6e",
          600: "#3a3f4a",
          700: "#1c1f2a",
          800: "#111318",
          900: "#0d0e12",
          950: "#0a0b0e",
        },
        border: {
          DEFAULT: "rgba(255,255,255,0.05)",
          hover: "rgba(255,255,255,0.10)",
        },
        // Primary accent — teal
        primary: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          200: "#99f6e4",
          300: "#5eead4",
          400: "#2dd4bf",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
          800: "#115e59",
          900: "#134e4a",
          950: "#042f2e",
          DEFAULT: "#14b8a6",
          foreground: "#0a0b0e",
        },
        // VERO teal (same as primary)
        vero: {
          400: "#14b8a6",
          500: "#0d9488",
          600: "#0d9488",
          foreground: "#0a0b0e",
        },
        // Text
        text: {
          primary: "#e8eaf0",
          secondary: "#8892a4",
          muted: "#545d6e",
          disabled: "#3a3f4a",
        },
        // Semantic
        success: {
          DEFAULT: "#14b8a6",
          foreground: "#0a0b0e",
          muted: "#0d9488",
        },
        warning: {
          DEFAULT: "#eab308",
          foreground: "#0a0b0e",
          muted: "#ca8a04",
        },
        error: {
          DEFAULT: "#ef4444",
          foreground: "#ffffff",
          muted: "#dc2626",
        },
        info: {
          DEFAULT: "#60a5fa",
          foreground: "#ffffff",
          muted: "#3b82f6",
        },
        // shadcn compat
        foreground: { DEFAULT: "#e8eaf0" },
        card: { DEFAULT: "#111318", foreground: "#e8eaf0" },
        popover: { DEFAULT: "#161820", foreground: "#e8eaf0" },
        secondary: { DEFAULT: "#161820", foreground: "#e8eaf0" },
        destructive: { DEFAULT: "#ef4444", foreground: "#ffffff" },
        muted: { DEFAULT: "#161820", foreground: "#545d6e" },
        accent: { DEFAULT: "#14b8a6", foreground: "#0a0b0e" },
        input: "rgba(255,255,255,0.05)",
        ring: "#14b8a6",
        // Evidence tiers (preserve)
        evidence: {
          tier1: "#14b8a6",
          tier2: "#5eead4",
          tier3: "#eab308",
          tier4: "#f97316",
          tier5: "#ef4444",
        },
        severity: {
          critical: "#ef4444",
          high: "#f97316",
          medium: "#eab308",
          low: "#14b8a6",
          info: "#60a5fa",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "monospace",
        ],
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
        xs: ["0.75rem", { lineHeight: "1rem" }],
        sm: ["0.875rem", { lineHeight: "1.25rem" }],
        base: ["1rem", { lineHeight: "1.5rem" }],
        lg: ["1.125rem", { lineHeight: "1.75rem" }],
        xl: ["1.25rem", { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem", { lineHeight: "2rem" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem" }],
        "4xl": ["2.25rem", { lineHeight: "2.5rem" }],
      },
      spacing: {
        18: "4.5rem",
        88: "22rem",
        112: "28rem",
        128: "32rem",
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.375rem",
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
        "4xl": "2.5rem",
      },
      boxShadow: {
        "card-sm": "0 1px 3px 0 rgba(0,0,0,0.5)",
        card: "0 4px 16px rgba(0,0,0,0.5), 0 1px 4px rgba(0,0,0,0.35)",
        "card-md": "0 8px 32px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.4)",
        "card-lg": "0 12px 40px rgba(0,0,0,0.65), 0 4px 12px rgba(0,0,0,0.45)",
        "card-xl": "0 24px 60px rgba(0,0,0,0.75)",
        "glow-primary":
          "0 0 20px rgba(20,184,166,0.25), 0 0 6px rgba(20,184,166,0.15)",
        "glow-primary-lg": "0 0 40px rgba(20,184,166,0.35)",
        "glow-success": "0 0 20px rgba(20,184,166,0.3)",
        "glow-error": "0 0 20px rgba(239,68,68,0.3)",
        "glow-warning": "0 0 20px rgba(234,179,8,0.3)",
        "inner-glow": "inset 0 0 20px rgba(20,184,166,0.10)",
      },
      backdropBlur: { xs: "2px" },
      animation: {
        "fade-in": "fadeIn 0.2s ease-out",
        "fade-out": "fadeOut 0.2s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
        "slide-down": "slideDown 0.3s ease-out",
        "slide-in-left": "slideInLeft 0.3s ease-out",
        "slide-in-right": "slideInRight 0.3s ease-out",
        "scale-in": "scaleIn 0.2s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4,0,0.6,1) infinite",
        "pulse-glow": "pulseGlow 2.5s cubic-bezier(0.4,0,0.6,1) infinite",
        "spin-slow": "spin 3s linear infinite",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        fadeOut: { "0%": { opacity: "1" }, "100%": { opacity: "0" } },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideDown: {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideInLeft: {
          "0%": { opacity: "0", transform: "translateX(-10px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(10px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 4px rgba(20,184,166,0.5)" },
          "50%": { boxShadow: "0 0 20px rgba(20,184,166,0.9)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
