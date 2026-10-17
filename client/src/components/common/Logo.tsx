import React from 'react';
import { Sparkles, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ className, iconOnly = false, size = 'md' }) => {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={cn('inline-flex items-center gap-3 font-bold tracking-tight select-none', className)}>
      <div className={cn('relative flex items-center justify-center shrink-0 drop-shadow-sm', iconSizes[size])}>
        {/* Ribbon checkmark badge matching the user image */}
        <svg
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Base ribbon shape with smooth rounded corners */}
          <path
            d="M8 12C8 7.58172 11.5817 4 16 4H28C32.4183 4 36 7.58172 36 12V28C36 32.4183 32.4183 36 28 36H16C11.5817 36 8 32.4183 8 28V12Z"
            fill="#2662F0"
          />
          {/* Bottom right soft ribbon fold accent */}
          <path
            d="M26 36L36 26V32C36 34.2091 34.2091 36 32 36H26Z"
            fill="#1E4FD9"
          />
          {/* Crisp white checkmark */}
          <path
            d="M16 20.5L21 25.5L28.5 16.5"
            stroke="white"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!iconOnly && (
        <div className={cn('flex items-baseline font-display font-black text-[#1B254B]', textSizes[size])}>
          <span>Interview</span>
          <span className="text-[#2662F0]">IQ</span>
        </div>
      )}
    </div>
  );
};

export default Logo;
