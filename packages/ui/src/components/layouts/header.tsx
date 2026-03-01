/**
 * Header Component
 * Top header bar with navigation and actions
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn.js";

const headerVariants = cva(
  [
    "flex items-center justify-between",
    "border-b border-border bg-card",
    "px-4",
  ],
  {
    variants: {
      size: {
        sm: "h-12",
        md: "h-14",
        lg: "h-16",
      },
      sticky: {
        true: "sticky top-0 z-40",
        false: "",
      },
    },
    defaultVariants: {
      size: "lg",
      sticky: true,
    },
  },
);

export interface HeaderProps
  extends
    React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof headerVariants> {
  /** Logo or brand element */
  logo?: React.ReactNode;
  /** Center navigation or content */
  center?: React.ReactNode;
  /** Right side actions */
  actions?: React.ReactNode;
}

const Header = React.forwardRef<HTMLElement, HeaderProps>(
  (
    { className, size, sticky, logo, center, actions, children, ...props },
    ref,
  ): React.ReactElement => (
    <header
      ref={ref}
      className={cn(headerVariants({ size, sticky }), className)}
      {...props}
    >
      <div className="flex items-center gap-4">
        {logo}
        {children}
      </div>
      {center && <div className="flex-1 flex justify-center">{center}</div>}
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  ),
);

Header.displayName = "Header";

export interface HeaderNavProps extends React.HTMLAttributes<HTMLElement> {}

const HeaderNav = React.forwardRef<HTMLElement, HeaderNavProps>(
  ({ className, children, ...props }, ref): React.ReactElement => (
    <nav
      ref={ref}
      className={cn("flex items-center gap-1", className)}
      {...props}
    >
      {children}
    </nav>
  ),
);

HeaderNav.displayName = "HeaderNav";

const headerNavItemVariants = cva(
  [
    "px-3 py-2 rounded-md text-sm font-medium",
    "transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  ],
  {
    variants: {
      active: {
        true: "bg-primary/10 text-primary",
        false: "text-muted-foreground hover:bg-accent hover:text-foreground",
      },
    },
    defaultVariants: {
      active: false,
    },
  },
);

export interface HeaderNavItemProps
  extends
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof headerNavItemVariants> {
  /** Use as prop for custom link component */
  as?: React.ElementType;
}

const HeaderNavItem = React.forwardRef<HTMLAnchorElement, HeaderNavItemProps>(
  (
    { className, active, as: Component = "a", children, ...props },
    ref,
  ): React.ReactElement => (
    <Component
      ref={ref}
      className={cn(headerNavItemVariants({ active }), className)}
      {...props}
    >
      {children}
    </Component>
  ),
);

HeaderNavItem.displayName = "HeaderNavItem";

export interface BreadcrumbProps extends React.HTMLAttributes<HTMLElement> {
  /** Separator between items */
  separator?: React.ReactNode;
}

const ChevronRightIcon = (): React.ReactElement => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="text-muted-foreground"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(
  (
    { className, separator = <ChevronRightIcon />, children, ...props },
    ref,
  ): React.ReactElement => {
    const items = React.Children.toArray(children);

    return (
      <nav ref={ref} aria-label="Breadcrumb" className={className} {...props}>
        <ol className="flex items-center gap-1">
          {items.map((item, index) => (
            <li key={index} className="flex items-center gap-1">
              {item}
              {index < items.length - 1 && separator}
            </li>
          ))}
        </ol>
      </nav>
    );
  },
);

Breadcrumb.displayName = "Breadcrumb";

const breadcrumbItemVariants = cva("text-sm transition-colors", {
  variants: {
    active: {
      true: "text-foreground font-medium",
      false: "text-muted-foreground hover:text-foreground",
    },
  },
  defaultVariants: {
    active: false,
  },
});

export interface BreadcrumbItemProps
  extends
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof breadcrumbItemVariants> {
  /** Use as prop for custom link component */
  as?: React.ElementType;
}

const BreadcrumbItem = React.forwardRef<HTMLAnchorElement, BreadcrumbItemProps>(
  (
    { className, active, as: Component = "a", ...props },
    ref,
  ): React.ReactElement => (
    <Component
      ref={ref}
      className={cn(breadcrumbItemVariants({ active }), className)}
      aria-current={active ? "page" : undefined}
      {...props}
    />
  ),
);

BreadcrumbItem.displayName = "BreadcrumbItem";

export interface SearchBarProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Container class name */
  containerClassName?: string;
  /** Search icon */
  icon?: React.ReactNode;
}

const SearchIcon = (): React.ReactElement => (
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
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const SearchBar = React.forwardRef<HTMLInputElement, SearchBarProps>(
  (
    { className, containerClassName, icon = <SearchIcon />, ...props },
    ref,
  ): React.ReactElement => (
    <div className={cn("relative flex items-center", containerClassName)}>
      <span className="absolute left-3 text-muted-foreground">{icon}</span>
      <input
        ref={ref}
        type="search"
        className={cn(
          "h-9 w-full rounded-md border border-input bg-background pl-9 pr-3",
          "text-sm placeholder:text-muted-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "transition-colors duration-150",
          className,
        )}
        {...props}
      />
    </div>
  ),
);

SearchBar.displayName = "SearchBar";

export {
  Header,
  HeaderNav,
  HeaderNavItem,
  Breadcrumb,
  BreadcrumbItem,
  SearchBar,
  headerVariants,
  headerNavItemVariants,
  breadcrumbItemVariants,
};

export default Header;
