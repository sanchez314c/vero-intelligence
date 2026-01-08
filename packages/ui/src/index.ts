/**
 * @vero/ui
 *
 * Shared UI components for the VERO platform.
 * Dark-first design system with emerald accent.
 *
 * Components, hooks, styles, and utilities for building
 * consistent user interfaces across VERO applications.
 */

// Version
export const version = "1.0.0";

// Utilities
export { cn } from "./utils/cn.js";

// Theme
export {
  theme,
  colors,
  spacing,
  borderRadius,
  shadows,
  typography,
  transitions,
  zIndex,
  breakpoints,
  type Theme,
  type Colors,
  type Spacing,
  type BorderRadius,
  type Shadows,
  type Typography,
  type Transitions,
  type ZIndex,
  type Breakpoints,
} from "./styles/theme.js";

// Primitive Components
export {
  // Button
  Button,
  buttonVariants,
  type ButtonProps,
  // Input
  Input,
  inputVariants,
  type InputProps,
  // Select
  Select,
  SelectItem,
  SelectGroup,
  SelectSeparator,
  selectTriggerVariants,
  type SelectProps,
  type SelectItemProps,
  type SelectGroupProps,
  // Modal
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalTrigger,
  ModalClose,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
  type ModalContentProps,
  // Dropdown
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
  DropdownCheckboxItem,
  DropdownRadioItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownShortcut,
  DropdownGroup,
  DropdownPortal,
  DropdownSub,
  DropdownSubContent,
  DropdownSubTrigger,
  DropdownRadioGroup,
  // Tooltip
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  TooltipPortal,
  TooltipArrow,
  SimpleTooltip,
  type TooltipContentProps,
  type SimpleTooltipProps,
  // Badge
  Badge,
  badgeVariants,
  type BadgeProps,
  // Card
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  cardVariants,
  type CardProps,
  // Avatar
  Avatar,
  AvatarImage,
  AvatarFallback,
  SimpleAvatar,
  AvatarGroup,
  avatarVariants,
  type AvatarProps,
  type SimpleAvatarProps,
  type AvatarGroupProps,
  // Spinner
  Spinner,
  LoadingOverlay,
  DotsSpinner,
  spinnerVariants,
  type SpinnerProps,
  type LoadingOverlayProps,
  type DotsSpinnerProps,
} from "./components/primitives/index.js";

// Layout Components
export {
  // App Layout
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
  // Sidebar
  Sidebar,
  SidebarNavItem,
  SidebarNavGroup,
  sidebarVariants,
  navItemVariants,
  type SidebarProps,
  type SidebarNavItemProps,
  type SidebarNavGroupProps,
  // Header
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
} from "./components/layouts/index.js";
