/**
 * App Layout Component
 * Main application shell with sidebar and header
 */

import * as React from "react";
import { cn } from "../../utils/cn.js";

export interface AppLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Sidebar element */
  sidebar?: React.ReactNode;
  /** Header element */
  header?: React.ReactNode;
  /** Footer element */
  footer?: React.ReactNode;
  /** Sidebar collapsed state */
  sidebarCollapsed?: boolean;
  /** Whether sidebar is visible */
  sidebarVisible?: boolean;
}

const AppLayout = React.forwardRef<HTMLDivElement, AppLayoutProps>(
  (
    {
      className,
      sidebar,
      header,
      footer,
      children,
      sidebarCollapsed = false,
      sidebarVisible = true,
      ...props
    },
    ref,
  ): React.ReactElement => (
    <div
      ref={ref}
      className={cn("flex h-screen overflow-hidden bg-background", className)}
      {...props}
    >
      {sidebarVisible && sidebar && (
        <div className="relative shrink-0">{sidebar}</div>
      )}
      <div className="flex flex-1 flex-col overflow-hidden">
        {header}
        <main className="flex-1 overflow-auto">{children}</main>
        {footer}
      </div>
    </div>
  ),
);

AppLayout.displayName = "AppLayout";

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Maximum width constraint */
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full" | "none";
  /** Padding size */
  padding?: "none" | "sm" | "md" | "lg";
}

const maxWidthClasses = {
  sm: "max-w-screen-sm",
  md: "max-w-screen-md",
  lg: "max-w-screen-lg",
  xl: "max-w-screen-xl",
  "2xl": "max-w-screen-2xl",
  full: "max-w-full",
  none: "",
} as const;

const paddingClasses = {
  none: "p-0",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
} as const;

const PageContainer = React.forwardRef<HTMLDivElement, PageContainerProps>(
  (
    { className, maxWidth = "xl", padding = "md", children, ...props },
    ref,
  ): React.ReactElement => (
    <div
      ref={ref}
      className={cn(
        "mx-auto w-full",
        maxWidthClasses[maxWidth],
        paddingClasses[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  ),
);

PageContainer.displayName = "PageContainer";

export interface PageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Page title */
  title: string;
  /** Page description */
  description?: string;
  /** Action buttons */
  actions?: React.ReactNode;
  /** Breadcrumb navigation */
  breadcrumb?: React.ReactNode;
}

const PageHeader = React.forwardRef<HTMLDivElement, PageHeaderProps>(
  (
    { className, title, description, actions, breadcrumb, ...props },
    ref,
  ): React.ReactElement => (
    <div ref={ref} className={cn("mb-6 space-y-4", className)} {...props}>
      {breadcrumb}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  ),
);

PageHeader.displayName = "PageHeader";

export interface PageSectionProps extends React.HTMLAttributes<HTMLElement> {
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
  /** Section actions */
  actions?: React.ReactNode;
}

const PageSection = React.forwardRef<HTMLElement, PageSectionProps>(
  (
    { className, title, description, actions, children, ...props },
    ref,
  ): React.ReactElement => (
    <section ref={ref} className={cn("mb-8", className)} {...props}>
      {(title || description || actions) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            {title && (
              <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  ),
);

PageSection.displayName = "PageSection";

export interface SplitLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Left/main panel content */
  main: React.ReactNode;
  /** Right/side panel content */
  side: React.ReactNode;
  /** Side panel position */
  sidePosition?: "left" | "right";
  /** Side panel width */
  sideWidth?: string;
  /** Responsive collapse breakpoint */
  collapseAt?: "sm" | "md" | "lg" | "xl" | "none";
}

const collapseClasses = {
  sm: "sm:flex-row",
  md: "md:flex-row",
  lg: "lg:flex-row",
  xl: "xl:flex-row",
  none: "flex-row",
} as const;

const SplitLayout = React.forwardRef<HTMLDivElement, SplitLayoutProps>(
  (
    {
      className,
      main,
      side,
      sidePosition = "right",
      sideWidth = "320px",
      collapseAt = "md",
      ...props
    },
    ref,
  ): React.ReactElement => (
    <div
      ref={ref}
      className={cn(
        "flex flex-col gap-6",
        collapseClasses[collapseAt],
        className,
      )}
      {...props}
    >
      {sidePosition === "left" && (
        <div className="shrink-0" style={{ width: sideWidth }}>
          {side}
        </div>
      )}
      <div className="flex-1 min-w-0">{main}</div>
      {sidePosition === "right" && (
        <div className="shrink-0" style={{ width: sideWidth }}>
          {side}
        </div>
      )}
    </div>
  ),
);

SplitLayout.displayName = "SplitLayout";

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Icon element */
  icon?: React.ReactNode;
  /** Title text */
  title: string;
  /** Description text */
  description?: string;
  /** Action element (button, link, etc.) */
  action?: React.ReactNode;
}

const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  (
    { className, icon, title, description, action, ...props },
    ref,
  ): React.ReactElement => (
    <div
      ref={ref}
      className={cn(
        "flex flex-col items-center justify-center py-12 text-center",
        className,
      )}
      {...props}
    >
      {icon && (
        <div className="mb-4 text-muted-foreground [&_svg]:h-12 [&_svg]:w-12">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  ),
);

EmptyState.displayName = "EmptyState";

export {
  AppLayout,
  PageContainer,
  PageHeader,
  PageSection,
  SplitLayout,
  EmptyState,
};

export default AppLayout;
