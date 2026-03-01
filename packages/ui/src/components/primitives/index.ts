/**
 * Primitive Components Barrel Export
 * Re-exports all primitive UI components
 */

// Button
export { Button, buttonVariants, type ButtonProps } from "./button.js";

// Input
export { Input, inputVariants, type InputProps } from "./input.js";

// Select
export {
  Select,
  SelectItem,
  SelectGroup,
  SelectSeparator,
  selectTriggerVariants,
  type SelectProps,
  type SelectItemProps,
  type SelectGroupProps,
} from "./select.js";

// Modal
export {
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
} from "./modal.js";

// Dropdown
export {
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
} from "./dropdown.js";

// Tooltip
export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  TooltipPortal,
  TooltipArrow,
  SimpleTooltip,
  type TooltipContentProps,
  type SimpleTooltipProps,
} from "./tooltip.js";

// Badge
export { Badge, badgeVariants, type BadgeProps } from "./badge.js";

// Card
export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  cardVariants,
  type CardProps,
} from "./card.js";

// Avatar
export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  SimpleAvatar,
  AvatarGroup,
  avatarVariants,
  type AvatarProps,
  type SimpleAvatarProps,
  type AvatarGroupProps,
} from "./avatar.js";

// Spinner
export {
  Spinner,
  LoadingOverlay,
  DotsSpinner,
  spinnerVariants,
  type SpinnerProps,
  type LoadingOverlayProps,
  type DotsSpinnerProps,
} from "./spinner.js";
