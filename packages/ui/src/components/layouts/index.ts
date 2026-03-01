/**
 * Layout Components Barrel Export
 * Re-exports all layout components
 */

// App Layout
export {
  AppLayout,
  PageContainer,
  PageHeader,
  PageSection,
  SplitLayout,
  EmptyState,
  type AppLayoutProps,
  type PageContainerProps,
  type PageHeaderProps,
  type PageSectionProps,
  type SplitLayoutProps,
  type EmptyStateProps,
} from "./app-layout.js";

// Sidebar
export {
  Sidebar,
  SidebarNavItem,
  SidebarNavGroup,
  sidebarVariants,
  navItemVariants,
  type SidebarProps,
  type SidebarNavItemProps,
  type SidebarNavGroupProps,
} from "./sidebar.js";

// Header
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
  type HeaderProps,
  type HeaderNavProps,
  type HeaderNavItemProps,
  type BreadcrumbProps,
  type BreadcrumbItemProps,
  type SearchBarProps,
} from "./header.js";
