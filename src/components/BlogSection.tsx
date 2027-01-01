import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import type { BlogArticle } from '../types/blog';
import { BLOG_SECTION_META } from '../data/blogData';
import { formatReadingTime } from '../utils/blogLogic';

interface BlogSectionProps {
  articles: BlogArticle[];
  onOpenArticle: (slug: string) => void;
}

export default function BlogSection({ articles, onOpenArticle }: BlogSectionProps) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const featuredArticle = articles[0];

  if (!featuredArticle) return null;

  const readingTime = formatReadingTime(featuredArticle);
  const isImageBroken = brokenImages[featuredArticle.slug];

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="blog"
        className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                {BLOG_SECTION_META.kicker}
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl [text-wrap:balance]">
                <span className="scrapbook-marker-butter">{BLOG_SECTION_META.heading}</span>
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#524656]">
                {BLOG_SECTION_META.intro}
              </p>
            </div>
            <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
              featured journal note
            </p>
          </div>

          {/* Featured Article Scrapbook Postcard Spread */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card relative mt-10 bg-[#fffaf0] p-6 sm:p-8 lg:p-10"
          >
            {/* Dashed postage-stamp corner accent */}
            <div
              aria-hidden="true"
              className="postcard-stamp hidden sm:flex absolute top-5 right-5 h-14 w-12 flex-col items-center justify-center rounded-sm text-center rotate-3"
            >
              <span className="font-handwritten text-sm font-bold text-[#7e2853] leading-none">
                Zine
              </span>
              <span className="mt-0.5 font-mono text-[9px] font-semibold text-[#29212b]">
                NO. 01
              </span>
            </div>

            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Editorial Moodboard Visual (Honest Scrapbook Framing) */}
              <div className="lg:col-span-5">
                <figure className="paper-card relative mx-auto max-w-sm bg-white p-3 -rotate-2 transition-transform duration-200 hover:rotate-0">
                  {/* Masking-tape scrapbook strip */}
                  <span
                    aria-hidden="true"
                    className="washi-strip-lilac pointer-events-none absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-2 rounded-xs"
                  />
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#29212b]/25 bg-[#F2EFE9]">
                    {!isImageBroken ? (
                      <img
                        src={featuredArticle.coverVisual.src}
                        alt={featuredArticle.coverVisual.alt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [featuredArticle.slug]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#F5F0E6] p-6 text-center">
                        <BookOpen className="h-7 w-7 text-[#7e2853]" aria-hidden="true" />
                        <p className="mt-2 font-editorial text-lg font-semibold text-[#29212b]">
                          {featuredArticle.title}
                        </p>
                      </div>
                    )}
                  </div>
                  <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-1">
                    <span className="font-handwritten text-lg font-semibold text-[#29212b]">
                      notes from the desk
                    </span>
                    <span className="text-[11px] font-medium text-[#524656]">
                      Moodboard visual
                    </span>
                  </figcaption>
                </figure>
              </div>

              {/* Article Summary & Metadata */}
              <div className="lg:col-span-7 sm:pr-12">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#524656]">
                  <span className="font-semibold text-[#29212b]">{featuredArticle.author}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime="2026-11-25">{featuredArticle.date}</time>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-[#7e2853] tabular-nums">
                    {readingTime}
                  </span>
                </div>

                <h3 className="mt-3 font-editorial text-2xl font-semibold leading-snug tracking-tight text-[#29212b] sm:text-3xl [text-wrap:balance]">
                  {featuredArticle.title}
                </h3>

                <p className="mt-2.5 text-sm font-semibold leading-relaxed text-[#7e2853] sm:text-base">
                  {featuredArticle.subtitle}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-[#524656] sm:text-base">
                  {featuredArticle.excerpt}
                </p>

                <div className="mt-5 border-t border-[#29212b]/15 pt-4">
                  <p className="text-xs font-medium text-[#524656]">
                    {featuredArticle.tags.join(' · ')}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(featuredArticle.slug)}
                    className="paper-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <span>Read the Story →</span>
                  </button>
                  <span className="font-handwritten text-xl font-semibold text-[#524656]">
                    10 sections · Pier 25 &amp; marketing notes
                  </span>
                </div>
              </div>
            </div>
          </motion.article>
        </div>
      </section>
    </MotionConfig>
  );
}
