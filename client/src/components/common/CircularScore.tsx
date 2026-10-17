import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

interface CircularScoreProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  className?: string;
  animate?: boolean;
}

export const CircularScore: React.FC<CircularScoreProps> = ({
  score,
  size = 120,
  strokeWidth = 10,
  label,
  className,
  animate = true,
}) => {
  const [displayScore, setDisplayScore] = useState(animate ? 0 : score);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeScore = Math.max(0, Math.min(100, score || 0));
  const strokeDashoffset = circumference - (safeScore / 100) * circumference;

  // Animated counter
  useEffect(() => {
    if (!animate) {
      setDisplayScore(safeScore);
      return;
    }
    let start = 0;
    const duration = 1200; // ms
    const stepTime = 16;
    const steps = duration / stepTime;
    const increment = safeScore / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= safeScore) {
        setDisplayScore(safeScore);
        clearInterval(timer);
      } else {
        setDisplayScore(Math.round(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [safeScore, animate]);

  // Color selection based on score
  const getColor = (val: number) => {
    if (val >= 85) return '#38C172'; // Mint green
    if (val >= 70) return '#2662F0'; // Cobalt blue
    if (val >= 50) return '#E5B326'; // Golden amber
    return '#E04F4F'; // Coral red
  };

  const currentColor = getColor(safeScore);

  return (
    <div className={cn('relative inline-flex flex-col items-center justify-center', className)}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E7EAF1"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Animated fill */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={currentColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          strokeLinecap="round"
          fill="transparent"
        />
      </svg>
      {/* Central counter */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="font-display font-extrabold text-[#172033] tracking-tight"
          style={{ fontSize: size * 0.28 }}
        >
          {displayScore}
        </span>
        <span
          className="text-[#758097] font-medium"
          style={{ fontSize: Math.max(10, size * 0.1) }}
        >
          / 100
        </span>
      </div>
      {label && (
        <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-[#4B5565]">
          {label}
        </span>
      )}
    </div>
  );
};

export default CircularScore;
