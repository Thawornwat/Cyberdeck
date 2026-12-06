import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default:
          "border border-orange-500/30 bg-orange-500/10 text-orange-400",
        purple:
          "border border-zinc-700 bg-zinc-800/80 text-zinc-200",
        orange:
          "border border-orange-500/40 bg-orange-500/15 text-orange-300",
        destructive:
          "border border-red-500/30 bg-red-500/10 text-red-400",
        outline: "border border-zinc-700 text-zinc-300",
        success:
          "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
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
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
