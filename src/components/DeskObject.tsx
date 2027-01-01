import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import DeskTooltip from './DeskTooltip';

interface DeskObjectProps {
  label: string;
  tooltip: string;
  onActivate: () => void;
  isNight?: boolean;
  tooltipPlacement?: 'top' | 'bottom';
  className?: string;
  ariaExpanded?: boolean;
  children: (state: { hovered: boolean; focused: boolean }) => ReactNode;
  tagLabel?: string;
  tagColorClass?: string;
  delay?: number;
  reduceMotion?: boolean;
}

export default function DeskObject({
  label,
  tooltip,
  onActivate,
  isNight = false,
  tooltipPlacement = 'top',
  className = '',
  ariaExpanded,
  children,
  tagLabel,
  tagColorClass = 'bg-[#FFF9EE] text-[#29212B]',
  delay = 0,
  reduceMotion = false,
}: DeskObjectProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [sparkleKey, setSparkleKey] = useState(0);

  const isActive = hovered || focused;

  function handleClick() {
    setSparkleKey((prev) => prev + 1);
    onActivate();
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`relative select-none ${className}`}
    >
      <motion.button
        type="button"
        aria-label={label}
        aria-expanded={ariaExpanded}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        whileHover={reduceMotion ? undefined : { y: -5, scale: 1.03 }}
        whileTap={reduceMotion ? undefined : { scale: 0.95, y: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={`group relative flex min-h-[44px] min-w-[44px] w-full flex-col items-center justify-center rounded-2xl p-1 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-[#842650] focus-visible:ring-offset-2 ${
          isNight ? 'focus-visible:ring-offset-[#231B2A]' : 'focus-visible:ring-offset-[#FFF9EE]'
        }`}
      >
        <DeskTooltip
          text={tooltip}
          visible={isActive}
          isNight={isNight}
          placement={tooltipPlacement}
        />

        {/* Subtle sparkle pop on click */}
        {!reduceMotion && sparkleKey > 0 && (
          <motion.span
            key={sparkleKey}
            aria-hidden="true"
            initial={{ opacity: 1, scale: 0.5 }}
            animate={{ opacity: 0, scale: 1.75 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="pointer-events-none absolute -top-2 -right-1 z-20 text-lg text-[#842650]"
          >
            ✦
          </motion.span>
        )}

        <div className="relative flex w-full items-center justify-center">
          {children({ hovered, focused })}
        </div>

        {tagLabel && (
          <span
            className={`mt-1.5 inline-flex items-center rounded-md border border-[#29212B] px-2 py-0.5 font-mono text-[10px] font-bold tracking-tight shadow-[1.5px_2px_0_#29212B] transition-colors ${tagColorClass}`}
          >
            {tagLabel}
          </span>
        )}
      </motion.button>
    </motion.div>
  );
}
