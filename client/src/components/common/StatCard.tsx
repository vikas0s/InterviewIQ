import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  colorScheme?: 'blue' | 'emerald' | 'amber' | 'purple';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  colorScheme = 'blue',
  className,
}) => {
  const schemeStyles = {
    blue: {
      iconBg: 'bg-[#EEF2FE]',
      iconColor: 'text-[#315EFB]',
      borderHover: 'hover:border-[#315EFB]/30',
    },
    emerald: {
      iconBg: 'bg-[#EAF7F2]',
      iconColor: 'text-[#15966A]',
      borderHover: 'hover:border-[#15966A]/30',
    },
    amber: {
      iconBg: 'bg-[#FEF6EB]',
      iconColor: 'text-[#E8A23B]',
      borderHover: 'hover:border-[#E8A23B]/30',
    },
    purple: {
      iconBg: 'bg-purple-50',
      iconColor: 'text-purple-600',
      borderHover: 'hover:border-purple-200',
    },
  };

  const currentScheme = schemeStyles[colorScheme];

  return (
    <Card className={cn('transition-all duration-200 hover:shadow-md card-hover-glow', currentScheme.borderHover, className)}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#758097]">
            {title}
          </span>
          <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', currentScheme.iconBg)}>
            <Icon className={cn('h-5 w-5', currentScheme.iconColor)} />
          </div>
        </div>
        <div className="mt-3">
          <div className="font-display text-2xl font-bold tracking-tight text-[#172033]">
            {value}
          </div>
          {(subtitle || trend) && (
            <div className="mt-1 flex items-center gap-2 text-xs">
              {trend && (
                <span
                  className={cn(
                    'font-semibold',
                    trend.isPositive ? 'text-[#15966A]' : 'text-[#E53E3E]'
                  )}
                >
                  {trend.value}
                </span>
              )}
              {subtitle && <span className="text-[#758097]">{subtitle}</span>}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatCard;
