/**
 * Hypothesis Form Component
 * Create and edit hypotheses with validation
 */

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { X, Plus, Lightbulb, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Hypothesis } from "../hooks/use-hypotheses";

const hypothesisFormSchema = z.object({
  statement: z
    .string()
    .min(10, "Statement must be at least 10 characters")
    .max(5000, "Statement must be less than 5000 characters"),
  rationale: z
    .string()
    .max(10000, "Rationale must be less than 10000 characters")
    .optional(),
  status: z.enum(["DRAFT", "ACTIVE", "VALIDATED", "REFUTED"]).default("DRAFT"),
  confidence: z
    .number()
    .min(0, "Confidence must be at least 0")
    .max(1, "Confidence must be at most 1")
    .optional(),
  tags: z.array(z.string().max(50)).default([]),
});

type HypothesisFormData = z.infer<typeof hypothesisFormSchema>;

export interface HypothesisFormProps {
  initialData?: Partial<Hypothesis>;
  onSubmit: (data: HypothesisFormData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  mode?: "create" | "edit";
  className?: string;
}

/**
 * Form component for creating or editing hypotheses
 */
export function HypothesisForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = "create",
  className,
}: HypothesisFormProps): React.ReactElement {
  const [tagInput, setTagInput] = React.useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<HypothesisFormData>({
    resolver: zodResolver(hypothesisFormSchema),
    defaultValues: {
      statement: initialData?.statement ?? "",
      rationale: initialData?.rationale ?? "",
      status: initialData?.status ?? "DRAFT",
      confidence: initialData?.confidence ?? undefined,
      tags: initialData?.tags ?? [],
    },
  });

  const tags = watch("tags");
  const statement = watch("statement");
  const confidence = watch("confidence");

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setValue("tags", [...tags, trimmed], { shouldDirty: true });
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setValue(
      "tags",
      tags.filter((t) => t !== tagToRemove),
      { shouldDirty: true },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const onFormSubmit = async (data: HypothesisFormData) => {
    await onSubmit(data);
  };

  return (
    <form
      onSubmit={handleSubmit(onFormSubmit)}
      className={cn("space-y-6", className)}
    >
      {/* Statement */}
      <div>
        <label
          htmlFor="statement"
          className="block text-sm font-medium text-surface-200 mb-2"
        >
          Hypothesis Statement *
        </label>
        <div className="relative">
          <textarea
            id="statement"
            {...register("statement")}
            rows={4}
            placeholder="Enter your hypothesis statement..."
            className={cn(
              "w-full px-4 py-3 rounded-lg border bg-surface-900",
              "text-surface-100 placeholder:text-surface-500",
              "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:border-transparent",
              "transition-colors duration-200",
              errors.statement
                ? "border-red-500"
                : "border-surface-700 hover:border-surface-600",
            )}
          />
          <div className="absolute bottom-2 right-2 text-xs text-surface-500">
            {statement.length} / 5000
          </div>
        </div>
        {errors.statement && (
          <p className="mt-1 text-sm text-red-400 flex items-center gap-1">
            <AlertTriangle className="w-4 h-4" />
            {errors.statement.message}
          </p>
        )}
        <p className="mt-1 text-xs text-surface-500 flex items-center gap-1">
          <Lightbulb className="w-3 h-3" />
          Be specific and testable. Good hypotheses can be validated or refuted.
        </p>
      </div>

      {/* Rationale */}
      <div>
        <label
          htmlFor="rationale"
          className="block text-sm font-medium text-surface-200 mb-2"
        >
          Rationale
        </label>
        <textarea
          id="rationale"
          {...register("rationale")}
          rows={3}
          placeholder="Explain the reasoning behind this hypothesis..."
          className={cn(
            "w-full px-4 py-3 rounded-lg border bg-surface-900",
            "text-surface-100 placeholder:text-surface-500",
            "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:border-transparent",
            "transition-colors duration-200",
            "border-surface-700 hover:border-surface-600",
          )}
        />
        {errors.rationale && (
          <p className="mt-1 text-sm text-red-400">
            {errors.rationale.message}
          </p>
        )}
      </div>

      {/* Status and Confidence Row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Status */}
        <div>
          <label
            htmlFor="status"
            className="block text-sm font-medium text-surface-200 mb-2"
          >
            Status
          </label>
          <select
            id="status"
            {...register("status")}
            className={cn(
              "w-full px-4 py-2.5 rounded-lg border bg-surface-900",
              "text-surface-100",
              "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:border-transparent",
              "transition-colors duration-200",
              "border-surface-700 hover:border-surface-600",
            )}
          >
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="VALIDATED">Validated</option>
            <option value="REFUTED">Refuted</option>
          </select>
        </div>

        {/* Confidence */}
        <div>
          <label
            htmlFor="confidence"
            className="block text-sm font-medium text-surface-200 mb-2"
          >
            Initial Confidence
          </label>
          <div className="flex items-center gap-3">
            <input
              id="confidence"
              type="range"
              min="0"
              max="1"
              step="0.05"
              {...register("confidence", { valueAsNumber: true })}
              className="flex-1 h-2 bg-surface-700 rounded-lg appearance-none cursor-pointer accent-vero-500"
            />
            <span className="text-sm font-mono text-surface-300 w-12 text-right">
              {confidence !== undefined
                ? `${Math.round(confidence * 100)}%`
                : "--"}
            </span>
          </div>
        </div>
      </div>

      {/* Tags */}
      <div>
        <label
          htmlFor="tags"
          className="block text-sm font-medium text-surface-200 mb-2"
        >
          Tags
        </label>
        <div className="flex flex-wrap gap-2 mb-2">
          {tags.map((tag) => (
            <motion.span
              key={tag}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-vero-900 text-vero-300 text-sm"
            >
              {tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="hover:text-vero-100 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            id="tags"
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Add a tag..."
            className={cn(
              "flex-1 px-4 py-2 rounded-lg border bg-surface-900",
              "text-surface-100 placeholder:text-surface-500",
              "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:border-transparent",
              "transition-colors duration-200",
              "border-surface-700 hover:border-surface-600",
            )}
          />
          <button
            type="button"
            onClick={handleAddTag}
            disabled={!tagInput.trim()}
            className={cn(
              "px-4 py-2 rounded-lg font-medium transition-colors",
              "bg-surface-700 text-surface-200 hover:bg-surface-600",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-800">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className={cn(
              "px-4 py-2 rounded-lg font-medium transition-colors",
              "bg-surface-700 text-surface-200 hover:bg-surface-600",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isLoading || !isDirty}
          className={cn(
            "px-6 py-2 rounded-lg font-medium transition-colors",
            "bg-vero-600 text-white hover:bg-vero-500",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "flex items-center gap-2",
          )}
        >
          {isLoading && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
            />
          )}
          {mode === "create" ? "Create Hypothesis" : "Save Changes"}
        </button>
      </div>
    </form>
  );
}

export default HypothesisForm;
