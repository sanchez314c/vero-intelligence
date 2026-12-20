"use client";

/**
 * Case Form Component
 * Form for creating and editing cases
 */

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { X, Plus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  CaseCreate,
  CaseUpdate,
  CaseStatus,
  CasePriority,
  CaseWithRelations,
} from "@vero/core";

interface CaseFormProps {
  initialData?: CaseWithRelations;
  onSubmit: (data: CaseCreate | CaseUpdate) => void;
  onCancel: () => void;
  isLoading?: boolean;
  mode?: "create" | "edit";
}

const statuses: { value: CaseStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "ACTIVE", label: "Active" },
  { value: "CLOSED", label: "Closed" },
  { value: "ARCHIVED", label: "Archived" },
];

const priorities: { value: CasePriority; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
];

export function CaseForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = "create",
}: CaseFormProps) {
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    status: CaseStatus;
    priority: CasePriority;
    tags: string[];
    dueDate: string;
  }>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    status: initialData?.status || "DRAFT",
    priority: initialData?.priority || "MEDIUM",
    tags: initialData?.tags || [],
    dueDate: initialData?.dueDate
      ? new Date(initialData.dueDate).toISOString().split("T")[0]
      : "",
  });

  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag) && formData.tags.length < 10) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.length > 500) {
      newErrors.title = "Title must be 500 characters or less";
    }

    if (formData.description.length > 10000) {
      newErrors.description = "Description must be 10000 characters or less";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const submitData: CaseCreate | CaseUpdate = {
      title: formData.title.trim(),
      description: formData.description.trim() || undefined,
      status: formData.status,
      priority: formData.priority,
      tags: formData.tags,
      dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
    };

    if (mode === "create") {
      (submitData as CaseCreate).organizationId = "org-placeholder";
      (submitData as CaseCreate).createdBy = "user-placeholder";
    }

    onSubmit(submitData);
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {/* Title */}
      <div>
        <label
          htmlFor="title"
          className="mb-2 block text-sm font-medium text-text-secondary"
        >
          Case Title <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={handleInputChange}
          placeholder="Enter a descriptive title for the case"
          className={cn(
            "w-full rounded-lg border bg-surface px-4 py-2.5 text-text-primary",
            "placeholder:text-text-muted",
            "focus:outline-none focus:ring-2 focus:ring-emerald-500",
            errors.title ? "border-red-500" : "border-border",
          )}
        />
        {errors.title && (
          <p className="mt-1 text-sm text-red-400">{errors.title}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="description"
          className="mb-2 block text-sm font-medium text-text-secondary"
        >
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          rows={4}
          placeholder="Provide context and background for this investigation"
          className={cn(
            "w-full resize-none rounded-lg border bg-surface px-4 py-2.5 text-text-primary",
            "placeholder:text-text-muted",
            "focus:outline-none focus:ring-2 focus:ring-emerald-500",
            errors.description ? "border-red-500" : "border-border",
          )}
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-400">{errors.description}</p>
        )}
        <p className="mt-1 text-xs text-text-muted">
          {formData.description.length}/10000 characters
        </p>
      </div>

      {/* Status and Priority */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="status"
            className="mb-2 block text-sm font-medium text-text-secondary"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            value={formData.status}
            onChange={handleInputChange}
            className={cn(
              "w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text-primary",
              "focus:outline-none focus:ring-2 focus:ring-emerald-500",
            )}
          >
            {statuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="priority"
            className="mb-2 block text-sm font-medium text-text-secondary"
          >
            Priority
          </label>
          <select
            id="priority"
            name="priority"
            value={formData.priority}
            onChange={handleInputChange}
            className={cn(
              "w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text-primary",
              "focus:outline-none focus:ring-2 focus:ring-emerald-500",
            )}
          >
            {priorities.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Due Date */}
      <div>
        <label
          htmlFor="dueDate"
          className="mb-2 block text-sm font-medium text-text-secondary"
        >
          Due Date
        </label>
        <input
          type="date"
          id="dueDate"
          name="dueDate"
          value={formData.dueDate}
          onChange={handleInputChange}
          className={cn(
            "w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text-primary",
            "focus:outline-none focus:ring-2 focus:ring-emerald-500",
          )}
        />
      </div>

      {/* Tags */}
      <div>
        <label className="mb-2 block text-sm font-medium text-text-secondary">
          Tags
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            placeholder="Add a tag..."
            maxLength={50}
            className={cn(
              "flex-1 rounded-lg border border-border bg-surface px-4 py-2 text-text-primary",
              "placeholder:text-text-muted",
              "focus:outline-none focus:ring-2 focus:ring-emerald-500",
            )}
          />
          <button
            type="button"
            onClick={handleAddTag}
            disabled={!tagInput.trim() || formData.tags.length >= 10}
            className={cn(
              "rounded-lg bg-surface-hover px-4 py-2",
              "transition-colors hover:bg-surface-secondary",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            <Plus size={20} className="text-text-secondary" />
          </button>
        </div>
        {formData.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {formData.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-hover px-3 py-1 text-sm text-text-secondary"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="rounded-full p-0.5 hover:bg-surface-secondary"
                >
                  <X size={14} className="text-text-muted" />
                </button>
              </span>
            ))}
          </div>
        )}
        <p className="mt-1 text-xs text-text-muted">
          {formData.tags.length}/10 tags
        </p>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 border-t border-border pt-6">
        <button
          type="button"
          onClick={onCancel}
          className={cn(
            "rounded-lg bg-surface-hover px-6 py-2.5 text-sm font-medium text-text-secondary",
            "transition-colors hover:bg-surface-secondary",
          )}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white",
            "transition-colors hover:bg-emerald-700",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          {isLoading && <Loader2 size={16} className="animate-spin" />}
          {mode === "create" ? "Create Case" : "Save Changes"}
        </button>
      </div>
    </motion.form>
  );
}

export default CaseForm;
