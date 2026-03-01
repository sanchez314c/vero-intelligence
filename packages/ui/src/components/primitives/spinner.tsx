/**
 * Spinner Component
 * Loading spinner with multiple variants
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn.js";

const spinnerVariants = cva("animate-spin", {
  variants: {
    size: {
      xs: "h-3 w-3",
      sm: "h-4 w-4",
      md: "h-6 w-6",
      lg: "h-8 w-8",
      xl: "h-12 w-12",
    },
    variant: {
      default: "text-primary",
      secondary: "text-muted-foreground",
      white: "text-white",
      current: "text-current",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "default",
  },
});

export interface SpinnerProps
  extends
    React.SVGAttributes<SVGElement>,
    VariantProps<typeof spinnerVariants> {
  /** Accessible label */
  label?: string;
}

const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(
  (
    { className, size, variant, label = "Loading", ...props },
    ref,
  ): React.ReactElement => (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      className={cn(spinnerVariants({ size, variant }), className)}
      role="status"
      aria-label={label}
      {...props}
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  ),
);

Spinner.displayName = "Spinner";

export interface LoadingOverlayProps {
  /** Show the overlay */
  show?: boolean;
  /** Spinner size */
  size?: SpinnerProps["size"];
  /** Loading text */
  text?: string;
  /** Full screen overlay */
  fullScreen?: boolean;
  /** Additional class name */
  className?: string;
}

const LoadingOverlay = ({
  show = true,
  size = "lg",
  text,
  fullScreen = false,
  className,
}: LoadingOverlayProps): React.ReactElement | null => {
  if (!show) return null;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3",
        fullScreen
          ? "fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
          : "absolute inset-0 z-10 bg-background/60",
        className,
      )}
      role="alert"
      aria-busy="true"
      aria-live="polite"
    >
      <Spinner size={size} />
      {text && <p className="text-sm text-muted-foreground">{text}</p>}
    </div>
  );
};

LoadingOverlay.displayName = "LoadingOverlay";

export interface DotsSpinnerProps extends VariantProps<typeof spinnerVariants> {
  /** Additional class name */
  className?: string;
  /** Accessible label */
  label?: string;
}

const dotsVariants = cva("rounded-full animate-pulse", {
  variants: {
    size: {
      xs: "h-1 w-1",
      sm: "h-1.5 w-1.5",
      md: "h-2 w-2",
      lg: "h-3 w-3",
      xl: "h-4 w-4",
    },
    variant: {
      default: "bg-primary",
      secondary: "bg-muted-foreground",
      white: "bg-white",
      current: "bg-current",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "default",
  },
});

const DotsSpinner = ({
  size,
  variant,
  className,
  label = "Loading",
}: DotsSpinnerProps): React.ReactElement => (
  <div
    className={cn("flex items-center gap-1", className)}
    role="status"
    aria-label={label}
  >
    <span
      className={cn(dotsVariants({ size, variant }))}
      style={{ animationDelay: "0ms" }}
    />
    <span
      className={cn(dotsVariants({ size, variant }))}
      style={{ animationDelay: "150ms" }}
    />
    <span
      className={cn(dotsVariants({ size, variant }))}
      style={{ animationDelay: "300ms" }}
    />
    <span className="sr-only">{label}</span>
  </div>
);

DotsSpinner.displayName = "DotsSpinner";

export { Spinner, LoadingOverlay, DotsSpinner, spinnerVariants };
export default Spinner;
