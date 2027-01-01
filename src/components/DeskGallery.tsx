import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Paperclip, X } from 'lucide-react';

export interface DeskMemoryPhoto {
  id: string;
  imageUrl: string;
  caption: string;
  note: string;
  tag: string;
}

interface DeskGalleryProps {
  open: boolean;
  photos: DeskMemoryPhoto[];
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export default function DeskGallery({
  open,
  photos,
  activeIndex,
  onChangeIndex,
  onClose,
}: DeskGalleryProps) {
  useEffect(() => {
    if (!open || photos.length === 0) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % photos.length);
      } else if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, photos.length, activeIndex, onChangeIndex, onClose]);

  const current = photos[activeIndex] ?? photos[0];

  return (
    <AnimatePresence>
      {open && current && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Polaroid Memories Gallery"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#29212B]/75 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14, rotate: -1 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-2xl border-2 border-[#29212B] bg-[#FFF9EE] p-4 pt-6 shadow-[8px_10px_0_#29212B] sm:p-6"
          >
            {/* Decorative washi tape & paperclip */}
            <span
              aria-hidden="true"
              className="washi-strip pointer-events-none absolute -top-3 left-1/2 h-6 w-28 -translate-x-1/2 -rotate-2 rounded-xs"
            />
            <span
              aria-hidden="true"
              className="absolute -top-3.5 left-6 grid h-8 w-8 place-items-center rounded-full border border-[#29212B] bg-[#FFF19E] shadow-[2px_2px_0_#29212B] -rotate-12"
            >
              <Paperclip className="h-4 w-4 text-[#842650]" />
            </span>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo gallery"
              className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-xl border border-[#29212B] bg-[#F6B7CB] text-[#29212B] shadow-[2px_2px_0_#29212B] transition-transform hover:-translate-y-0.5 hover:bg-[#FFF19E] focus-visible:ring-2 focus-visible:ring-[#842650]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="mb-3 pr-12">
              <p className="font-handwritten text-xl font-bold text-[#842650]">
                moments that shaped me
              </p>
              <p className="font-mono text-[11px] font-semibold text-[#524656]">
                {activeIndex + 1} / {photos.length} · {current.tag}
              </p>
            </div>

            {/* Unaltered authentic Polaroid frame */}
            <div className="rounded-xl border border-[#29212B] bg-white p-3 pb-4 shadow-[3px_4px_0_#29212B]">
              <div className="aspect-[4/5] max-h-[52vh] w-full overflow-hidden rounded-lg bg-[#FFF9EE]">
                <img
                  src={current.imageUrl}
                  alt={current.caption}
                  className="h-full w-full object-cover object-top"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="mt-3 flex items-start justify-between gap-3 px-1">
                <div>
                  <p className="font-handwritten text-2xl font-bold leading-tight text-[#29212B]">
                    {current.caption}
                  </p>
                  <p className="mt-0.5 text-xs text-[#524656]">{current.note}</p>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + photos.length) % photos.length)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#29212B] bg-[#DCCBFF] px-4 py-2 text-sm font-bold text-[#29212B] shadow-[2px_3px_0_#29212B] transition-transform hover:-translate-y-0.5 hover:bg-[#FFF19E]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1.5" aria-hidden="true">
                {photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onChangeIndex(idx)}
                    className={`h-2.5 rounded-full border border-[#29212B] transition-all ${
                      idx === activeIndex ? 'w-6 bg-[#842650]' : 'w-2.5 bg-[#FFF9EE]'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % photos.length)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#29212B] bg-[#CDEBD7] px-4 py-2 text-sm font-bold text-[#29212B] shadow-[2px_3px_0_#29212B] transition-transform hover:-translate-y-0.5 hover:bg-[#FFF19E]"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
