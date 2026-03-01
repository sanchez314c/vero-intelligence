/**
 * Badge Component
 * Status badges with multiple variants
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn.js";

const badgeVariants = cva(
  [
    "inline-flex items-center rounded-full border px-2.5 py-0.5",
    "text-xs font-semibold",
    "transition-colors",
    "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  ],
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground",
        outline: "border-border text-foreground",
        success: "border-transparent bg-success text-success-foreground",
        warning: "border-transparent bg-warning text-warning-foreground",
        error: "border-transparent bg-error text-error-foreground",
        info: "border-transparent bg-info text-info-foreground",
        ghost: "border-transparent bg-muted text-muted-foreground",
      },
      size: {
        sm: "px-2 py-0 text-[10px]",
        md: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  /** Left icon element */
  leftIcon?: React.ReactNode;
  /** Right icon element */
  rightIcon?: React.ReactNode;
  /** Pulsing dot indicator */
  dot?: boolean;
  /** Dot color (CSS color or Tailwind class) */
  dotColor?: string;
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  (
    {
      className,
      variant,
      size,
      leftIcon,
      rightIcon,
      dot,
      dotColor,
      children,
      ...props
    },
    ref,
  ): React.ReactElement => {
    const getDotColorClass = (): string => {
      if (dotColor) return dotColor;
      switch (variant) {
        case "success":
          return "bg-success-foreground";
        case "warning":
          return "bg-warning-foreground";
        case "error":
        case "destructive":
          return "bg-error-foreground";
        case "info":
          return "bg-info-foreground";
        default:
          return "bg-current";
      }
    };

    return (
      <div
        ref={ref}
        className={cn(badgeVariants({ variant, size }), className)}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              "mr-1.5 h-1.5 w-1.5 rounded-full animate-pulse",
              getDotColorClass(),
            )}
          />
        )}
        {leftIcon && <span className="mr-1 [&_svg]:size-3">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="ml-1 [&_svg]:size-3">{rightIcon}</span>}
      </div>
    );
  },
);

Badge.displayName = "Badge";

export { Badge, badgeVariants };
export default Badge;
