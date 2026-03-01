/**
 * Avatar Component
 * User avatar using Radix UI Avatar primitive
 */

import * as React from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn.js";

const avatarVariants = cva(
  ["relative flex shrink-0 overflow-hidden rounded-full", "bg-muted"],
  {
    variants: {
      size: {
        xs: "h-6 w-6 text-xs",
        sm: "h-8 w-8 text-sm",
        md: "h-10 w-10 text-base",
        lg: "h-12 w-12 text-lg",
        xl: "h-16 w-16 text-xl",
        "2xl": "h-20 w-20 text-2xl",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
);

export interface AvatarProps
  extends
    React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>,
    VariantProps<typeof avatarVariants> {}

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  AvatarProps
>(
  ({ className, size, ...props }, ref): React.ReactElement => (
    <AvatarPrimitive.Root
      ref={ref}
      className={cn(avatarVariants({ size }), className)}
      {...props}
    />
  ),
);

Avatar.displayName = "Avatar";

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(
  ({ className, ...props }, ref): React.ReactElement => (
    <AvatarPrimitive.Image
      ref={ref}
      className={cn("aspect-square h-full w-full object-cover", className)}
      {...props}
    />
  ),
);

AvatarImage.displayName = "AvatarImage";

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(
  ({ className, ...props }, ref): React.ReactElement => (
    <AvatarPrimitive.Fallback
      ref={ref}
      className={cn(
        "flex h-full w-full items-center justify-center rounded-full",
        "bg-muted text-muted-foreground font-medium",
        className,
      )}
      {...props}
    />
  ),
);

AvatarFallback.displayName = "AvatarFallback";

export interface SimpleAvatarProps extends VariantProps<typeof avatarVariants> {
  /** Image source URL */
  src?: string;
  /** Alt text for image */
  alt?: string;
  /** Fallback text (usually initials) */
  fallback?: string;
  /** Additional class name */
  className?: string;
  /** Status indicator */
  status?: "online" | "offline" | "away" | "busy";
}

const getStatusColor = (status: SimpleAvatarProps["status"]): string => {
  switch (status) {
    case "online":
      return "bg-success";
    case "offline":
      return "bg-muted-foreground";
    case "away":
      return "bg-warning";
    case "busy":
      return "bg-error";
    default:
      return "";
  }
};

const getStatusSize = (size: SimpleAvatarProps["size"]): string => {
  switch (size) {
    case "xs":
      return "h-1.5 w-1.5";
    case "sm":
      return "h-2 w-2";
    case "lg":
      return "h-3 w-3";
    case "xl":
    case "2xl":
      return "h-4 w-4";
    default:
      return "h-2.5 w-2.5";
  }
};

const SimpleAvatar = ({
  src,
  alt = "",
  fallback,
  size = "md",
  status,
  className,
}: SimpleAvatarProps): React.ReactElement => (
  <div className="relative inline-block">
    <Avatar size={size} className={className}>
      {src && <AvatarImage src={src} alt={alt} />}
      <AvatarFallback>
        {fallback || alt?.charAt(0)?.toUpperCase() || "?"}
      </AvatarFallback>
    </Avatar>
    {status && (
      <span
        className={cn(
          "absolute bottom-0 right-0 rounded-full border-2 border-background",
          getStatusColor(status),
          getStatusSize(size),
        )}
        aria-label={`Status: ${status}`}
      />
    )}
  </div>
);

SimpleAvatar.displayName = "SimpleAvatar";

export interface AvatarGroupProps {
  /** Maximum avatars to show */
  max?: number;
  /** Avatar size */
  size?: SimpleAvatarProps["size"];
  /** Avatars data */
  avatars: Array<{
    src?: string;
    alt?: string;
    fallback?: string;
  }>;
  /** Additional class name */
  className?: string;
}

const AvatarGroup = ({
  max = 4,
  size = "md",
  avatars,
  className,
}: AvatarGroupProps): React.ReactElement => {
  const visibleAvatars = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <div className={cn("flex -space-x-2", className)}>
      {visibleAvatars.map((avatar, index) => (
        <SimpleAvatar
          key={index}
          src={avatar.src}
          alt={avatar.alt}
          fallback={avatar.fallback}
          size={size}
          className="ring-2 ring-background"
        />
      ))}
      {remaining > 0 && (
        <Avatar size={size} className="ring-2 ring-background">
          <AvatarFallback>+{remaining}</AvatarFallback>
        </Avatar>
      )}
    </div>
  );
};

AvatarGroup.displayName = "AvatarGroup";

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  SimpleAvatar,
  AvatarGroup,
  avatarVariants,
};

export default Avatar;
