import { useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff, Paperclip, Printer } from 'lucide-react';
import type { ProfileData } from '../types/portfolio';

interface ResumeSectionProps {
  profile: ProfileData;
}

export default function ResumeSection({ profile }: ResumeSectionProps) {
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  return (
    <section
      id="resume"
      className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-14"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="paper-card relative p-6 sm:p-10">
          <span
            aria-hidden="true"
            className="washi-strip pointer-events-none absolute -top-3 left-10 h-6 w-28 -rotate-2 rounded-xs no-print"
          />
          <span
            aria-hidden="true"
            className="hidden sm:grid absolute -top-4 right-8 h-9 w-9 place-items-center rounded-full border border-[#29212b] bg-[#fff19e] shadow-[2px_2px_0_#29212b] rotate-12 no-print"
          >
            <Paperclip className="h-4 w-4 text-[#7e2853]" />
          </span>

          <div className="flex flex-col gap-6 border-b border-[#29212b]/15 pb-7 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                curriculum vitae · recruiter snapshot
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b]">
                <span className="scrapbook-marker-butter">Résumé</span> &amp; Key Qualifications
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#524656]">
                Quick-scan summary plus downloadable PDF covering my BCA education, full-stack &amp;
                AI project highlights, and creative marketing foundation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="paper-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold sm:text-sm"
              >
                {copiedEmail ? (
                  <Check className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                )}
                <span>{copiedEmail ? 'Email Copied!' : 'Copy Email'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="paper-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold sm:text-sm"
              >
                <Printer className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                <span>Print CV</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPdfPreview((prev) => !prev)}
                aria-expanded={showPdfPreview}
                className="paper-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold sm:text-sm"
              >
                {showPdfPreview ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{showPdfPreview ? 'Hide PDF' : 'Preview PDF'}</span>
              </button>

              <a
                href={profile.resumePdfUrl}
                download="Krishna_Ladva_Resume.pdf"
                className="paper-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Résumé (PDF)</span>
              </a>
            </div>
          </div>

          {/* 4-Card Recruiter Quick Snapshot Strip */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#29212b] bg-[#fff19e] p-3.5 shadow-[2px_3px_0_#29212b]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7e2853]">
                Target Roles
              </p>
              <p className="mt-1 text-sm font-bold text-[#29212b]">
                AI Automation &amp; Software Intern / Jr Dev
              </p>
            </div>
            <div className="rounded-xl border border-[#29212b] bg-[#f6b7cb] p-3.5 shadow-[2px_3px_0_#29212b]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7e2853]">
                Graduation
              </p>
              <p className="mt-1 text-sm font-bold text-[#29212b] tabular-nums">
                BCA &apos;{profile.education.graduationYear.slice(-2)} · {profile.location.split(',')[0]}
              </p>
            </div>
            <div className="rounded-xl border border-[#29212b] bg-[#bbdafa] p-3.5 shadow-[2px_3px_0_#29212b]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7e2853]">
                Primary Stack
              </p>
              <p className="mt-1 text-sm font-bold text-[#29212b]">
                React · TypeScript · Firebase · Python
              </p>
            </div>
            <div className="rounded-xl border border-[#29212b] bg-[#c9ecd8] p-3.5 shadow-[2px_3px_0_#29212b]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7e2853]">
                Availability
              </p>
              <p className="mt-1 text-sm font-bold text-[#29212b]">
                Open immediately · Remote / Hybrid
              </p>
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
              <div className="rounded-xl border border-[#29212b]/25 bg-[#fffaf0] p-5 shadow-[2px_3px_0_rgba(41,33,43,0.12)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                  Software, AI &amp; Academic Highlights
                </h3>
                <p className="mt-2 text-base font-semibold text-[#29212b]">
                  PortfolioAI, NextAura &amp; Active Builds (ClinicQueue · LifeGrid)
                </p>
                <p className="mt-1 text-xs font-semibold text-[#7e2853]">
                  React · TypeScript · Firebase · Gemini API · MERN Stack
                </p>
                <ul className="mt-3 space-y-2 text-sm text-[#524656]">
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
            <div className="mt-8 overflow-hidden rounded-xl border border-[#29212b] bg-[#fffaf0] shadow-[4px_4px_0_#29212b] no-print">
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
