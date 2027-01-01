import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const BYTE_MESSAGES = [
  'Another bug? Meow.',
  'Currently supervising Krishna.',
  'Powered by coffee and curiosity.',
  "Don't forget to save your code!",
  'One more commit?',
  'Professional keyboard warmer.',
];

interface DeskPetProps {
  active?: boolean;
  isNight?: boolean;
  reduceMotion?: boolean;
  onUnlockSecret: () => void;
  cursorOffset?: { x: number; y: number };
}

export default function DeskPet({
  active = true,
  isNight = false,
  reduceMotion = false,
  onUnlockSecret,
  cursorOffset = { x: 0, y: 0 },
}: DeskPetProps) {
  const [awake, setAwake] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [bubbleText, setBubbleText] = useState<string | null>(null);

  // Occasional gentle ambient speech bubble when visible
  useEffect(() => {
    if (!active || reduceMotion) return;
    const id = window.setInterval(() => {
      setBubbleText((prev) => {
        if (prev) return null;
        return BYTE_MESSAGES[Math.floor(Math.random() * BYTE_MESSAGES.length)];
      });
    }, 9500);
    return () => window.clearInterval(id);
  }, [active, reduceMotion]);

  function handlePetClick() {
    const nextClicks = clicks + 1;
    setClicks(nextClicks);
    setAwake(true);

    const msg = BYTE_MESSAGES[nextClicks % BYTE_MESSAGES.length];
    setBubbleText(nextClicks >= 5 ? 'Secret unlocked! Meow!' : msg);

    if (nextClicks === 5) {
      onUnlockSecret();
    }

    window.setTimeout(() => {
      setBubbleText(null);
    }, 3400);

    window.setTimeout(() => {
      setAwake(false);
    }, 5200);
  }

  return (
    <div className="relative inline-flex flex-col items-center">
      {/* Cute speech bubble */}
      <AnimatePresence>
        {bubbleText && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-[#29212B] bg-[#FFF9EE] px-2.5 py-1.5 font-handwritten text-sm font-bold text-[#29212B] shadow-[2px_3px_0_#29212B]"
          >
            {bubbleText}
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-[#29212B] bg-[#FFF9EE]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={handlePetClick}
        aria-label={`Pet Byte the cat (${clicks}/5 clicks)`}
        title="Byte the desk cat"
        whileHover={reduceMotion ? undefined : { y: -3, scale: 1.05 }}
        whileTap={reduceMotion ? undefined : { scale: 0.92 }}
        className={`relative grid min-h-[44px] min-w-[44px] place-items-center rounded-xl p-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#842650] ${
          isNight ? 'focus-visible:ring-offset-[#231B2A]' : 'focus-visible:ring-offset-[#FFF9EE]'
        }`}
      >
        {/* Original crisp pixel-art SVG cat "Byte" */}
        <svg viewBox="0 0 64 44" className="h-[46px] w-[68px] overflow-visible" aria-hidden="true" shapeRendering="crispEdges">
          {/* Contact shadow */}
          <rect x="8" y="38" width="44" height="4" fill={isNight ? 'rgba(0,0,0,0.45)' : 'rgba(41,33,43,0.16)'} />

          {/* Wagging pixel tail */}
          <motion.g
            animate={active && !reduceMotion ? { rotate: awake ? [-14, 16, -14] : [-5, 7, -5] } : undefined}
            style={{ transformOrigin: '48px 30px' }}
            transition={{ duration: awake ? 0.65 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect x="48" y="26" width="6" height="4" fill="#29212B" />
            <rect x="52" y="22" width="4" height="6" fill="#29212B" />
            <rect x="54" y="16" width="4" height="8" fill="#F6B7CB" />
          </motion.g>

          {/* Sleeping / awake body */}
          <rect x="12" y="24" width="38" height="14" fill="#29212B" />
          <rect x="14" y="22" width="34" height="14" fill="#FFF9EE" />
          <rect x="18" y="26" width="26" height="8" fill="#F6B7CB" opacity="0.4" />
          {/* Little tabby pixels */}
          <rect x="34" y="22" width="4" height="5" fill="#DCCBFF" />
          <rect x="42" y="22" width="4" height="5" fill="#DCCBFF" />

          {/* Head */}
          <rect x="10" y="12" width="22" height="16" fill="#29212B" />
          <rect x="12" y="14" width="18" height="12" fill="#FFF9EE" />
          {/* Ears */}
          <rect x="10" y="8" width="6" height="6" fill="#29212B" />
          <rect x="12" y="10" width="2" height="3" fill="#F6B7CB" />
          <rect x="26" y="8" width="6" height="6" fill="#29212B" />
          <rect x="28" y="10" width="2" height="3" fill="#F6B7CB" />

          {/* Eyes reacting to awake + cursor */}
          {awake ? (
            <motion.g
              animate={{ x: cursorOffset.x * 0.4, y: cursorOffset.y * 0.2 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              <rect x="15" y="17" width="3" height="4" fill="#842650" />
              <rect x="24" y="17" width="3" height="4" fill="#842650" />
            </motion.g>
          ) : (
            <motion.g
              animate={active && !reduceMotion ? { opacity: [1, 1, 0.2, 1] } : undefined}
              transition={{ duration: 4.2, repeat: Infinity }}
            >
              <rect x="15" y="19" width="4" height="2" fill="#29212B" />
              <rect x="23" y="19" width="4" height="2" fill="#29212B" />
            </motion.g>
          )}

          {/* Tiny pink nose */}
          <rect x="20" y="21" width="2" height="2" fill="#F6B7CB" />

          {/* Floating Zzz when sleeping */}
          {!awake && active && !reduceMotion && (
            <motion.text
              x="34"
              y="10"
              fill={isNight ? '#FFF19E' : '#842650'}
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
              animate={{ y: [0, -5], opacity: [0.3, 1, 0] }}
              transition={{ duration: 2.2, repeat: Infinity }}
            >
              z
            </motion.text>
          )}
        </svg>

        <span className="mt-0.5 rounded border border-[#29212B] bg-[#FFF19E] px-1.5 py-px font-mono text-[9px] font-bold text-[#29212B] shadow-[1px_1.5px_0_#29212B]">
          Byte{clicks > 0 && clicks < 5 ? ` · ${clicks}` : ''}
        </span>
      </motion.button>
    </div>
  );
}
