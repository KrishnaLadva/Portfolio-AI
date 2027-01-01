import { AnimatePresence, motion } from 'motion/react';

interface DeskTooltipProps {
  text: string;
  visible: boolean;
  isNight?: boolean;
  placement?: 'top' | 'bottom';
}

export default function DeskTooltip({
  text,
  visible,
  isNight = false,
  placement = 'top',
}: DeskTooltipProps) {
  const positionClass =
    placement === 'top' ? 'bottom-full mb-2.5 left-1/2 -translate-x-1/2' : 'top-full mt-2.5 left-1/2 -translate-x-1/2';
  const arrowClass =
    placement === 'top'
      ? '-bottom-1.5 left-1/2 -translate-x-1/2 border-b border-r'
      : '-top-1.5 left-1/2 -translate-x-1/2 border-t border-l';

  return (
    <AnimatePresence>
      {visible && (
        <motion.span
          role="tooltip"
          initial={{ opacity: 0, y: placement === 'top' ? 6 : -6, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: placement === 'top' ? 4 : -4, scale: 0.96 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className={`pointer-events-none absolute z-30 hidden sm:inline-flex items-center whitespace-nowrap rounded-lg border px-2.5 py-1 font-handwritten text-base font-bold leading-none shadow-[2px_3px_0_#29212B] ${positionClass} ${
            isNight
              ? 'border-[#FFF19E]/70 bg-[#29212B] text-[#FFF9EE]'
              : 'border-[#29212B] bg-[#FFF9EE] text-[#29212B]'
          }`}
        >
          <span>{text}</span>
          <span
            aria-hidden="true"
            className={`absolute h-2.5 w-2.5 rotate-45 ${arrowClass} ${
              isNight
                ? 'border-[#FFF19E]/70 bg-[#29212B]'
                : 'border-[#29212B] bg-[#FFF9EE]'
            }`}
          />
        </motion.span>
      )}
    </AnimatePresence>
  );
}
