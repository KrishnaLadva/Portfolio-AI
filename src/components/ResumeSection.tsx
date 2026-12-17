import { useState } from 'react';
import { Download, Eye, EyeOff } from 'lucide-react';
import type { ProfileData } from '../types/portfolio';

interface ResumeSectionProps {
  profile: ProfileData;
}

export default function ResumeSection({ profile }: ResumeSectionProps) {
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  return (
    <section
      id="resume"
      className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="paper-card relative p-6 sm:p-10">
          <span
            aria-hidden="true"
            className="washi-strip pointer-events-none absolute -top-3 left-10 h-6 w-28 -rotate-2 rounded-xs"
          />

          <div className="flex flex-col gap-6 border-b border-[#29212b]/15 pb-8 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                curriculum vitae
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b]">
                Download Resume
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#524656]">
                Access the downloadable PDF resume along with my BCA education, full-stack &amp; AI
                project highlights, and previous digital marketing foundation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowPdfPreview((prev) => !prev)}
                aria-expanded={showPdfPreview}
                className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
              >
                {showPdfPreview ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{showPdfPreview ? 'Hide PDF Preview' : 'Preview PDF'}</span>
              </button>

              <a
                href={profile.resumePdfUrl}
                download="Krishna_Ladva_Resume.pdf"
                className="paper-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Resume (PDF)</span>
              </a>
            </div>
          </div>

          {/* Structured Resume Snapshot */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Education
                </h3>
                <p className="mt-2 text-base font-semibold text-[#29212b]">
                  {profile.education.degree}
                </p>
                <p className="mt-0.5 text-sm text-[#524656]">{profile.education.institution}</p>
                <p className="mt-0.5 text-sm text-[#524656] tabular-nums">
                  Year of Graduation: {profile.education.graduationYear}
                </p>
              </div>

              <div className="border-t border-[#29212b]/15 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Core Strengths
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#524656]">
                  {profile.strengths.join(' · ')}
                </p>
              </div>

              <div className="border-t border-[#29212b]/15 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Languages
                </h3>
                <p className="mt-2 text-sm text-[#524656]">{profile.languages.join(' · ')}</p>
              </div>

              <div className="border-t border-[#29212b]/15 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Date of Birth
                </h3>
                <p className="mt-2 text-sm font-medium text-[#29212b] tabular-nums">{profile.dob}</p>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-xl border border-[#29212b]/20 bg-[#fffaf0] p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Software, AI &amp; Academic Highlights
                </h3>
                <p className="mt-2 text-base font-semibold text-[#29212b]">
                  PortfolioAI, NextAura &amp; Active Builds (ClinicQueue · LifeGrid)
                </p>
                <p className="mt-1 text-xs font-semibold text-[#7e2853]">
                  React · TypeScript · Firebase · Gemini API · MERN Stack
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-[#524656]">
                  <li>
                    • Built PortfolioAI with Firebase Auth, owner-scoped Cloud Firestore security
                    rules, and server-side Gemini AI assistance.
                  </li>
                  <li>
                    • Developed NextAura (MERN academic build) featuring user auth, product filtering,
                    Razorpay test-mode checkout, and an admin panel.
                  </li>
                  <li>
                    • Currently developing ClinicQueue (healthcare queue flows) and LifeGrid (smart
                    calendar planning) while strengthening Python, ML, and GCP skills.
                  </li>
                </ul>
              </div>

              <div className="border-t border-[#29212b]/15 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Technical, AI &amp; Cloud Skills
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#29212b]">
                  {profile.technicalSkills.join(' · ')}
                </p>
              </div>
            </div>
          </div>

          {/* Optional Embedded PDF Viewer */}
          {showPdfPreview && (
            <div className="mt-8 overflow-hidden rounded-xl border border-[#29212b] bg-[#fffaf0] shadow-[4px_4px_0_#29212b]">
              <iframe
                src={profile.resumePdfUrl}
                title="Krishna Ladva Resume PDF"
                className="h-[560px] w-full"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
