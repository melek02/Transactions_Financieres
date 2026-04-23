import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#a78bfa] text-white",
        secondary: "border-transparent bg-[#ddd6fe] text-[#5b21b6]",
        destructive: "border-transparent bg-[#fca5a5] text-[#7f1d1d]",
        outline: "text-foreground border-[#e9d5ff]",
        success: "border-transparent bg-[#86efac] text-[#14532d]",
        warning: "border-transparent bg-[#fde047] text-[#713f12]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
