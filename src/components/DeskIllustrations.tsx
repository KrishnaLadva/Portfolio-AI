import { motion } from 'motion/react';
import {
  GitHubBrandIcon,
  InstagramBrandIcon,
  LinkedInBrandIcon,
} from './SocialBrandIcons';

interface BaseIlloProps {
  hovered?: boolean;
  isNight?: boolean;
  active?: boolean;
}

/* A. Open Isometric Laptop with Stickers, Glowing Screen & Animated Code */
export function LaptopIllustration({ hovered = false, isNight = false, active = true }: BaseIlloProps) {
  return (
    <div className="relative w-full max-w-[235px]">
      <svg viewBox="0 0 260 185" className="h-auto w-full overflow-visible" aria-hidden="true">
        {/* Soft desk contact shadow */}
        <ellipse cx="132" cy="162" rx="108" ry="16" fill={isNight ? 'rgba(0,0,0,0.45)' : 'rgba(41,33,43,0.16)'} />

        {/* Screen glow halo */}
        <motion.ellipse
          cx="130"
          cy="78"
          rx="96"
          ry="64"
          fill={isNight ? '#BFDFFF' : '#DCCBFF'}
          initial={false}
          animate={{ opacity: hovered ? (isNight ? 0.36 : 0.42) : isNight ? 0.22 : 0 }}
          transition={{ duration: 0.25 }}
        />

        {/* Laptop lid outer frame (semi-3D beveled) */}
        <rect x="34" y="14" width="192" height="114" rx="13" fill="#29212B" />
        <rect x="38" y="18" width="184" height="106" rx="10" fill={isNight ? '#1E1A2B' : '#322938'} stroke="#29212B" strokeWidth="2" />

        {/* Screen bezel camera dot */}
        <circle cx="130" cy="24" r="2.2" fill="#F6B7CB" />

        {/* Code Editor Screen */}
        <rect
          x="45"
          y="30"
          width="170"
          height="88"
          rx="6"
          fill={isNight ? '#161321' : '#241D2A'}
          stroke={hovered ? '#FFF19E' : '#4C3F56'}
          strokeWidth="1.5"
        />

        {/* Traffic dots */}
        <circle cx="55" cy="39" r="2.8" fill="#F6B7CB" />
        <circle cx="64" cy="39" r="2.8" fill="#FFF19E" />
        <circle cx="73" cy="39" r="2.8" fill="#CDEBD7" />
        <rect x="85" y="36" width="54" height="6" rx="3" fill="#3D3247" />

        {/* Animated code lines */}
        <motion.rect x="54" y="51" width="44" height="5" rx="2.5" fill="#F6B7CB" animate={active ? { opacity: [0.75, 1, 0.75] } : undefined} transition={{ duration: 2.2, repeat: Infinity }} />
        <rect x="103" y="51" width="66" height="5" rx="2.5" fill="#FFF19E" opacity="0.9" />

        <rect x="64" y="62" width="32" height="5" rx="2.5" fill="#BFDFFF" />
        <rect x="101" y="62" width="76" height="5" rx="2.5" fill="#CDEBD7" />

        <rect x="64" y="73" width="52" height="5" rx="2.5" fill="#DCCBFF" />
        <rect x="121" y="73" width="38" height="5" rx="2.5" fill="#F6B7CB" />

        <rect x="64" y="84" width="68" height="5" rx="2.5" fill="#FFF19E" />
        <rect x="137" y="84" width="26" height="5" rx="2.5" fill="#BFDFFF" />

        <rect x="54" y="96" width="48" height="5" rx="2.5" fill="#CDEBD7" />
        {/* Blinking cursor */}
        <motion.rect
          x="107"
          y="94"
          width="4"
          height="9"
          rx="1"
          fill="#FFF19E"
          animate={active ? { opacity: [1, 0, 1] } : { opacity: 1 }}
          transition={{ duration: 0.95, repeat: Infinity }}
        />

        {/* Mini corner developer stickers on lid bezel */}
        <g transform="translate(192 88) rotate(11)">
          <rect x="0" y="0" width="26" height="16" rx="4" fill="#FFF19E" stroke="#29212B" strokeWidth="1.5" />
          <text x="13" y="11" textAnchor="middle" fill="#29212B" fontSize="7" fontFamily="monospace" fontWeight="700">AI</text>
        </g>
        <g transform="translate(32 90) rotate(-14)">
          <circle cx="11" cy="11" r="10" fill="#F6B7CB" stroke="#29212B" strokeWidth="1.5" />
          <text x="11" y="14" textAnchor="middle" fill="#842650" fontSize="10" fontWeight="700">✦</text>
        </g>

        {/* Isometric Keyboard Base */}
        <polygon points="34,126 226,126 248,158 12,158" fill="#FFF9EE" stroke="#29212B" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="12,158 248,158 244,166 16,166" fill="#E9DEC9" stroke="#29212B" strokeWidth="2" strokeLinejoin="round" />

        {/* Subtle pastel key rows */}
        <g fill="#DCCBFF" opacity="0.72" stroke="#29212B" strokeWidth="0.9">
          <rect x="44" y="132" width="172" height="5" rx="2" />
          <rect x="38" y="140" width="184" height="5" rx="2" fill="#BFDFFF" />
          <rect x="48" y="148" width="108" height="4" rx="2" fill="#F6B7CB" />
        </g>
        {/* Trackpad */}
        <rect x="108" y="149" width="44" height="7" rx="2" fill="#FFF9EE" stroke="#29212B" strokeWidth="1" opacity="0.85" />
      </svg>
    </div>
  );
}

/* B. Cream Ceramic Coffee Mug with Animated Steam & Pink Heart */
export function CoffeeMugIllustration({ hovered = false, isNight = false, active = true }: BaseIlloProps) {
  return (
    <div className="relative w-full max-w-[104px]">
      <svg viewBox="0 0 120 128" className="h-auto w-full overflow-visible" aria-hidden="true">
        <ellipse cx="56" cy="112" rx="34" ry="8" fill={isNight ? 'rgba(0,0,0,0.42)' : 'rgba(41,33,43,0.16)'} />

        {/* Animated rising steam curls */}
        <motion.path
          d="M42 42 C36 32, 48 24, 42 12"
          fill="none"
          stroke={isNight ? '#FFF19E' : '#842650'}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.55"
          animate={active ? { y: [0, -7, -14], opacity: [0.25, 0.7, 0] } : undefined}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M57 38 C63 28, 51 20, 57 8"
          fill="none"
          stroke={isNight ? '#F6B7CB' : '#842650'}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.65"
          animate={active ? { y: [0, -8, -16], opacity: [0.25, 0.75, 0] } : undefined}
          transition={{ duration: 3.1, delay: 0.7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M71 42 C66 32, 76 25, 70 15"
          fill="none"
          stroke={isNight ? '#DCCBFF' : '#842650'}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.45"
          animate={active ? { y: [0, -6, -12], opacity: [0.2, 0.65, 0] } : undefined}
          transition={{ duration: 2.4, delay: 1.3, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Handle */}
        <path
          d="M84 62 C104 62, 104 94, 83 94"
          fill="none"
          stroke="#29212B"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M84 62 C101 62, 101 94, 83 94"
          fill="none"
          stroke="#FFF9EE"
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Mug body */}
        <path
          d="M28 52 L84 52 L80 100 C79 109 69 113 56 113 C43 113 33 109 32 100 Z"
          fill="#FFF9EE"
          stroke="#29212B"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Coffee top surface */}
        <ellipse cx="56" cy="52" rx="28" ry="8.5" fill="#FFF9EE" stroke="#29212B" strokeWidth="2.2" />
        <ellipse cx="56" cy="52" rx="23" ry="5.5" fill="#7D4F38" />
        <ellipse cx="52" cy="51" rx="7" ry="1.8" fill="#A9795E" opacity="0.7" />

        {/* Cute pink heart decal */}
        <motion.path
          d="M56 89 C56 89 44 82 44 75 C44 71 47.5 68.5 51 68.5 C53.4 68.5 55 69.8 56 71.5 C57 69.8 58.6 68.5 61 68.5 C64.5 68.5 68 71 68 75 C68 82 56 89 56 89 Z"
          fill="#F6B7CB"
          stroke="#29212B"
          strokeWidth="1.7"
          animate={hovered ? { scale: 1.12 } : { scale: 1 }}
          style={{ transformOrigin: '56px 79px' }}
          transition={{ type: 'spring', stiffness: 400, damping: 18 }}
        />
      </svg>
    </div>
  );
}

/* C. Lavender Personal Diary with Flipping Pages & Bookmark */
export function DiaryIllustration({ hovered = false, isNight = false }: BaseIlloProps) {
  return (
    <div className="relative w-full max-w-[138px]">
      <svg viewBox="0 0 156 126" className="h-auto w-full overflow-visible" aria-hidden="true">
        <ellipse cx="78" cy="110" rx="64" ry="11" fill={isNight ? 'rgba(0,0,0,0.45)' : 'rgba(41,33,43,0.16)'} />

        {/* Hardcover spine & base */}
        <rect x="20" y="22" width="114" height="82" rx="10" fill="#842650" stroke="#29212B" strokeWidth="2.3" transform="rotate(-6 78 64)" />
        {/* Lavender front cover */}
        <rect x="22" y="16" width="112" height="82" rx="10" fill="#DCCBFF" stroke="#29212B" strokeWidth="2.3" transform="rotate(-6 78 60)" />

        {/* Cream paper edge stack */}
        <rect x="30" y="24" width="96" height="68" rx="6" fill="#FFF9EE" stroke="#29212B" strokeWidth="1.8" transform="rotate(-6 78 58)" />

        {/* Flipping page flap */}
        <motion.g
          animate={{ rotate: hovered ? -10 : 0, y: hovered ? -4 : 0 }}
          style={{ transformOrigin: '40px 60px' }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        >
          <rect x="36" y="20" width="90" height="64" rx="5" fill="#FFFFFF" stroke="#29212B" strokeWidth="1.8" transform="rotate(-4 78 54)" />
          <line x1="48" y1="36" x2="108" y2="32" stroke="#DCCBFF" strokeWidth="3" strokeLinecap="round" />
          <line x1="49" y1="48" x2="104" y2="44" stroke="#F6B7CB" strokeWidth="3" strokeLinecap="round" />
          <line x1="50" y1="60" x2="96" y2="57" stroke="#29212B" strokeWidth="1.8" opacity="0.45" strokeLinecap="round" />
          <line x1="51" y1="71" x2="88" y2="68" stroke="#29212B" strokeWidth="1.8" opacity="0.35" strokeLinecap="round" />
        </motion.g>

        {/* Sticky index tabs */}
        <rect x="122" y="28" width="15" height="10" rx="2" fill="#FFF19E" stroke="#29212B" strokeWidth="1.5" transform="rotate(-6 129 33)" />
        <rect x="124" y="42" width="15" height="10" rx="2" fill="#F6B7CB" stroke="#29212B" strokeWidth="1.5" transform="rotate(-6 131 47)" />
        <rect x="126" y="56" width="15" height="10" rx="2" fill="#CDEBD7" stroke="#29212B" strokeWidth="1.5" transform="rotate(-6 133 61)" />

        {/* Bookmark ribbon */}
        <path d="M58 84 L55 113 L63 107 L70 114 L67 84 Z" fill="#F6B7CB" stroke="#29212B" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/* D. Original Cute Miniature AI Robot Following Cursor */
export function MiniRobotIllustration({
  hovered = false,
  isNight = false,
  active = true,
  eyeOffset = { x: 0, y: 0 },
}: BaseIlloProps & { eyeOffset?: { x: number; y: number } }) {
  return (
    <motion.div
      animate={active ? { y: [0, -5, 0] } : undefined}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      className="relative w-full max-w-[114px]"
    >
      <svg viewBox="0 0 128 144" className="h-auto w-full overflow-visible" aria-hidden="true">
        <ellipse cx="64" cy="130" rx="34" ry="8" fill={isNight ? 'rgba(0,0,0,0.42)' : 'rgba(41,33,43,0.16)'} />

        {/* Floating antenna */}
        <line x1="64" y1="30" x2="64" y2="14" stroke="#29212B" strokeWidth="3" strokeLinecap="round" />
        <motion.circle
          cx="64"
          cy="11"
          r="6.5"
          fill="#FFF19E"
          stroke="#29212B"
          strokeWidth="2"
          animate={active ? { scale: [1, 1.15, 1] } : undefined}
          style={{ transformOrigin: '64px 11px' }}
          transition={{ duration: 2.2, repeat: Infinity }}
        />

        {/* Ear knobs */}
        <rect x="16" y="50" width="12" height="22" rx="6" fill="#F6B7CB" stroke="#29212B" strokeWidth="2.2" />
        <rect x="100" y="50" width="12" height="22" rx="6" fill="#F6B7CB" stroke="#29212B" strokeWidth="2.2" />

        {/* Rounded head */}
        <rect x="26" y="28" width="76" height="62" rx="22" fill="#FFF9EE" stroke="#29212B" strokeWidth="2.5" />

        {/* Digital visor */}
        <rect x="36" y="42" width="56" height="34" rx="12" fill="#29212B" />

        {/* Expressive cursor-tracking digital eyes */}
        <motion.g
          animate={{ x: eyeOffset.x, y: eyeOffset.y }}
          transition={{ type: 'spring', stiffness: 280, damping: 22 }}
        >
          <motion.ellipse
            cx="51"
            cy="58"
            rx="6"
            ry="7.5"
            fill="#BFDFFF"
            animate={active ? { scaleY: [1, 1, 0.12, 1, 1] } : undefined}
            style={{ transformOrigin: '51px 58px' }}
            transition={{ duration: 4.5, repeat: Infinity, times: [0, 0.44, 0.48, 0.52, 1] }}
          />
          <motion.ellipse
            cx="77"
            cy="58"
            rx="6"
            ry="7.5"
            fill="#BFDFFF"
            animate={active ? { scaleY: [1, 1, 0.12, 1, 1] } : undefined}
            style={{ transformOrigin: '77px 58px' }}
            transition={{ duration: 4.5, repeat: Infinity, times: [0, 0.44, 0.48, 0.52, 1] }}
          />
          {/* Eye sparkle dots */}
          <circle cx="53" cy="55" r="2" fill="#FFFFFF" />
          <circle cx="79" cy="55" r="2" fill="#FFFFFF" />
        </motion.g>

        {/* Cute smile */}
        <path
          d={hovered ? 'M57 67 Q64 73 71 67' : 'M59 68 Q64 71 69 68'}
          fill="none"
          stroke="#F6B7CB"
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* Little body */}
        <rect x="40" y="92" width="48" height="30" rx="14" fill="#DCCBFF" stroke="#29212B" strokeWidth="2.4" />
        {/* Chest sparkle badge */}
        <circle cx="64" cy="107" r="7.5" fill="#FFF19E" stroke="#29212B" strokeWidth="1.7" />
        <text x="64" y="110.5" textAnchor="middle" fill="#842650" fontSize="10" fontWeight="700">✦</text>

        {/* Tiny waving arms */}
        <rect x="28" y="98" width="12" height="18" rx="6" fill="#CDEBD7" stroke="#29212B" strokeWidth="2" transform="rotate(14 34 107)" />
        <motion.rect
          x="88"
          y="96"
          width="12"
          height="18"
          rx="6"
          fill="#CDEBD7"
          stroke="#29212B"
          strokeWidth="2"
          animate={{ rotate: hovered ? -38 : -14 }}
          style={{ transformOrigin: '94px 110px' }}
          transition={{ type: 'spring', stiffness: 360, damping: 16 }}
        />
      </svg>
    </motion.div>
  );
}

/* E. Overlapping Colourful Sticky Notes with Real Skills */
export function StickyNotesIllustration({ hovered = false }: BaseIlloProps) {
  return (
    <div className="relative h-[118px] w-[156px]">
      <motion.div
        animate={{ rotate: hovered ? -10 : -7, y: hovered ? -4 : 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 20 }}
        className="absolute top-3 left-0 w-[86px] rounded-md border border-[#29212B] bg-[#FFF19E] p-2.5 shadow-[3px_4px_0_#29212B]"
      >
        <span aria-hidden="true" className="absolute -top-2 left-1/2 h-3.5 w-10 -translate-x-1/2 rounded-xs border border-[#29212B]/20 bg-[#F6B7CB]/80" />
        <p className="font-handwritten text-base font-bold leading-none text-[#29212B]">Python</p>
        <p className="mt-1 font-handwritten text-sm font-bold leading-none text-[#842650]">TypeScript</p>
        <p className="mt-1 font-mono text-[9px] font-semibold text-[#524656]">React.js</p>
      </motion.div>

      <motion.div
        animate={{ rotate: hovered ? 9 : 6, y: hovered ? -6 : 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 20, delay: 0.04 }}
        className="absolute top-0 right-0 w-[90px] rounded-md border border-[#29212B] bg-[#BFDFFF] p-2.5 shadow-[3px_4px_0_#29212B]"
      >
        <span aria-hidden="true" className="absolute -top-2 left-1/2 h-3.5 w-10 -translate-x-1/2 rounded-xs border border-[#29212B]/20 bg-[#FFF19E]/85" />
        <p className="font-handwritten text-base font-bold leading-none text-[#29212B]">Gemini API</p>
        <p className="mt-1 font-handwritten text-sm font-bold leading-none text-[#842650]">AI Agents</p>
        <p className="mt-1 font-mono text-[9px] font-semibold text-[#524656]">Prompts</p>
      </motion.div>

      <motion.div
        animate={{ rotate: hovered ? -1 : -2, y: hovered ? -2 : 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 20, delay: 0.08 }}
        className="absolute bottom-1 left-6 w-[104px] rounded-md border border-[#29212B] bg-[#CDEBD7] px-2.5 py-2 shadow-[3px_4px_0_#29212B]"
      >
        <p className="font-handwritten text-base font-bold leading-none text-[#29212B]">Git · APIs · Cloud</p>
        <span aria-hidden="true" className="absolute right-0 bottom-0 h-3 w-3 rounded-tl-md border-t border-l border-[#29212B]/30 bg-white/70" />
      </motion.div>
    </div>
  );
}

/* F. Polaroid Photo Stack using Krishna's Real Photos */
export function PolaroidStackIllustration({
  hovered = false,
  photos,
}: BaseIlloProps & { photos: { imageUrl: string; caption: string }[] }) {
  const first = photos[0];
  const second = photos[1] ?? photos[0];

  return (
    <div className="relative h-[132px] w-[142px]">
      {second && (
        <motion.div
          animate={{ rotate: hovered ? 12 : 8, x: hovered ? 8 : 2 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="absolute top-2 right-0 w-[92px] rounded-md border border-[#29212B] bg-white p-1.5 pb-4 shadow-[3px_4px_0_#29212B]"
        >
          <div className="aspect-[4/4] w-full overflow-hidden rounded-xs bg-[#FFF9EE]">
            <img
              src={second.imageUrl}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>
        </motion.div>
      )}
      {first && (
        <motion.div
          animate={{ rotate: hovered ? -9 : -5, y: hovered ? -4 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="relative z-10 w-[102px] rounded-md border border-[#29212B] bg-white p-1.5 pb-5 shadow-[4px_5px_0_#29212B]"
        >
          <span
            aria-hidden="true"
            className="washi-strip-mint absolute -top-2.5 left-1/2 h-4 w-12 -translate-x-1/2 rotate-2 rounded-xs"
          />
          <div className="aspect-[4/4] w-full overflow-hidden rounded-xs bg-[#FFF9EE]">
            <img
              src={first.imageUrl}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <p className="mt-1 truncate text-center font-handwritten text-xs font-bold text-[#29212B]">
            memories ✦
          </p>
        </motion.div>
      )}
    </div>
  );
}

/* G. Pastel Envelope with Opening Paper-Fold Flap & Heart Seal */
export function EnvelopeIllustration({ hovered = false, isNight = false }: BaseIlloProps) {
  return (
    <div className="relative w-full max-w-[132px]">
      <svg viewBox="0 0 150 116" className="h-auto w-full overflow-visible" aria-hidden="true">
        <ellipse cx="75" cy="104" rx="58" ry="8" fill={isNight ? 'rgba(0,0,0,0.4)' : 'rgba(41,33,43,0.16)'} />

        {/* Slipping love-note letter */}
        <motion.rect
          x="26"
          y="36"
          width="98"
          height="54"
          rx="5"
          fill="#FFF9EE"
          stroke="#29212B"
          strokeWidth="2"
          animate={{ y: hovered ? -18 : 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        />
        <motion.text
          x="75"
          y="55"
          textAnchor="middle"
          fill="#842650"
          fontSize="13"
          fontWeight="700"
          fontFamily="Caveat, cursive"
          animate={{ y: hovered ? -18 : 0, opacity: hovered ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        >
          say hello!
        </motion.text>

        {/* Envelope body */}
        <rect x="16" y="34" width="118" height="68" rx="8" fill="#F6B7CB" stroke="#29212B" strokeWidth="2.4" />
        {/* Fold diagonals */}
        <path d="M18 98 L65 64 M132 98 L85 64" stroke="#29212B" strokeWidth="1.7" opacity="0.55" />

        {/* Top opening flap */}
        <motion.path
          d="M16 36 L75 74 L134 36 Z"
          fill="#FAD2DF"
          stroke="#29212B"
          strokeWidth="2.3"
          strokeLinejoin="round"
          animate={{ scaleY: hovered ? -0.78 : 1 }}
          style={{ transformOrigin: '75px 36px' }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        />

        {/* Heart wax seal */}
        <motion.g
          animate={{ scale: hovered ? 0.92 : 1, y: hovered ? -2 : 0 }}
          style={{ transformOrigin: '75px 68px' }}
        >
          <circle cx="75" cy="68" r="11" fill="#842650" stroke="#29212B" strokeWidth="2" />
          <path
            d="M75 73.5 C75 73.5 68.5 69.5 68.5 65.8 C68.5 63.8 70.2 62.5 72 62.5 C73.4 62.5 74.4 63.2 75 64.2 C75.6 63.2 76.6 62.5 78 62.5 C79.8 62.5 81.5 63.8 81.5 65.8 C81.5 69.5 75 73.5 75 73.5 Z"
            fill="#FFF9EE"
          />
        </motion.g>
      </svg>
    </div>
  );
}

/* H. Document Folder with Colourful Tabs & Sliding Papers */
export function FolderIllustration({ hovered = false, isNight = false }: BaseIlloProps) {
  return (
    <div className="relative w-full max-w-[132px]">
      <svg viewBox="0 0 152 122" className="h-auto w-full overflow-visible" aria-hidden="true">
        <ellipse cx="76" cy="109" rx="58" ry="8" fill={isNight ? 'rgba(0,0,0,0.42)' : 'rgba(41,33,43,0.16)'} />

        {/* Back folder tab */}
        <path d="M18 32 L54 32 L64 42 L134 42 L134 102 L18 102 Z" fill="#F2DC79" stroke="#29212B" strokeWidth="2.3" strokeLinejoin="round" />

        {/* Colourful paper tabs peeking out */}
        <motion.g animate={{ y: hovered ? -12 : 0 }} transition={{ type: 'spring', stiffness: 320, damping: 20 }}>
          <rect x="28" y="24" width="96" height="68" rx="4" fill="#FFFFFF" stroke="#29212B" strokeWidth="1.8" />
          <rect x="86" y="16" width="18" height="10" rx="2" fill="#F6B7CB" stroke="#29212B" strokeWidth="1.5" />
          <rect x="106" y="16" width="16" height="10" rx="2" fill="#BFDFFF" stroke="#29212B" strokeWidth="1.5" />
          <line x1="38" y1="38" x2="88" y2="38" stroke="#842650" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="38" y1="48" x2="108" y2="48" stroke="#29212B" strokeWidth="1.5" opacity="0.4" strokeLinecap="round" />
        </motion.g>

        {/* Front folder flap */}
        <rect x="16" y="44" width="120" height="60" rx="8" fill="#FFF19E" stroke="#29212B" strokeWidth="2.4" />
        <text x="76" y="80" textAnchor="middle" fill="#29212B" fontSize="12" fontFamily="monospace" fontWeight="700">
          RESUME.PDF
        </text>
      </svg>
    </div>
  );
}

/* I. Illustrated Smartphone showing Official Social Icons Only */
export function SmartphoneIllustration({ hovered = false, isNight = false }: BaseIlloProps) {
  return (
    <motion.div
      animate={{ rotate: hovered ? 0 : 4 }}
      transition={{ type: 'spring', stiffness: 340, damping: 22 }}
      className={`relative flex w-[92px] flex-col items-center rounded-[20px] border-2 border-[#29212B] p-1.5 pb-2.5 ${
        isNight ? 'bg-[#34293F] shadow-[3px_5px_0_#0F0C14]' : 'bg-[#FFF9EE] shadow-[3px_5px_0_#29212B]'
      }`}
    >
      <span aria-hidden="true" className="mb-1.5 h-1.5 w-8 rounded-full bg-[#29212B]" />
      <div className="flex w-full flex-col items-center gap-1.5 rounded-[13px] border border-[#29212B] bg-gradient-to-b from-[#BFDFFF] via-[#DCCBFF] to-[#F6B7CB] px-2 py-2.5">
        <span className="font-mono text-[8px] font-bold text-[#29212B]">09:25</span>
        <div className="grid grid-cols-3 gap-1">
          <span className="grid h-6 w-6 place-items-center rounded-md border border-[#29212B] bg-white">
            <InstagramBrandIcon className="h-3.5 w-3.5" />
          </span>
          <span className="grid h-6 w-6 place-items-center rounded-md border border-[#29212B] bg-white">
            <LinkedInBrandIcon className="h-3.5 w-3.5" />
          </span>
          <span className="grid h-6 w-6 place-items-center rounded-md border border-[#29212B] bg-white">
            <GitHubBrandIcon className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </motion.div>
  );
}

/* J. Mini Aesthetic Indoor Plant with Gently Swaying Leaves */
export function MiniPlantIllustration({ isNight = false, active = true }: BaseIlloProps) {
  return (
    <div className="relative w-full max-w-[92px]">
      <svg viewBox="0 0 100 126" className="h-auto w-full overflow-visible" aria-hidden="true">
        <ellipse cx="50" cy="112" rx="28" ry="7" fill={isNight ? 'rgba(0,0,0,0.4)' : 'rgba(41,33,43,0.16)'} />

        {/* Gently swaying leaves */}
        <motion.g
          animate={active ? { rotate: [-2.5, 2.5, -2.5] } : undefined}
          style={{ transformOrigin: '50px 72px' }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M50 72 C50 48, 30 34, 18 38 C22 56, 36 68, 50 72 Z" fill="#CDEBD7" stroke="#29212B" strokeWidth="2.2" />
          <path d="M50 72 C50 44, 72 28, 84 36 C78 56, 64 68, 50 72 Z" fill="#9FD3B1" stroke="#29212B" strokeWidth="2.2" />
          <path d="M50 70 C40 44, 44 20, 52 14 C60 22, 62 46, 50 70 Z" fill="#CDEBD7" stroke="#29212B" strokeWidth="2.2" />
          <line x1="50" y1="70" x2="51" y2="24" stroke="#29212B" strokeWidth="1.4" opacity="0.5" />
        </motion.g>

        {/* Cute pastel pot */}
        <path d="M27 72 L73 72 L67 109 C66 112 62 114 50 114 C38 114 34 112 33 109 Z" fill="#FFD3B0" stroke="#29212B" strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="23" y="68" width="54" height="10" rx="4" fill="#F6B7CB" stroke="#29212B" strokeWidth="2.2" />
      </svg>
    </div>
  );
}

/* K. Pastel Desk Lamp toggling Day / Cozy Night Lighting */
export function DeskLampIllustration({ isNight = false }: BaseIlloProps) {
  return (
    <div className="relative w-full max-w-[106px]">
      <svg viewBox="0 0 120 132" className="h-auto w-full overflow-visible" aria-hidden="true">
        {/* Warm glow cone when night mode is active */}
        {isNight && (
          <polygon
            points="44,58 76,58 116,128 4,128"
            fill="url(#deskLampWarmGlow)"
            opacity="0.72"
          />
        )}
        <defs>
          <linearGradient id="deskLampWarmGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF19E" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FFF19E" stopOpacity="0" />
          </linearGradient>
        </defs>

        <ellipse cx="62" cy="116" rx="30" ry="7" fill={isNight ? 'rgba(0,0,0,0.45)' : 'rgba(41,33,43,0.16)'} />

        {/* Lamp base */}
        <ellipse cx="62" cy="112" rx="26" ry="7" fill="#F6B7CB" stroke="#29212B" strokeWidth="2.3" />
        {/* Articulated arm */}
        <path d="M62 110 L82 68 L58 34" fill="none" stroke="#29212B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M62 110 L82 68 L58 34" fill="none" stroke="#FFF9EE" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="82" cy="68" r="5" fill="#FFF19E" stroke="#29212B" strokeWidth="2" />

        {/* Lamp shade */}
        <path d="M40 28 L76 28 L88 58 L28 58 Z" fill={isNight ? '#FFF19E' : '#BFDFFF'} stroke="#29212B" strokeWidth="2.4" strokeLinejoin="round" />
        {/* Bulb peek */}
        <ellipse cx="58" cy="58" rx="11" ry="6" fill={isNight ? '#FFF9EE' : '#EAE4D8'} stroke="#29212B" strokeWidth="1.8" />
      </svg>
    </div>
  );
}
