import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  helperText?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, label, helperText, id, ...props }, ref) => {
    const inputId = id || React.useId();

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold uppercase tracking-wider text-[#4B5565]"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <input
            id={inputId}
            type={type}
            className={cn(
              'flex h-12 w-full rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#1B254B] placeholder:text-[#A0AEC0] transition-colors focus:border-[#2662F0] focus:outline-none focus:ring-3 focus:ring-[#2662F0]/15 disabled:cursor-not-allowed disabled:bg-[#F4F7FE] disabled:opacity-60 shadow-2xs',
              error && 'border-[#E04F4F] focus:border-[#E04F4F] focus:ring-[#E04F4F]/15',
              className
            )}
            ref={ref}
            {...props}
          />
        </div>
        {error ? (
          <p className="text-xs font-medium text-[#E53E3E] animate-in fade-in-50">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-[#758097]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
