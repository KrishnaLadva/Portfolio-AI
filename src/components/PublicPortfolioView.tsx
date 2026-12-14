import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Briefcase,
  ExternalLink,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MapPin,
} from 'lucide-react';
import { useFirebase, type PublicPortfolioBundle } from '../contexts/FirebaseContext';

interface PublicPortfolioViewProps {
  slugOrId: string;
  onBackToShowcase: () => void;
  onOpenDashboard: () => void;
}

const ACCENT_BG_MAP: Record<string, string> = {
  butter: 'bg-[#fff19e]',
  pink: 'bg-[#f6b7cb]',
  lilac: 'bg-[#ded5ff]',
  peach: 'bg-[#ffdfcc]',
};

export default function PublicPortfolioView({
  slugOrId,
  onBackToShowcase,
  onOpenDashboard,
}: PublicPortfolioViewProps) {
  const { user, loadPublicPortfolioBySlugOrId } = useFirebase();
  const [bundle, setBundle] = useState<PublicPortfolioBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setUnavailableReason(null);

    void loadPublicPortfolioBySlugOrId(slugOrId)
      .then((loaded) => {
        if (!active) return;
        if (!loaded) {
          setUnavailableReason('This portfolio is private or could not be found.');
          setBundle(null);
        } else {
          setBundle(loaded);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setUnavailableReason('This portfolio is private or restricted.');
        setBundle(null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slugOrId, loadPublicPortfolioBySlugOrId]);

  if (loading) {
    return (
      <section className="paper-dots-bg min-h-[calc(100vh-140px)] py-16">
        <div className="mx-auto max-w-[760px] px-4">
          <div className="paper-card bg-white p-10 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#7e2853]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#524656]">Loading PortfolioAI showcase...</p>
          </div>
        </div>
      </section>
    );
  }

  if (!bundle || unavailableReason) {
    return (
      <section className="paper-dots-bg min-h-[calc(100vh-140px)] py-16">
        <div className="mx-auto max-w-[760px] px-4">
          <div className="paper-card bg-white p-8 text-center">
            <Lock className="mx-auto h-7 w-7 text-[#7e2853]" aria-hidden="true" />
            <h1 className="mt-3 font-editorial text-2xl font-semibold text-[#29212b]">
              Portfolio Unavailable
            </h1>
            <p className="mt-2 text-sm text-[#524656]">
              {unavailableReason || 'This portfolio is marked private by its owner.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onBackToShowcase}
                className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Krishna&apos;s Showcase</span>
              </button>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="paper-btn-primary px-4 py-2 text-xs font-semibold"
              >
                Open PortfolioAI Studio
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { portfolio, projects, skills, education, experience, certifications } = bundle;
  const heroBg = ACCENT_BG_MAP[portfolio.themeAccent] || ACCENT_BG_MAP.butter;
  const isOwnerViewing = user?.uid === portfolio.ownerId;

  return (
    <section className="paper-dots-bg min-h-[calc(100vh-140px)] py-10 sm:py-14">
      <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToShowcase}
            className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home Showcase</span>
          </button>

          {isOwnerViewing && (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="paper-btn-primary px-4 py-2 text-xs font-semibold"
            >
              Edit in Dashboard
            </button>
          )}
        </div>

        {/* Portfolio Hero Sheet */}
        <div className={`paper-card relative mt-6 ${heroBg} p-6 sm:p-10`}>
          <span
            aria-hidden="true"
            className="washi-strip pointer-events-none absolute -top-3 left-10 h-6 w-24 -rotate-2 rounded-xs"
          />
          {!portfolio.isPublic && (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded border border-[#29212b] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#29212b]">
              <Lock className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
              <span>Private Owner Preview</span>
            </span>
          )}
          <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
            {portfolio.roleTitle || 'PortfolioAI Creator'}
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-5xl">
            {portfolio.displayName}
          </h1>
          {portfolio.headline && (
            <p className="mt-3 text-lg font-semibold text-[#29212b]">{portfolio.headline}</p>
          )}
          {portfolio.bio && (
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#524656] sm:text-base">
              {portfolio.bio}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#29212b]">
            {portfolio.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                {portfolio.location}
              </span>
            )}
            {portfolio.publicContactEmail && (
              <a
                href={`mailto:${portfolio.publicContactEmail}`}
                className="inline-flex items-center gap-1.5 hover:text-[#7e2853]"
              >
                <Mail className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                {portfolio.publicContactEmail}
              </a>
            )}
            {portfolio.linkedinUrl && (
              <a
                href={portfolio.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#7e2853]"
              >
                <span>LinkedIn</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {portfolio.websiteUrl && (
              <a
                href={portfolio.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#7e2853]"
              >
                <span>Website</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Projects */}
        <div className="mt-8">
          <h2 className="font-editorial text-2xl font-semibold text-[#29212b]">
            Projects ({projects.length})
          </h2>
          {projects.length === 0 ? (
            <div className="paper-card mt-4 bg-white p-6 text-sm text-[#524656]">
              This portfolio doesn&apos;t have published projects yet.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((proj) => (
                <article key={proj.id} className="paper-card bg-white p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7e2853]">
                    {proj.category}
                  </p>
                  <h3 className="mt-1 font-editorial text-xl font-semibold text-[#29212b]">
                    {proj.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#524656]">{proj.summary}</p>
                  {proj.tags.length > 0 && (
                    <p className="mt-3 font-mono text-[11px] text-[#29212b]">
                      {proj.tags.join(' · ')}
                    </p>
                  )}
                  {(proj.liveUrl || proj.repoUrl) && (
                    <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold text-[#7e2853]">
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <span>Live Demo</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                      {proj.repoUrl && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <span>Repository</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Skills & Resume Credentials */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="paper-card bg-white p-6 lg:col-span-5">
            <h2 className="font-editorial text-xl font-semibold text-[#29212b]">
              Skills ({skills.length})
            </h2>
            {skills.length === 0 ? (
              <p className="mt-2 text-xs text-[#524656]">No skills published yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-sm">
                {skills.map((sk) => (
                  <li
                    key={sk.id}
                    className="flex items-center justify-between border-b border-[#29212b]/10 pb-2"
                  >
                    <span className="font-medium text-[#29212b]">{sk.name}</span>
                    <span className="font-mono text-xs text-[#7e2853]">{sk.proficiency}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="paper-card bg-white p-6 lg:col-span-7 space-y-5">
            {education.length > 0 && (
              <div>
                <h3 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#29212b]">
                  <GraduationCap className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                  <span>Education</span>
                </h3>
                <div className="mt-2 space-y-2">
                  {education.map((edu) => (
                    <div key={edu.id} className="text-xs">
                      <p className="font-semibold text-[#29212b]">{edu.degree}</p>
                      <p className="text-[#524656]">
                        {edu.institution} · {edu.startYear || '—'}–{edu.endYear || '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {experience.length > 0 && (
              <div>
                <h3 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#29212b]">
                  <Briefcase className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                  <span>Experience</span>
                </h3>
                <div className="mt-2 space-y-2">
                  {experience.map((exp) => (
                    <div key={exp.id} className="text-xs">
                      <p className="font-semibold text-[#29212b]">{exp.roleTitle}</p>
                      <p className="text-[#524656]">
                        {exp.organization} {exp.period ? `· ${exp.period}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {certifications.length > 0 && (
              <div>
                <h3 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#29212b]">
                  <Award className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                  <span>Certifications</span>
                </h3>
                <div className="mt-2 space-y-2">
                  {certifications.map((cert) => (
                    <div key={cert.id} className="text-xs">
                      <p className="font-semibold text-[#29212b]">{cert.title}</p>
                      <p className="text-[#524656]">
                        {cert.issuer} {cert.issueDate ? `· ${cert.issueDate}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {education.length === 0 &&
              experience.length === 0 &&
              certifications.length === 0 && (
                <p className="text-xs text-[#524656]">
                  No education, experience, or certification records published yet.
                </p>
              )}
          </div>
        </div>
      </div>
    </section>
  );
}
