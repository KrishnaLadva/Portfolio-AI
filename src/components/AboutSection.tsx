import { useState } from 'react';
import { Check, Pencil, RotateCcw, X } from 'lucide-react';
import type { ProfileData } from '../types/portfolio';
import BirthdayBadge from './BirthdayBadge';
import { SocialInlineLinks } from './SocialBrandIcons';

interface AboutSectionProps {
  profile: ProfileData;
  isCloudAdmin?: boolean;
  onUpdateProfile: (next: ProfileData) => void;
  onResetProfile: () => void;
}

export default function AboutSection({
  profile,
  isCloudAdmin = false,
  onUpdateProfile,
  onResetProfile,
}: AboutSectionProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileData>(profile);
  const [skillsInput, setSkillsInput] = useState(profile.technicalSkills.join(', '));
  const [savedFeedback, setSavedFeedback] = useState(false);

  function startEditing() {
    setDraft(profile);
    setSkillsInput(profile.technicalSkills.join(', '));
    setEditing(true);
    setSavedFeedback(false);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateProfile({
      ...draft,
      technicalSkills: parsedSkills.length > 0 ? parsedSkills : profile.technicalSkills,
    });
    setEditing(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 3000);
  }

  function handleReset() {
    onResetProfile();
    setEditing(false);
    setSavedFeedback(false);
  }

  return (
    <section id="about" className="paper-dots-bg scroll-mt-24 border-b border-[#29212b] py-14">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 max-w-3xl">
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              about me · marketing to ai automation
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#7e2853] sm:text-4xl">
              From <span className="scrapbook-marker-butter text-[#29212b]">Creative Storytelling</span> to AI Automation &amp; Intelligent Software
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {savedFeedback && (
              <span
                role="status"
                className="paper-card-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-[#15803D]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{isCloudAdmin ? 'Saved to cloud & profile' : 'Profile updated'}</span>
              </span>
            )}
            {!editing && (
              <button
                type="button"
                onClick={startEditing}
                className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </div>

        {!editing ? (
          <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            {/* Hanging Studio Lanyard ID Pass Column */}
            <div className="flex flex-col items-center lg:col-span-4">
              <div
                aria-hidden="true"
                className="h-10 w-6 rounded-t-sm border-x border-t border-[#29212b]"
                style={{
                  background:
                    'repeating-linear-gradient(135deg, #f6b7cb 0 6px, #fff19e 6px 12px)',
                }}
              />
              <div className="h-3.5 w-11 rounded-sm border border-[#29212b] bg-[#fffaf0] shadow-[2px_2px_0_#29212b]" />
              <div className="paper-card w-full max-w-[300px] -rotate-2 p-4 transition-transform duration-200 hover:rotate-0 hover:-translate-y-1">
                <div className="overflow-hidden rounded-xl border border-[#29212b] bg-[#F7DEC8] aspect-[4/5]">
                  <img
                    src={new URL('../../cafe-portrait.jpg', import.meta.url).href}
                    alt={`${profile.name} smiling at a café`}
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="h-full w-full scale-[1.08] object-cover object-[50%_68%]"
                  />
                </div>
                <div className="mt-3.5 flex items-center justify-between border-t border-[#29212b]/15 pt-3">
                  <div>
                    <p className="font-editorial text-base font-semibold text-[#29212b]">
                      {profile.name}
                    </p>
                    <p className="text-[11px] font-medium text-[#524656]">
                      BCA &apos;{profile.education.graduationYear.slice(-2)} ·{' '}
                      {profile.location.split(',')[0]}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#7e2853]">
                    ID-2026
                  </span>
                </div>
              </div>
            </div>

            {/* Bio & Transition Facts Stationery Sheet */}
            <div className="relative paper-card bg-[#fffaf0] p-6 sm:p-8 lg:col-span-8">
              <span
                aria-hidden="true"
                className="washi-strip-lilac pointer-events-none absolute -top-3 right-10 h-6 w-24 rotate-2 rounded-xs"
              />
              <div className="space-y-8">
                <div>
                  <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
                    curiosity, continuous learning &amp; building
                  </p>
                  <p className="mt-2 text-base leading-relaxed text-[#29212b] sm:text-lg">
                    {profile.aboutIntro}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#524656] sm:text-base">
                    My previous experience in digital marketing and social media marketing remains a
                    strong foundation—it taught me how people discover products, value clarity, and
                    engage with digital workflows. Today I combine that perspective with BCA
                    software fundamentals, projects like ClinicQueue, LifeGrid, PortfolioAI,
                    NextAura, and Pier-25, and hands-on learning toward becoming an AI Automation
                    Specialist and AI Software Engineer.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 border-t border-[#29212b]/15 pt-6 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Education
                    </h3>
                    <p className="mt-2 text-base font-semibold text-[#29212b]">
                      {profile.education.degree}
                    </p>
                    <p className="mt-1 text-sm text-[#524656]">
                      {profile.education.institution} <span aria-hidden="true">·</span> Class of{' '}
                      {profile.education.graduationYear}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Focus &amp; Interests
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#29212b]">
                      {profile.interests.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 border-t border-[#29212b]/15 pt-6 sm:grid-cols-3">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Personal Strengths
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#524656]">
                      {profile.strengths.join(' · ')}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Languages Spoken
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#524656]">
                      {profile.languages.join(' · ')}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Date of Birth
                    </h3>
                    <p className="mt-2 text-sm font-medium text-[#29212b] tabular-nums">
                      {profile.dob}
                    </p>
                    <BirthdayBadge className="mt-2.5" />
                  </div>
                </div>

                <div className="border-t border-[#29212b]/15 pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    Connect Online
                  </h3>
                  <SocialInlineLinks
                    variant="about"
                    linkedinUrlOverride={profile.linkedinUrl}
                    className="mt-3"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Inline Editable Profile Form */
          <form
            onSubmit={handleSave}
            className="paper-card mt-8 bg-[#fffaf0] p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-[#29212b]/15 pb-4">
              <h3 className="font-editorial text-xl font-semibold text-[#29212b]">
                Edit Profile Information
              </h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Cancel profile editing"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#F2EFE9] hover:text-[#18181B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-name" className="block text-xs font-semibold text-[#29212b]">
                  Full Name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-role" className="block text-xs font-semibold text-[#29212b]">
                  Role Title
                </label>
                <input
                  id="edit-role"
                  type="text"
                  required
                  value={draft.roleTitle}
                  onChange={(e) => setDraft({ ...draft, roleTitle: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="edit-headline" className="block text-xs font-semibold text-[#29212b]">
                  Hero Headline
                </label>
                <input
                  id="edit-headline"
                  type="text"
                  required
                  value={draft.heroHeadline}
                  onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="edit-hero-intro" className="block text-xs font-semibold text-[#29212b]">
                  Hero Introduction
                </label>
                <textarea
                  id="edit-hero-intro"
                  rows={2}
                  required
                  value={draft.heroIntro}
                  onChange={(e) => setDraft({ ...draft, heroIntro: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="edit-about-intro" className="block text-xs font-semibold text-[#29212b]">
                  About Me Summary
                </label>
                <textarea
                  id="edit-about-intro"
                  rows={3}
                  required
                  value={draft.aboutIntro}
                  onChange={(e) => setDraft({ ...draft, aboutIntro: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-email" className="block text-xs font-semibold text-[#29212b]">
                  Email Address
                </label>
                <input
                  id="edit-email"
                  type="email"
                  required
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-phone" className="block text-xs font-semibold text-[#29212b]">
                  Phone Number
                </label>
                <input
                  id="edit-phone"
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-dob" className="block text-xs font-semibold text-[#29212b]">
                  Date of Birth
                </label>
                <input
                  id="edit-dob"
                  type="text"
                  value={draft.dob}
                  onChange={(e) => setDraft({ ...draft, dob: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-location" className="block text-xs font-semibold text-[#29212b]">
                  Location
                </label>
                <input
                  id="edit-location"
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-linkedin" className="block text-xs font-semibold text-[#29212b]">
                  Exact LinkedIn Profile URL
                </label>
                <input
                  id="edit-linkedin"
                  type="url"
                  value={draft.linkedinUrl}
                  onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                  placeholder="https://www.linkedin.com/in/your-exact-profile"
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-nextaura-demo" className="block text-xs font-semibold text-[#29212b]">
                  NextAura Live Demo URL
                </label>
                <input
                  id="edit-nextaura-demo"
                  type="url"
                  value={draft.nextAuraLiveDemoUrl}
                  onChange={(e) => setDraft({ ...draft, nextAuraLiveDemoUrl: e.target.value })}
                  placeholder="https://nextaura-demo.vercel.app"
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div>
                <label htmlFor="edit-nextaura-github" className="block text-xs font-semibold text-[#29212b]">
                  NextAura GitHub Repo URL
                </label>
                <input
                  id="edit-nextaura-github"
                  type="url"
                  value={draft.nextAuraGithubUrl}
                  onChange={(e) => setDraft({ ...draft, nextAuraGithubUrl: e.target.value })}
                  placeholder="https://github.com/username/nextaura"
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="edit-skills" className="block text-xs font-semibold text-[#29212b]">
                  Technical Skills (comma-separated)
                </label>
                <input
                  id="edit-skills"
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#29212b] bg-white px-3.5 py-2.5 text-sm text-[#29212b]"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#29212b]/15 pt-5">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#524656] hover:bg-[#fff19e] hover:text-[#29212b]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset to Resume Defaults</span>
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="paper-btn-secondary px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="paper-btn-primary px-5 py-2 text-sm font-semibold"
                >
                  Save Profile
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
