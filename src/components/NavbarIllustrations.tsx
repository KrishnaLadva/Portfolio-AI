import { motion } from 'motion/react';

export interface StickerIconProps {
  hovered?: boolean;
  active?: boolean;
  className?: string;
}

export function BrandSparkleDoodles({
  hovered = false,
  reducedMotion = false,
}: {
  hovered?: boolean;
  reducedMotion?: boolean;
}) {
  return (
    <span className="pointer-events-none relative inline-flex items-center" aria-hidden="true">
      {/* Top-right 4-point editorial sparkle */}
      <motion.svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        className="-mt-3 ml-0.5 text-[#7e2853]"
        animate={
          reducedMotion
            ? undefined
            : hovered
              ? { rotate: [0, 18, -8, 0], scale: [1, 1.25, 1.05] }
              : { rotate: [0, 8, 0, -6, 0], scale: [1, 1.08, 1] }
        }
        transition={
          hovered
            ? { duration: 0.45, ease: 'easeOut' }
            : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <path
          d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z"
          fill="#fff19e"
          stroke="#29212b"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </motion.svg>
      {/* Tiny trailing pink star dot */}
      <motion.svg
        width="10"
        height="10"
        viewBox="0 0 16 16"
        fill="none"
        className="mt-1.5 -ml-0.5"
        animate={
          reducedMotion
            ? undefined
            : hovered
              ? { scale: [1, 1.35, 1], y: -2 }
              : { opacity: [0.7, 1, 0.7], scale: [0.92, 1.08, 0.92] }
        }
        transition={
          hovered
            ? { duration: 0.35 }
            : { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }
        }
      >
        <path
          d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z"
          fill="#f6b7cb"
          stroke="#7e2853"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </motion.svg>
    </span>
  );
}

export function BrandScribbleUnderline({
  hovered = false,
  reducedMotion = false,
}: {
  hovered?: boolean;
  reducedMotion?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 180 14"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full overflow-visible"
      preserveAspectRatio="none"
    >
      {/* Soft pastel pink highlighter swipe underneath */}
      <motion.path
        d="M3 8.5C44 5.5 112 5.2 175 7.5"
        stroke="#f6b7cb"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.72"
        initial={reducedMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      />
      {/* Crisp burgundy handwritten ink stroke */}
      <motion.path
        d="M2 10.2C36 6.8 92 6.2 138 8.2C155 8.9 169 7.1 177 5.2"
        stroke="#7e2853"
        strokeWidth="2.1"
        strokeLinecap="round"
        initial={reducedMotion ? false : { pathLength: 0 }}
        animate={{
          pathLength: 1,
          y: hovered && !reducedMotion ? -0.8 : 0,
        }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/** 1. Home – House illustration (butter yellow) */
export function HomeStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { y: -1.5, rotate: -4, scale: 1.08 } : { y: 0, rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
    >
      {/* Chimney puff */}
      <motion.circle
        cx="23.5"
        cy="5"
        r="1.6"
        fill="#fff19e"
        stroke="#29212b"
        strokeWidth="1.2"
        animate={hovered ? { y: -2.2, opacity: 1, scale: 1.15 } : { y: 0, opacity: 0.85, scale: 1 }}
      />
      <rect x="21" y="7.5" width="3.5" height="5.5" rx="0.8" fill="#f6b7cb" stroke="#29212b" strokeWidth="1.6" />
      {/* House body */}
      <path
        d="M6.5 14.5L16 6.5L25.5 14.5V25.5C25.5 26.3 24.8 27 24 27H8C7.2 27 6.5 26.3 6.5 25.5V14.5Z"
        fill="#fff19e"
        stroke="#29212b"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Roof */}
      <path
        d="M4 15.5L16 5.5L28 15.5"
        stroke="#7e2853"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Door */}
      <rect x="13" y="18" width="6" height="9" rx="2.5" fill="#fffaf0" stroke="#29212b" strokeWidth="1.6" />
      <circle cx="17.2" cy="22.8" r="0.8" fill="#7e2853" />
    </motion.svg>
  );
}

/** 2. About – Polaroid sticker (blush pink) */
export function AboutStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { rotate: -7, scale: 1.08, y: -1 } : { rotate: -2, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
    >
      {/* Polaroid outer frame */}
      <rect
        x="5"
        y="4"
        width="22"
        height="24"
        rx="2.5"
        fill="#ffffff"
        stroke="#29212b"
        strokeWidth="1.8"
      />
      {/* Photo window */}
      <rect
        x="7.5"
        y="6.5"
        width="17"
        height="14.5"
        rx="1.2"
        fill="#ffd6e3"
        stroke="#29212b"
        strokeWidth="1.4"
      />
      {/* Cute portrait silhouette */}
      <circle cx="16" cy="12" r="2.7" fill="#7e2853" />
      <path
        d="M11.2 20.5C11.7 17.7 13.7 16.4 16 16.4C18.3 16.4 20.3 17.7 20.8 20.5"
        fill="#f6b7cb"
        stroke="#29212b"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Caption squiggle */}
      <path d="M10.5 24.5H21.5" stroke="#7e2853" strokeWidth="1.6" strokeLinecap="round" />
    </motion.svg>
  );
}

/** 3. Projects – Laptop & code illustration (pastel blue) */
export function ProjectsStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { y: -1.5, scale: 1.07 } : { y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
    >
      {/* Screen */}
      <rect
        x="5.5"
        y="6"
        width="21"
        height="15"
        rx="2.2"
        fill="#d8ecff"
        stroke="#29212b"
        strokeWidth="1.8"
      />
      {/* Code brackets */}
      <motion.g
        animate={hovered ? { scale: 1.12 } : { scale: 1 }}
        style={{ transformOrigin: '16px 13.5px' }}
        transition={{ type: 'spring', stiffness: 450, damping: 18 }}
      >
        <path
          d="M12.2 11L9.5 13.5L12.2 16"
          stroke="#29212b"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.8 11L22.5 13.5L19.8 16"
          stroke="#29212b"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M17.2 10.2L14.8 16.8" stroke="#7e2853" strokeWidth="1.8" strokeLinecap="round" />
      </motion.g>
      {/* Laptop base */}
      <path
        d="M3 21.5H29L27.2 26H4.8L3 21.5Z"
        fill="#fffaf0"
        stroke="#29212b"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M13.5 23.7H18.5" stroke="#7e2853" strokeWidth="1.5" strokeLinecap="round" />
    </motion.svg>
  );
}

/** 4. Skills – Developer tools sticker (mint green) */
export function SkillsStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { rotate: 10, scale: 1.08 } : { rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
    >
      {/* Sticker backing circle */}
      <circle cx="16" cy="16" r="11.5" fill="#d4f5e2" stroke="#29212b" strokeWidth="1.8" />
      {/* Wrench */}
      <motion.path
        d="M19.8 9.2C18 9.1 16.3 10.3 16 12.2C15.9 12.9 16.1 13.6 16.4 14.1L10.3 20.2C9.7 20.8 9.7 21.7 10.3 22.3C10.9 22.9 11.8 22.9 12.4 22.3L18.5 16.2C19.1 16.5 19.8 16.6 20.5 16.5C22.4 16.1 23.6 14.4 23.4 12.5L21 14.2L19 12.2L20.8 9.6C20.5 9.3 20.1 9.2 19.8 9.2Z"
        fill="#fffaf0"
        stroke="#29212b"
        strokeWidth="1.6"
        strokeLinejoin="round"
        animate={hovered ? { rotate: -14 } : { rotate: 0 }}
        style={{ transformOrigin: '16px 16px' }}
      />
      {/* Tiny sparkle accent */}
      <circle cx="11" cy="11" r="1.4" fill="#7e2853" />
    </motion.svg>
  );
}

/** 5. Experience – Briefcase illustration (peach) */
export function ExperienceStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { rotate: [-4, 5, 0], y: -1.5 } : { rotate: 0, y: 0 }}
      transition={{ duration: 0.38, ease: 'easeOut' }}
    >
      {/* Handle */}
      <path
        d="M12 9.5V7.2C12 6.3 12.7 5.5 13.6 5.5H18.4C19.3 5.5 20 6.3 20 7.2V9.5"
        stroke="#29212b"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Bag body */}
      <rect
        x="4.5"
        y="9.5"
        width="23"
        height="17"
        rx="3"
        fill="#ffdfcc"
        stroke="#29212b"
        strokeWidth="1.8"
      />
      {/* Flap */}
      <path
        d="M4.5 14.5C9 17 23 17 27.5 14.5"
        stroke="#29212b"
        strokeWidth="1.6"
      />
      {/* Clasp */}
      <rect x="13.8" y="13.5" width="4.4" height="4" rx="1" fill="#fff19e" stroke="#29212b" strokeWidth="1.5" />
    </motion.svg>
  );
}

/** 6. Learning Journey – Notebook & pencil (lavender) */
export function LearningStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { y: -1.5, scale: 1.07 } : { y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
    >
      {/* Notebook */}
      <rect x="5" y="5" width="16.5" height="22" rx="2.5" fill="#e5ddff" stroke="#29212b" strokeWidth="1.8" />
      <path d="M9 5V27" stroke="#29212b" strokeWidth="1.4" strokeDasharray="2 2" />
      <path d="M12 11.5H18" stroke="#7e2853" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 15.5H17" stroke="#29212b" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12 19.5H16" stroke="#29212b" strokeWidth="1.5" strokeLinecap="round" />
      {/* Tilted pencil */}
      <motion.g
        animate={hovered ? { rotate: [0, -10, 6, 0], x: 1, y: -1 } : { rotate: 0, x: 0, y: 0 }}
        style={{ transformOrigin: '24px 16px' }}
        transition={{ duration: 0.4 }}
      >
        <path
          d="M25.2 7.2L28 10L20.5 23.2L17.2 24.4L18 21L25.2 7.2Z"
          fill="#fff19e"
          stroke="#29212b"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M23.5 9.8L26.2 12.2" stroke="#f6b7cb" strokeWidth="2" />
      </motion.g>
    </motion.svg>
  );
}

/** 7. Blog – Handwritten paper (pastel pink) */
export function BlogStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { rotate: 4, y: -1.5, scale: 1.07 } : { rotate: 0, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
    >
      {/* Note sheet */}
      <path
        d="M6.5 4.5H20.5L25.5 9.5V26.5C25.5 27.1 25 27.5 24.5 27.5H6.5C5.9 27.5 5.5 27.1 5.5 26.5V5.5C5.5 4.9 5.9 4.5 6.5 4.5Z"
        fill="#f6b7cb"
        stroke="#29212b"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Folded corner */}
      <path d="M20.5 4.5V9.5H25.5" fill="#fffaf0" stroke="#29212b" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Handwritten waves */}
      <motion.path
        d="M9.5 13C11 11.8 12.5 14 14 12.8C15.5 11.6 17 13.8 19.5 12.8"
        stroke="#29212b"
        strokeWidth="1.6"
        strokeLinecap="round"
        animate={hovered ? { pathLength: [0.5, 1] } : { pathLength: 1 }}
        transition={{ duration: 0.35 }}
      />
      <path d="M9.5 17.5H21.5" stroke="#7e2853" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9.5 21.8H17.5" stroke="#29212b" strokeWidth="1.6" strokeLinecap="round" />
    </motion.svg>
  );
}

/** 8. Resume – Paperclip document (cream yellow) */
export function ResumeStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { y: -1.5, scale: 1.07 } : { y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
    >
      {/* Document */}
      <rect x="6" y="6" width="19" height="22" rx="2.5" fill="#fef5c8" stroke="#29212b" strokeWidth="1.8" />
      {/* Avatar circle & CV lines */}
      <circle cx="11.5" cy="12" r="2.2" fill="#f6b7cb" stroke="#29212b" strokeWidth="1.3" />
      <path d="M15.5 11.5H21.5" stroke="#29212b" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9.5 17.5H21.5" stroke="#29212b" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.5 21.5H19" stroke="#7e2853" strokeWidth="1.5" strokeLinecap="round" />
      {/* Paperclip */}
      <motion.path
        d="M21 3.5V10.5C21 11.9 22.1 13 23.5 13C24.9 13 26 11.9 26 10.5V5.5C26 4.7 25.3 4 24.5 4C23.7 4 23 4.7 23 5.5V10"
        stroke="#7e2853"
        strokeWidth="1.8"
        strokeLinecap="round"
        animate={hovered ? { y: -1.5, rotate: 6 } : { y: 0, rotate: 0 }}
        style={{ transformOrigin: '23.5px 8px' }}
      />
    </motion.svg>
  );
}

/** 9. PortfolioAI Dashboard – AI sparkle illustration (lilac) */
export function PortfolioAIStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { scale: 1.1 } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
    >
      <circle cx="16" cy="16" r="11.5" fill="#ded5ff" stroke="#29212b" strokeWidth="1.8" />
      {/* Center AI sparkle */}
      <motion.path
        d="M16 7.5L18.1 13.9L24.5 16L18.1 18.1L16 24.5L13.9 18.1L7.5 16L13.9 13.9L16 7.5Z"
        fill="#fff19e"
        stroke="#29212b"
        strokeWidth="1.6"
        strokeLinejoin="round"
        animate={hovered ? { rotate: 45, scale: 1.08 } : { rotate: 0, scale: 1 }}
        style={{ transformOrigin: '16px 16px' }}
        transition={{ type: 'spring', stiffness: 320, damping: 16 }}
      />
      {/* Orbiting micro-sparkle */}
      <motion.circle
        cx="22.5"
        cy="9.5"
        r="1.6"
        fill="#7e2853"
        animate={hovered ? { scale: 1.35 } : { scale: 1 }}
      />
    </motion.svg>
  );
}

/** 10. Let's Connect – Envelope sticker (pastel green) */
export function ConnectStickerIcon({ hovered, className = 'h-5 w-5' }: StickerIconProps) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      animate={hovered ? { y: -1.5, rotate: -4, scale: 1.08 } : { y: 0, rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
    >
      {/* Envelope body */}
      <rect
        x="4"
        y="7.5"
        width="24"
        height="17"
        rx="2.8"
        fill="#d7f3dc"
        stroke="#29212b"
        strokeWidth="1.8"
      />
      {/* Inner crease */}
      <path
        d="M5 9L16 17.2L27 9"
        stroke="#29212b"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Heart seal */}
      <motion.path
        d="M16 20.6C16 20.6 13.3 18.7 13.3 16.9C13.3 15.9 14.1 15.2 15 15.2C15.5 15.2 15.8 15.5 16 15.8C16.2 15.5 16.5 15.2 17 15.2C17.9 15.2 18.7 15.9 18.7 16.9C18.7 18.7 16 20.6 16 20.6Z"
        fill="#f6b7cb"
        stroke="#7e2853"
        strokeWidth="1.2"
        strokeLinejoin="round"
        animate={hovered ? { scale: 1.25, y: -1 } : { scale: 1, y: 0 }}
        style={{ transformOrigin: '16px 18px' }}
      />
    </motion.svg>
  );
}

/** Tiny decorative SVG paperclip for pinboard scrapbook cards */
export function ScrapbookPaperclipDoodle({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 38"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7 10V26C7 29.8 10.1 33 13.9 33C17.7 33 20.8 29.8 20.8 26V8.5C20.8 5.5 18.4 3 15.4 3C12.4 3 10 5.5 10 8.5V24.5C10 26.2 11.4 27.6 13.1 27.6C14.8 27.6 16.2 26.2 16.2 24.5V10.5"
        stroke="#7e2853"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
