/**
 * Sidebar Component
 * Navigation sidebar with collapsible behavior
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn.js";
import { SimpleTooltip } from "../primitives/tooltip.js";

const sidebarVariants = cva(
  [
    "flex flex-col",
    "bg-card border-r border-border",
    "transition-all duration-200 ease-in-out",
  ],
  {
    variants: {
      collapsed: {
        true: "w-16",
        false: "w-64",
      },
      position: {
        left: "left-0",
        right: "right-0 border-l border-r-0",
      },
    },
    defaultVariants: {
      collapsed: false,
      position: "left",
    },
  },
);

export interface SidebarProps
  extends
    React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof sidebarVariants> {
  /** Header content (logo, etc.) */
  header?: React.ReactNode;
  /** Footer content (user menu, etc.) */
  footer?: React.ReactNode;
  /** Collapsed state */
  collapsed?: boolean;
  /** Collapse change handler */
  onCollapsedChange?: (collapsed: boolean) => void;
}

const ChevronLeftIcon = (): React.ReactElement => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m15 18-6-6 6-6" />
  </svg>
);

const ChevronRightIcon = (): React.ReactElement => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(
  (
    {
      className,
      collapsed = false,
      position,
      header,
      footer,
      children,
      onCollapsedChange,
      ...props
    },
    ref,
  ): React.ReactElement => (
    <aside
      ref={ref}
      className={cn(sidebarVariants({ collapsed, position }), className)}
      data-collapsed={collapsed}
      {...props}
    >
      {header && (
        <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
          {header}
        </div>
      )}
      <nav className="flex-1 overflow-y-auto p-2">{children}</nav>
      {footer && (
        <div className="shrink-0 border-t border-border p-2">{footer}</div>
      )}
      {onCollapsedChange && (
        <button
          type="button"
          onClick={() => onCollapsedChange(!collapsed)}
          className={cn(
            "absolute top-20 -right-3 z-10",
            "flex h-6 w-6 items-center justify-center",
            "rounded-full border border-border bg-card",
            "text-muted-foreground hover:text-foreground",
            "shadow-sm transition-colors",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </button>
      )}
    </aside>
  ),
);

Sidebar.displayName = "Sidebar";

const navItemVariants = cva(
  [
    "flex items-center gap-3 rounded-md px-3 py-2",
    "text-sm font-medium",
    "transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  ],
  {
    variants: {
      active: {
        true: "bg-primary/10 text-primary",
        false: "text-muted-foreground hover:bg-accent hover:text-foreground",
      },
      collapsed: {
        true: "justify-center px-2",
        false: "",
      },
    },
    defaultVariants: {
      active: false,
      collapsed: false,
    },
  },
);

export interface SidebarNavItemProps
  extends
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof navItemVariants> {
  /** Icon element */
  icon?: React.ReactNode;
  /** Label text */
  label: string;
  /** Badge content */
  badge?: React.ReactNode;
  /** Use as prop for custom link component */
  as?: React.ElementType;
}

const SidebarNavItem = React.forwardRef<HTMLAnchorElement, SidebarNavItemProps>(
  (
    {
      className,
      active,
      collapsed,
      icon,
      label,
      badge,
      as: Component = "a",
      ...props
    },
    ref,
  ): React.ReactElement => {
    const content = (
      <Component
        ref={ref}
        className={cn(navItemVariants({ active, collapsed }), className)}
        {...props}
      >
        {icon && <span className="shrink-0 [&_svg]:size-5">{icon}</span>}
        {!collapsed && <span className="flex-1 truncate">{label}</span>}
        {!collapsed && badge && <span>{badge}</span>}
      </Component>
    );

    if (collapsed) {
      return (
        <SimpleTooltip content={label} side="right">
          {content}
        </SimpleTooltip>
      );
    }

    return content;
  },
);

SidebarNavItem.displayName = "SidebarNavItem";

export interface SidebarNavGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Group label */
  label?: string;
  /** Collapsed state */
  collapsed?: boolean;
}

const SidebarNavGroup = ({
  className,
  label,
  collapsed,
  children,
  ...props
}: SidebarNavGroupProps): React.ReactElement => (
  <div className={cn("mb-4", className)} {...props}>
    {label && !collapsed && (
      <h4 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </h4>
    )}
    {collapsed && label && (
      <div className="mb-2 h-px bg-border" aria-hidden="true" />
    )}
    <div className="space-y-1">{children}</div>
  </div>
);

SidebarNavGroup.displayName = "SidebarNavGroup";

export {
  Sidebar,
  SidebarNavItem,
  SidebarNavGroup,
  sidebarVariants,
  navItemVariants,
};

export default Sidebar;
