import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all duration-200 outline-none select-none disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#2662F0] text-white shadow-[0_6px_20px_rgba(38,98,240,0.28)] hover:bg-[#1E4FD9] hover:shadow-[0_8px_25px_rgba(38,98,240,0.38)] focus-visible:ring-2 focus-visible:ring-[#2662F0]/30',
        secondary:
          'bg-[#EDF3FF] text-[#2662F0] hover:bg-[#E0ECFE] border border-[#D5E3FC] shadow-xs focus-visible:ring-2 focus-visible:ring-[#2662F0]/20',
        outline:
          'border border-[#D2DCF0] bg-white text-[#1B254B] hover:bg-[#EDF3FF] hover:text-[#2662F0] hover:border-[#2662F0]/40 shadow-xs focus-visible:ring-2 focus-visible:ring-[#2662F0]/20',
        ghost:
          'text-[#4A5568] hover:bg-[#EDF3FF] hover:text-[#2662F0]',
        danger:
          'bg-[#E04F4F] text-white hover:bg-[#C93B3B] shadow-[0_6px_18px_rgba(224,79,79,0.25)] focus-visible:ring-2 focus-visible:ring-red-400',
        success:
          'bg-[#38C172] text-white hover:bg-[#2EA860] shadow-[0_6px_18px_rgba(56,193,114,0.25)] focus-visible:ring-2 focus-visible:ring-emerald-400',
      },
      size: {
        default: 'h-11 px-5 py-2.5',
        sm: 'h-9 px-3.5 text-xs rounded-lg font-semibold',
        lg: 'h-13 px-7 text-base rounded-2xl font-bold',
        icon: 'h-11 w-11 p-0 rounded-xl',
        'icon-sm': 'h-9 w-9 p-0 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
