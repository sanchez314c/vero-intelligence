"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "@/lib/query-client";
import { useEffect, useState } from "react";
import { SocketProvider } from "@/features/collaboration/providers/socket-provider";
import { NotificationToastProvider } from "@/features/collaboration/components/notification-toast";

interface ProvidersProps {
  children: React.ReactNode;
}

/**
 * Root providers wrapper for the VERO application.
 * Includes React Query, Zustand (implicit), and theme management.
 */
export function Providers({ children }: ProvidersProps) {
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch by only rendering after mount
  useEffect(() => {
    setMounted(true);

    // Apply dark mode by default
    document.documentElement.classList.add("dark");
  }, []);

  if (!mounted) {
    // Return a loading state or null to prevent hydration mismatch
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SocketProvider>
        <NotificationToastProvider>{children}</NotificationToastProvider>
      </SocketProvider>
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools
          initialIsOpen={false}
          position="bottom"
          buttonPosition="bottom-right"
        />
      )}
    </QueryClientProvider>
  );
}

/**
 * Theme provider hook for managing dark/light mode.
 * VERO defaults to dark mode.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const stored = localStorage.getItem("vero-theme") as
      | "dark"
      | "light"
      | null;
    if (stored) {
      setThemeState(stored);
      document.documentElement.classList.toggle("dark", stored === "dark");
    }
  }, []);

  const setTheme = (newTheme: "dark" | "light") => {
    setThemeState(newTheme);
    localStorage.setItem("vero-theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return { theme, setTheme, toggleTheme };
}
