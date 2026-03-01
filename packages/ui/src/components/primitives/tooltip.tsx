/**
 * Tooltip Component
 * Tooltip using Radix UI Tooltip primitive
 */

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "../../utils/cn.js";

const TooltipProvider = TooltipPrimitive.Provider;
const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;
const TooltipPortal = TooltipPrimitive.Portal;
const TooltipArrow = TooltipPrimitive.Arrow;

export interface TooltipContentProps extends React.ComponentPropsWithoutRef<
  typeof TooltipPrimitive.Content
> {
  /** Show arrow pointer */
  showArrow?: boolean;
}

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  TooltipContentProps
>(
  (
    { className, sideOffset = 4, showArrow = false, children, ...props },
    ref,
  ): React.ReactElement => (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          "z-50 overflow-hidden rounded-md px-3 py-1.5",
          "bg-foreground text-background text-sm",
          "shadow-lg",
          "animate-in fade-in-0 zoom-in-95",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          "data-[side=bottom]:slide-in-from-top-2",
          "data-[side=left]:slide-in-from-right-2",
          "data-[side=right]:slide-in-from-left-2",
          "data-[side=top]:slide-in-from-bottom-2",
          className,
        )}
        {...props}
      >
        {children}
        {showArrow && (
          <TooltipPrimitive.Arrow
            className="fill-foreground"
            width={11}
            height={5}
          />
        )}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  ),
);

TooltipContent.displayName = "TooltipContent";

export interface SimpleTooltipProps {
  /** Tooltip content */
  content: React.ReactNode;
  /** Tooltip trigger element */
  children: React.ReactNode;
  /** Side to show tooltip */
  side?: "top" | "right" | "bottom" | "left";
  /** Alignment of tooltip */
  align?: "start" | "center" | "end";
  /** Delay before showing tooltip (ms) */
  delayDuration?: number;
  /** Show arrow */
  showArrow?: boolean;
  /** Additional class for content */
  className?: string;
  /** Open state (controlled) */
  open?: boolean;
  /** Open change handler */
  onOpenChange?: (open: boolean) => void;
}

const SimpleTooltip = ({
  content,
  children,
  side = "top",
  align = "center",
  delayDuration = 200,
  showArrow = false,
  className,
  open,
  onOpenChange,
}: SimpleTooltipProps): React.ReactElement => (
  <TooltipProvider delayDuration={delayDuration}>
    <Tooltip open={open} onOpenChange={onOpenChange}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        align={align}
        showArrow={showArrow}
        className={className}
      >
        {content}
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

SimpleTooltip.displayName = "SimpleTooltip";

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  TooltipPortal,
  TooltipArrow,
  SimpleTooltip,
};

export default Tooltip;
