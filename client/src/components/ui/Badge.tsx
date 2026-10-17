import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default:
          'border border-[#D1E2FF] bg-[#EDF3FF] text-[#2662F0] font-bold',
        secondary:
          'border border-[#E2E8F0] bg-[#F4F7FE] text-[#4A5568] font-bold',
        success:
          'border border-[#D2F5DE] bg-[#EAFBF1] text-[#1B7A42] font-bold',
        warning:
          'border border-[#F8EEBE] bg-[#FEF9E3] text-[#8F6D14] font-bold',
        danger:
          'border border-[#FCDADB] bg-[#FEECEE] text-[#9B2C2C] font-bold',
        outline:
          'border border-[#E2E8F0] text-[#1B254B] font-bold',
      },
    },
    defaultVariants: {
      variant: 'default',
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
