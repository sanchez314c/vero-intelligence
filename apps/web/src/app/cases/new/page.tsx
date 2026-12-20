"use client";

/**
 * Create New Case Page
 */

import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, FolderPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { CaseForm } from "@/features/cases/components";
import { useCreateCase } from "@/features/cases/hooks";

export default function NewCasePage() {
  const router = useRouter();

  const { createCase, isCreating, isError, error } = useCreateCase({
    onSuccess: (caseData) => {
      router.push(`/cases/${caseData.id}`);
    },
  });

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border bg-background px-6 py-4">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/cases"
            className="inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary"
          >
            <ArrowLeft size={16} />
            Back to Cases
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-3xl px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-border bg-surface p-6"
        >
          {/* Title */}
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-900/50 text-emerald-400">
              <FolderPlus size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">
                Create New Case
              </h1>
              <p className="text-sm text-text-muted">
                Start a new investigation by providing case details
              </p>
            </div>
          </div>

          {/* Error message */}
          {isError && (
            <div className="mb-6 rounded-lg border border-red-700 bg-red-900/20 p-4">
              <p className="text-sm text-red-400">
                {error?.message || "Failed to create case. Please try again."}
              </p>
            </div>
          )}

          {/* Form */}
          <CaseForm
            mode="create"
            isLoading={isCreating}
            onSubmit={(data) => createCase(data as any)}
            onCancel={() => router.push("/cases")}
          />
        </motion.div>
      </main>
    </div>
  );
}
