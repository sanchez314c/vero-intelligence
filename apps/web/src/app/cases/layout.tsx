"use client";

/**
 * Cases Layout
 * Wrapper layout for all case pages
 */

import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "@/lib/query-client";
import { useState } from "react";

interface CasesLayoutProps {
  children: ReactNode;
}

export default function CasesLayout({ children }: CasesLayoutProps) {
  // Create a client instance that persists across re-renders
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen">{children}</div>
    </QueryClientProvider>
  );
}
