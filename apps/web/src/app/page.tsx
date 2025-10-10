"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Root page - redirects to dashboard.
 */
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-void)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "16px",
        }}
      >
        {/* Teal spinner */}
        <div style={{ position: "relative", width: "64px", height: "64px" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "3px solid rgba(20,184,166,0.20)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "3px solid transparent",
              borderTopColor: "var(--accent-teal)",
              animation: "spin 1s linear infinite",
            }}
          />
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <h1
            style={{
              fontSize: "22px",
              fontWeight: 700,
              letterSpacing: "0.04em",
              color: "var(--accent-teal)",
            }}
          >
            VERO
          </h1>
          <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            Initializing truth discovery protocols...
          </p>
        </div>
      </div>
    </div>
  );
}
