import { BookOpen, Sparkles, Terminal } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { RECENTLY_LEARNED_NOTES } from '../data/portfolioData';
import type { RecentlyLearnedNote } from '../types/portfolio';

function getNoteSurfaceClass(color: RecentlyLearnedNote['noteColor']): string {
  switch (color) {
    case 'butter':
      return 'bg-[#fff19e]';
    case 'pink':
      return 'bg-[#f6b7cb]';
    case 'lilac':
      return 'bg-[#ded5ff]';
    default:
      return 'bg-[#fffaf0]';
  }
}

export default function RecentlyLearnedSection() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        id="recently-learned"
        className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                fresh study notes &amp; developer stickers
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
                Recently Learned
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#524656] sm:text-base">
                Compact notebook snapshots from my recent coding sessions—capturing practical
                lessons across AI APIs, Python, cloud rules, and application workflows.
              </p>
            </div>

            <div className="paper-card-soft inline-flex w-fit items-center gap-2 bg-white px-3.5 py-2 text-xs font-semibold text-[#29212b]">
              <BookOpen className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
              <span>Continuous Builder Notes</span>
            </div>
          </div>

          {/* Sticky-Note & Sticker Grid */}
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {RECENTLY_LEARNED_NOTES.map((note, idx) => {
              const tiltClass =
                idx % 3 === 0
                  ? '-rotate-[0.75deg] hover:rotate-0'
                  : idx % 3 === 1
                    ? 'rotate-[0.75deg] hover:rotate-0'
                    : '-rotate-[0.4deg] hover:rotate-0';
              const tapeClass =
                idx % 2 === 0 ? 'washi-strip' : 'washi-strip-lilac';

              return (
                <motion.article
                  key={note.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                  className={`paper-card relative flex flex-col justify-between p-5 pt-6 ${getNoteSurfaceClass(note.noteColor)} ${tiltClass}`}
                >
                  <span
                    aria-hidden="true"
                    className={`${tapeClass} pointer-events-none absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-1 rounded-xs`}
                  />

                  <div>
                    {/* Developer Sticker + Handwritten Margin Label */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#29212b] px-2.5 py-1 font-mono text-[11px] font-bold text-[#fff19e] shadow-[2px_2px_0_#7e2853] -rotate-2">
                        <Terminal className="h-3 w-3" aria-hidden="true" />
                        <span>{note.sticker}</span>
                      </span>

                      <span className="font-handwritten text-lg font-semibold text-[#7e2853]">
                        {note.handwrittenTag}
                      </span>
                    </div>

                    <h3 className="mt-4 font-editorial text-lg font-semibold leading-snug text-[#29212b]">
                      {note.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#29212b]/90">
                      {note.takeaway}
                    </p>
                  </div>

                  {note.projectLink && (
                    <div className="mt-4 flex items-center justify-between border-t border-[#29212b]/15 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#524656]">
                        <Sparkles className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
                        <span>{note.projectLink}</span>
                      </span>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
