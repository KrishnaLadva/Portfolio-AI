import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  FolderPlus,
  Globe,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MailCheck,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import type { ProfileData } from '../types/portfolio';
import {
  FIRESTORE_BOUNDS,
  PORTFOLIO_THEME_ACCENTS,
  SKILL_PROFICIENCIES,
  type PortfolioThemeAccent,
  type ProjectDoc,
} from '../utils/firebaseSchema';
import { isEligibleForOwnerMigration } from '../utils/portfolioBuilderLogic';
import AutomationAnalyticsPanel from './AutomationAnalyticsPanel';

interface DashboardViewProps {
  legacyProfile: ProfileData;
  onOpenPublicPreview: (slugOrId: string) => void;
  onBackToShowcase: () => void;
  onRequireAuth: () => void;
}

type DashboardTab = 'profile' | 'projects' | 'skills' | 'preview' | 'settings' | 'analytics';

export default function DashboardView({
  legacyProfile,
  onOpenPublicPreview,
  onBackToShowcase,
  onRequireAuth,
}: DashboardViewProps) {
  const {
    authReady,
    user,
    isVerified,
    isAdmin,
    authLoading,
    authError,
    cloudBoard,
    workspace,
    logout,
    resendVerificationEmail,
    refreshVerificationStatus,
    sendPasswordReset,
    updateUserPortfolio,
    createUserProject,
    updateUserProject,
    deleteUserProject,
    createUserSkill,
    deleteUserSkill,
    createUserEducation,
    deleteUserEducation,
    createUserExperience,
    deleteUserExperience,
    createUserCertification,
    deleteUserCertification,
    migrateOwnerLegacyData,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<DashboardTab>('profile');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Profile Editor State
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    slug: '',
    roleTitle: '',
    headline: '',
    bio: '',
    location: '',
    publicContactEmail: '',
    websiteUrl: '',
    linkedinUrl: '',
    githubUrl: '',
    themeAccent: 'butter' as PortfolioThemeAccent,
    isPublic: false,
  });

  // Project Editor State
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState({
    title: '',
    category: 'Website Designs',
    summary: '',
    tagsInput: '',
    liveUrl: '',
    repoUrl: '',
    imageUrl: '',
    isPublic: true,
  });

  // Skill, Education, Experience, Certification quick-add forms
  const [skillForm, setSkillForm] = useState({
    name: '',
    category: 'Marketing & Growth',
    proficiency: 'Intermediate',
    context: '',
    isPublic: true,
  });

  const [eduForm, setEduForm] = useState({
    institution: '',
    degree: '',
    fieldOfStudy: '',
    startYear: '',
    endYear: '',
    notes: '',
    isPublic: true,
  });

  const [expForm, setExpForm] = useState({
    organization: '',
    roleTitle: '',
    period: '',
    description: '',
    isPublic: true,
  });

  const [certForm, setCertForm] = useState({
    title: '',
    issuer: '',
    issueDate: '',
    credentialUrl: '',
    isPublic: true,
  });

  useEffect(() => {
    if (authReady && !user) {
      onRequireAuth();
    }
  }, [authReady, user, onRequireAuth]);

  useEffect(() => {
    if (!workspace.portfolio) return;
    const p = workspace.portfolio;
    setProfileForm({
      displayName: p.displayName,
      slug: p.slug,
      roleTitle: p.roleTitle,
      headline: p.headline,
      bio: p.bio,
      location: p.location,
      publicContactEmail: p.publicContactEmail,
      websiteUrl: p.websiteUrl,
      linkedinUrl: p.linkedinUrl,
      githubUrl: p.githubUrl,
      themeAccent: p.themeAccent,
      isPublic: p.isPublic,
    });
  }, [workspace.portfolio]);

  function notifySuccess(msg: string) {
    setActionError(null);
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 4000);
  }

  if (!authReady || !user) {
    return (
      <section className="paper-dots-bg min-h-[calc(100vh-140px)] py-16">
        <div className="mx-auto max-w-[720px] px-4">
          <div className="paper-card bg-white p-8 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#7e2853]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[#29212b]">
              Checking your PortfolioAI session...
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Email verification gate for newly registered email/password accounts
  if (!isVerified) {
    return (
      <section className="paper-dots-bg min-h-[calc(100vh-140px)] py-14">
        <div className="mx-auto max-w-[680px] px-4">
          <div className="paper-card relative bg-white p-6 sm:p-8">
            <span
              aria-hidden="true"
              className="washi-strip pointer-events-none absolute -top-3 left-8 h-6 w-24 -rotate-2 rounded-xs"
            />
            <div className="flex items-start gap-3">
              <MailCheck className="mt-1 h-6 w-6 shrink-0 text-[#7e2853]" aria-hidden="true" />
              <div>
                <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                  almost there
                </p>
                <h1 className="font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl">
                  Verify Your Email Address
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#524656]">
                  Welcome, <strong>{user.displayName || user.email}</strong>! Before accessing
                  database editing and publishing features in PortfolioAI, please verify{' '}
                  <strong>{user.email}</strong> using the link we emailed you.
                </p>
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-[#29212b] bg-[#fff19e] px-4 py-3 text-xs font-semibold text-[#29212b]"
              >
                {feedback}
              </div>
            )}
            {(actionError || authError) && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#29212b] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]"
              >
                {actionError || authError}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  void refreshVerificationStatus().then((verifiedNow) => {
                    if (!verifiedNow) {
                      setActionError(
                        'Email is still showing unverified. Click the verification link in your inbox first, then try again.',
                      );
                    }
                  });
                }}
                className="paper-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>I&apos;ve Verified — Continue</span>
              </button>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  void resendVerificationEmail().then((ok) => {
                    if (ok) notifySuccess(`Verification link re-sent to ${user.email}.`);
                  });
                }}
                className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                <span>Resend Verification Email</span>
              </button>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#524656] hover:text-[#7e2853]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const displayName =
    workspace.portfolio?.displayName ||
    user.displayName ||
    (user.email ? user.email.split('@')[0] : 'Creator');

  const ownerMigrationEligible = isEligibleForOwnerMigration({
    isAdmin,
    emailVerified: isVerified,
  });
  const alreadyMigrated = Boolean(
    cloudBoard?.migratedOwnerPortfolio || workspace.portfolio?.migratedFromLegacy,
  );

  function formatDashboardError(err: unknown, fallback: string): string {
    if (!(err instanceof Error)) return fallback;
    const raw = err.message.trim();
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw) as { error?: unknown };
        if (typeof parsed.error === 'string' && parsed.error.trim()) {
          return parsed.error.trim();
        }
      } catch {
        // Fall through to raw message
      }
    }
    return raw || fallback;
  }

  async function handleSafeDelete(action: () => Promise<void>, successMessage: string) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      notifySuccess(successMessage);
    } catch (err) {
      setActionError(formatDashboardError(err, 'Unable to remove record right now.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setActionError(null);
    try {
      await updateUserPortfolio(profileForm);
      notifySuccess('Portfolio profile saved to Cloud Firestore.');
    } catch (err) {
      setActionError(formatDashboardError(err, 'Unable to save portfolio profile.'));
    } finally {
      setBusy(false);
    }
  }

  function startEditProject(proj: ProjectDoc) {
    setEditingProjectId(proj.id);
    setProjectForm({
      title: proj.title,
      category: proj.category,
      summary: proj.summary,
      tagsInput: proj.tags.join(', '),
      liveUrl: proj.liveUrl,
      repoUrl: proj.repoUrl,
      imageUrl: proj.imageUrl,
      isPublic: proj.isPublic,
    });
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    if (!projectForm.title.trim() || !projectForm.summary.trim()) {
      setActionError('Project title and summary are required.');
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      const tags = projectForm.tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const payload = {
        title: projectForm.title,
        category: projectForm.category,
        summary: projectForm.summary,
        tags,
        liveUrl: projectForm.liveUrl,
        repoUrl: projectForm.repoUrl,
        imageUrl: projectForm.imageUrl,
        isPublic: projectForm.isPublic,
      };
      if (editingProjectId) {
        await updateUserProject(editingProjectId, payload);
        notifySuccess('Project updated in Firestore.');
      } else {
        await createUserProject(payload);
        notifySuccess('Project added to your portfolio.');
      }
      setEditingProjectId(null);
      setProjectForm({
        title: '',
        category: 'Website Designs',
        summary: '',
        tagsInput: '',
        liveUrl: '',
        repoUrl: '',
        imageUrl: '',
        isPublic: true,
      });
    } catch (err) {
      setActionError(formatDashboardError(err, 'Unable to save project.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!skillForm.name.trim()) {
      setActionError('Skill name is required.');
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await createUserSkill(skillForm);
      setSkillForm({
        name: '',
        category: 'Marketing & Growth',
        proficiency: 'Intermediate',
        context: '',
        isPublic: true,
      });
      notifySuccess('Skill saved to Firestore.');
    } catch (err) {
      setActionError(formatDashboardError(err, 'Unable to add skill.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleAddEducation(e: React.FormEvent) {
    e.preventDefault();
    if (!eduForm.institution.trim() || !eduForm.degree.trim()) {
      setActionError('Institution and degree are required.');
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await createUserEducation(eduForm);
      setEduForm({
        institution: '',
        degree: '',
        fieldOfStudy: '',
        startYear: '',
        endYear: '',
        notes: '',
        isPublic: true,
      });
      notifySuccess('Education record added.');
    } catch (err) {
      setActionError(formatDashboardError(err, 'Unable to save education.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleAddExperience(e: React.FormEvent) {
    e.preventDefault();
    if (!expForm.organization.trim() || !expForm.roleTitle.trim()) {
      setActionError('Organization and role title are required.');
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await createUserExperience(expForm);
      setExpForm({
        organization: '',
        roleTitle: '',
        period: '',
        description: '',
        isPublic: true,
      });
      notifySuccess('Experience entry added.');
    } catch (err) {
      setActionError(formatDashboardError(err, 'Unable to save experience.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleAddCertification(e: React.FormEvent) {
    e.preventDefault();
    if (!certForm.title.trim() || !certForm.issuer.trim()) {
      setActionError('Certification title and issuer are required.');
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await createUserCertification(certForm);
      setCertForm({
        title: '',
        issuer: '',
        issueDate: '',
        credentialUrl: '',
        isPublic: true,
      });
      notifySuccess('Certification saved.');
    } catch (err) {
      setActionError(formatDashboardError(err, 'Unable to save certification.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleRunOwnerMigration() {
    setBusy(true);
    setActionError(null);
    try {
      const result = await migrateOwnerLegacyData(legacyProfile);
      notifySuccess(
        `Migration complete: ${result.migratedProjects} projects and ${result.migratedSkills} skills imported safely to Firestore.`,
      );
    } catch (err) {
      setActionError(formatDashboardError(err, 'Migration failed.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="dashboard-heading"
      className="paper-dots-bg min-h-[calc(100vh-140px)] py-10 sm:py-14"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToShowcase}
            className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Public Showcase</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            {workspace.portfolio && (
              <button
                type="button"
                onClick={() => onOpenPublicPreview(workspace.portfolio!.slug || user.uid)}
                className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
              >
                <Eye className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                <span>Open Portfolio Preview</span>
              </button>
            )}
            <button
              type="button"
              disabled={authLoading}
              onClick={() => void logout()}
              className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Welcome Header Banner */}
        <div className="paper-card relative mt-6 bg-[#fff19e] p-6 sm:p-8">
          <span
            aria-hidden="true"
            className="washi-strip pointer-events-none absolute -top-3 left-10 h-6 w-24 -rotate-2 rounded-xs"
          />
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                portfolioai workspace
              </p>
              <h1
                id="dashboard-heading"
                className="font-editorial text-2xl font-semibold text-[#29212b] sm:text-3xl"
              >
                Welcome, {displayName}
              </h1>
              <p className="mt-1 text-xs text-[#524656] sm:text-sm">
                Signed in as <strong>{user.email}</strong> · Visibility:{' '}
                <strong>{profileForm.isPublic ? 'Public Portfolio' : 'Private Draft'}</strong>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[#29212b] bg-white px-4 py-2.5 shadow-[2px_2px_0_#29212b]">
                <p className="font-mono text-lg font-bold text-[#29212b] tabular-nums">
                  {workspace.projects.length}
                </p>
                <p className="text-[11px] font-semibold text-[#524656]">Projects</p>
              </div>
              <div className="rounded-xl border border-[#29212b] bg-white px-4 py-2.5 shadow-[2px_2px_0_#29212b]">
                <p className="font-mono text-lg font-bold text-[#29212b] tabular-nums">
                  {workspace.skills.length}
                </p>
                <p className="text-[11px] font-semibold text-[#524656]">Skills</p>
              </div>
              <div className="rounded-xl border border-[#29212b] bg-white px-4 py-2.5 shadow-[2px_2px_0_#29212b]">
                <p className="font-mono text-lg font-bold text-[#29212b] tabular-nums">
                  {workspace.education.length +
                    workspace.experience.length +
                    workspace.certifications.length}
                </p>
                <p className="text-[11px] font-semibold text-[#524656]">Credentials</p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="mt-6 flex flex-wrap gap-2.5"
        >
          {(
            [
              { id: 'profile', label: 'Profile & Edit', icon: UserIcon },
              { id: 'projects', label: 'My Projects', icon: FolderPlus },
              { id: 'skills', label: 'My Skills & Resume', icon: Sparkles },
              { id: 'preview', label: 'Portfolio Preview', icon: Eye },
              { id: 'settings', label: 'Account Settings', icon: Settings },
              ...(isAdmin
                ? ([{ id: 'analytics', label: 'Automation Analytics', icon: BarChart3 }] as const)
                : []),
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg border border-[#29212b] px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'bg-[#29212b] text-[#fffaf0] shadow-[3px_3px_0_#7e2853]'
                    : 'bg-white text-[#29212b] hover:bg-[#f6b7cb]/45'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-xl border border-[#29212b] bg-[#fff19e] px-4 py-3 text-xs font-semibold text-[#29212b]"
          >
            <CheckCircle2 className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#29212b] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]"
          >
            {actionError}
          </div>
        )}

        {workspace.loading ? (
          <div className="paper-card mt-6 bg-white p-10 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#7e2853]" aria-hidden="true" />
            <p className="mt-2 text-sm text-[#524656]">Loading your Firestore workspace...</p>
          </div>
        ) : (
          <div className="mt-6">
            {/* TAB 1: PROFILE INFO & EDIT PROFILE */}
            {activeTab === 'profile' && (
              <form
                onSubmit={(e) => void handleSaveProfile(e)}
                className="paper-card bg-white p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#29212b]/15 pb-4">
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-[#29212b]">
                      Profile Information
                    </h2>
                    <p className="mt-1 text-xs text-[#524656]">
                      Customize how your PortfolioAI header, bio, and links appear when published.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#29212b] bg-[#fffaf0] px-3.5 py-2 text-xs font-semibold text-[#29212b]">
                    <input
                      type="checkbox"
                      checked={profileForm.isPublic}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, isPublic: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#7e2853]"
                    />
                    {profileForm.isPublic ? (
                      <span className="inline-flex items-center gap-1 text-[#15803D]">
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" /> Publicly Visible
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#524656]">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Private Draft
                      </span>
                    )}
                  </label>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="dash-display-name"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Display Name
                    </label>
                    <input
                      id="dash-display-name"
                      type="text"
                      required
                      maxLength={FIRESTORE_BOUNDS.displayNameMax}
                      value={profileForm.displayName}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, displayName: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dash-slug"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Public Portfolio Handle / Slug
                    </label>
                    <input
                      id="dash-slug"
                      type="text"
                      required
                      maxLength={FIRESTORE_BOUNDS.slugMax}
                      value={profileForm.slug}
                      onChange={(e) => setProfileForm({ ...profileForm, slug: e.target.value })}
                      placeholder="your-name"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dash-role-title"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Role / Title
                    </label>
                    <input
                      id="dash-role-title"
                      type="text"
                      maxLength={FIRESTORE_BOUNDS.roleTitleMax}
                      value={profileForm.roleTitle}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, roleTitle: e.target.value })
                      }
                      placeholder="e.g. UX Designer · Content Strategist"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dash-location"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Location
                    </label>
                    <input
                      id="dash-location"
                      type="text"
                      maxLength={FIRESTORE_BOUNDS.locationMax}
                      value={profileForm.location}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, location: e.target.value })
                      }
                      placeholder="City, Country"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="dash-headline"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Hero Headline
                    </label>
                    <input
                      id="dash-headline"
                      type="text"
                      maxLength={FIRESTORE_BOUNDS.headlineMax}
                      value={profileForm.headline}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, headline: e.target.value })
                      }
                      placeholder="A short creative statement about your work..."
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="dash-bio"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      About Bio
                    </label>
                    <textarea
                      id="dash-bio"
                      rows={4}
                      maxLength={FIRESTORE_BOUNDS.bioMax}
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      placeholder="Write a concise introduction highlighting your background and focus areas..."
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dash-public-email"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Public Contact Email (optional)
                    </label>
                    <input
                      id="dash-public-email"
                      type="email"
                      maxLength={FIRESTORE_BOUNDS.emailMax}
                      value={profileForm.publicContactEmail}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, publicContactEmail: e.target.value })
                      }
                      placeholder="hello@yourdomain.com"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dash-accent"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Scrapbook Accent Color
                    </label>
                    <select
                      id="dash-accent"
                      value={profileForm.themeAccent}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          themeAccent: e.target.value as PortfolioThemeAccent,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm capitalize"
                    >
                      {PORTFOLIO_THEME_ACCENTS.map((accent) => (
                        <option key={accent} value={accent}>
                          {accent}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="dash-website"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      Website URL
                    </label>
                    <input
                      id="dash-website"
                      type="url"
                      maxLength={FIRESTORE_BOUNDS.urlMax}
                      value={profileForm.websiteUrl}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, websiteUrl: e.target.value })
                      }
                      placeholder="https://yoursite.com"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dash-linkedin"
                      className="block text-xs font-semibold text-[#29212b]"
                    >
                      LinkedIn URL
                    </label>
                    <input
                      id="dash-linkedin"
                      type="url"
                      maxLength={FIRESTORE_BOUNDS.urlMax}
                      value={profileForm.linkedinUrl}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, linkedinUrl: e.target.value })
                      }
                      placeholder="https://linkedin.com/in/username"
                      className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end border-t border-[#29212b]/15 pt-5">
                  <button
                    type="submit"
                    disabled={busy}
                    className="paper-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Save Profile Information</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: MY PROJECTS */}
            {activeTab === 'projects' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <form
                  onSubmit={(e) => void handleSaveProject(e)}
                  className="paper-card bg-white p-6 lg:col-span-5"
                >
                  <h2 className="font-editorial text-xl font-semibold text-[#29212b]">
                    {editingProjectId ? 'Edit Project Pin' : 'Add New Project'}
                  </h2>
                  <div className="mt-4 space-y-4">
                    <div>
                      <label
                        htmlFor="proj-title"
                        className="block text-xs font-semibold text-[#29212b]"
                      >
                        Project Title
                      </label>
                      <input
                        id="proj-title"
                        type="text"
                        required
                        maxLength={FIRESTORE_BOUNDS.projectTitleMax}
                        value={projectForm.title}
                        onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                        placeholder="Social Launch Campaign"
                        className="mt-1 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="proj-category"
                        className="block text-xs font-semibold text-[#29212b]"
                      >
                        Category
                      </label>
                      <input
                        id="proj-category"
                        type="text"
                        required
                        maxLength={FIRESTORE_BOUNDS.categoryMax}
                        value={projectForm.category}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, category: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="proj-summary"
                        className="block text-xs font-semibold text-[#29212b]"
                      >
                        Summary
                      </label>
                      <textarea
                        id="proj-summary"
                        rows={3}
                        required
                        maxLength={FIRESTORE_BOUNDS.projectSummaryMax}
                        value={projectForm.summary}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, summary: e.target.value })
                        }
                        placeholder="What problem did you solve and what did you build?"
                        className="mt-1 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="proj-tags"
                        className="block text-xs font-semibold text-[#29212b]"
                      >
                        Tags (comma-separated, max 10)
                      </label>
                      <input
                        id="proj-tags"
                        type="text"
                        value={projectForm.tagsInput}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, tagsInput: e.target.value })
                        }
                        placeholder="Canva, React, SEO"
                        className="mt-1 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="proj-live"
                          className="block text-xs font-semibold text-[#29212b]"
                        >
                          Live URL
                        </label>
                        <input
                          id="proj-live"
                          type="url"
                          maxLength={FIRESTORE_BOUNDS.urlMax}
                          value={projectForm.liveUrl}
                          onChange={(e) =>
                            setProjectForm({ ...projectForm, liveUrl: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="proj-repo"
                          className="block text-xs font-semibold text-[#29212b]"
                        >
                          Repo / Case URL
                        </label>
                        <input
                          id="proj-repo"
                          type="url"
                          maxLength={FIRESTORE_BOUNDS.urlMax}
                          value={projectForm.repoUrl}
                          onChange={(e) =>
                            setProjectForm({ ...projectForm, repoUrl: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#29212b]">
                      <input
                        type="checkbox"
                        checked={projectForm.isPublic}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, isPublic: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#7e2853]"
                      />
                      <span>Include in Public Portfolio Preview</span>
                    </label>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="paper-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-60"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{editingProjectId ? 'Update Project' : 'Save Project'}</span>
                      </button>
                      {editingProjectId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProjectId(null);
                            setProjectForm({
                              title: '',
                              category: 'Website Designs',
                              summary: '',
                              tagsInput: '',
                              liveUrl: '',
                              repoUrl: '',
                              imageUrl: '',
                              isPublic: true,
                            });
                          }}
                          className="paper-btn-secondary px-4 py-2 text-xs font-semibold"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </div>
                </form>

                <div className="lg:col-span-7">
                  <div className="paper-card bg-white p-6">
                    <h2 className="font-editorial text-xl font-semibold text-[#29212b]">
                      My Projects ({workspace.projects.length})
                    </h2>
                    {workspace.projects.length === 0 ? (
                      <div className="mt-4 rounded-xl border border-dashed border-[#29212b]/40 bg-[#fffaf0] p-8 text-center">
                        <p className="font-editorial text-lg font-semibold text-[#29212b]">
                          Your portfolio has no projects yet
                        </p>
                        <p className="mt-1 text-xs text-[#524656]">
                          Add your own projects using the form on the left. New accounts always
                          begin clean without pre-filled personal templates.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {workspace.projects.map((proj) => (
                          <article
                            key={proj.id}
                            className="paper-card-soft bg-[#fffaf0] p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7e2853]">
                                  {proj.category} · {proj.isPublic ? 'Public' : 'Private'}
                                </span>
                                <h3 className="font-editorial text-lg font-semibold text-[#29212b]">
                                  {proj.title}
                                </h3>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditProject(proj)}
                                  className="inline-flex items-center gap-1 rounded border border-[#29212b] bg-white px-2.5 py-1 text-xs font-semibold hover:bg-[#fff19e]"
                                >
                                  <Pencil className="h-3 w-3" aria-hidden="true" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleSafeDelete(
                                      () => deleteUserProject(proj.id),
                                      'Project removed from Firestore.',
                                    )
                                  }
                                  aria-label={`Delete project ${proj.title}`}
                                  className="inline-flex items-center gap-1 rounded border border-[#29212b] bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-50"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-[#524656]">
                              {proj.summary}
                            </p>
                            {proj.tags.length > 0 && (
                              <p className="mt-2 font-mono text-[11px] text-[#29212b]">
                                {proj.tags.join(' · ')}
                              </p>
                            )}
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: MY SKILLS, EDUCATION, EXPERIENCE & CERTIFICATIONS */}
            {activeTab === 'skills' && (
              <div className="space-y-8">
                {/* Skills */}
                <div className="paper-card bg-white p-6">
                  <h2 className="font-editorial text-xl font-semibold text-[#29212b]">
                    My Skills ({workspace.skills.length})
                  </h2>
                  <form
                    onSubmit={(e) => void handleAddSkill(e)}
                    className="mt-4 grid grid-cols-1 gap-3 border-b border-[#29212b]/15 pb-5 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      required
                      maxLength={FIRESTORE_BOUNDS.skillNameMax}
                      value={skillForm.name}
                      onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                      placeholder="Skill name (e.g. SEO Audits)"
                      aria-label="Skill name"
                      className="rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm sm:col-span-4"
                    />
                    <input
                      type="text"
                      required
                      maxLength={FIRESTORE_BOUNDS.categoryMax}
                      value={skillForm.category}
                      onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
                      placeholder="Category"
                      aria-label="Skill category"
                      className="rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm sm:col-span-3"
                    />
                    <select
                      value={skillForm.proficiency}
                      onChange={(e) => setSkillForm({ ...skillForm, proficiency: e.target.value })}
                      aria-label="Skill proficiency"
                      className="rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-sm sm:col-span-3"
                    >
                      {SKILL_PROFICIENCIES.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={busy}
                      className="paper-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold sm:col-span-2"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Skill</span>
                    </button>
                  </form>

                  {workspace.skills.length === 0 ? (
                    <p className="mt-4 text-xs text-[#524656]">No skills added yet.</p>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {workspace.skills.map((sk) => (
                        <div
                          key={sk.id}
                          className="paper-card-soft flex items-start justify-between gap-2 bg-[#fffaf0] p-3.5"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#29212b]">{sk.name}</p>
                            <p className="text-[11px] text-[#524656]">
                              {sk.category} · {sk.proficiency}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleSafeDelete(
                                () => deleteUserSkill(sk.id),
                                'Skill removed from Firestore.',
                              )
                            }
                            aria-label={`Remove skill ${sk.name}`}
                            className="rounded p-1 text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Education, Experience, Certifications */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  {/* Education */}
                  <div className="paper-card bg-white p-5">
                    <h3 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#29212b]">
                      <GraduationCap className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                      <span>Education ({workspace.education.length})</span>
                    </h3>
                    <form onSubmit={(e) => void handleAddEducation(e)} className="mt-3 space-y-2.5">
                      <input
                        type="text"
                        required
                        value={eduForm.institution}
                        onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                        placeholder="Institution name"
                        aria-label="Institution name"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={eduForm.degree}
                        onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                        placeholder="Degree (e.g. BCA)"
                        aria-label="Degree"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={eduForm.startYear}
                          onChange={(e) => setEduForm({ ...eduForm, startYear: e.target.value })}
                          placeholder="Start year"
                          aria-label="Start year"
                          className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          value={eduForm.endYear}
                          onChange={(e) => setEduForm({ ...eduForm, endYear: e.target.value })}
                          placeholder="End year"
                          aria-label="End year"
                          className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="paper-btn-secondary w-full py-2 text-xs font-semibold"
                      >
                        Add Education
                      </button>
                    </form>
                    <div className="mt-4 space-y-2">
                      {workspace.education.map((edu) => (
                        <div
                          key={edu.id}
                          className="flex items-start justify-between rounded-lg border border-[#29212b]/20 bg-[#fffaf0] p-2.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#29212b]">{edu.degree}</p>
                            <p className="text-[#524656]">
                              {edu.institution} ({edu.startYear || '—'}–{edu.endYear || '—'})
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleSafeDelete(
                                () => deleteUserEducation(edu.id),
                                'Education entry removed.',
                              )
                            }
                            aria-label={`Delete education ${edu.degree}`}
                            className="text-[#991B1B] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Experience */}
                  <div className="paper-card bg-white p-5">
                    <h3 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#29212b]">
                      <Briefcase className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                      <span>Experience ({workspace.experience.length})</span>
                    </h3>
                    <form onSubmit={(e) => void handleAddExperience(e)} className="mt-3 space-y-2.5">
                      <input
                        type="text"
                        required
                        value={expForm.organization}
                        onChange={(e) => setExpForm({ ...expForm, organization: e.target.value })}
                        placeholder="Organization"
                        aria-label="Organization"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={expForm.roleTitle}
                        onChange={(e) => setExpForm({ ...expForm, roleTitle: e.target.value })}
                        placeholder="Role title"
                        aria-label="Experience role title"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={expForm.period}
                        onChange={(e) => setExpForm({ ...expForm, period: e.target.value })}
                        placeholder="Period (e.g. Summer 2025)"
                        aria-label="Period"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="paper-btn-secondary w-full py-2 text-xs font-semibold"
                      >
                        Add Experience
                      </button>
                    </form>
                    <div className="mt-4 space-y-2">
                      {workspace.experience.map((exp) => (
                        <div
                          key={exp.id}
                          className="flex items-start justify-between rounded-lg border border-[#29212b]/20 bg-[#fffaf0] p-2.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#29212b]">{exp.roleTitle}</p>
                            <p className="text-[#524656]">
                              {exp.organization} {exp.period ? `· ${exp.period}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleSafeDelete(
                                () => deleteUserExperience(exp.id),
                                'Experience entry removed.',
                              )
                            }
                            aria-label={`Delete experience ${exp.roleTitle}`}
                            className="text-[#991B1B] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Certifications */}
                  <div className="paper-card bg-white p-5">
                    <h3 className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#29212b]">
                      <Award className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                      <span>Certifications ({workspace.certifications.length})</span>
                    </h3>
                    <form
                      onSubmit={(e) => void handleAddCertification(e)}
                      className="mt-3 space-y-2.5"
                    >
                      <input
                        type="text"
                        required
                        value={certForm.title}
                        onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                        placeholder="Certification title"
                        aria-label="Certification title"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={certForm.issuer}
                        onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                        placeholder="Issuer (e.g. Google)"
                        aria-label="Certification issuer"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={certForm.issueDate}
                        onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })}
                        placeholder="Issue date (e.g. 2025)"
                        aria-label="Issue date"
                        className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="paper-btn-secondary w-full py-2 text-xs font-semibold"
                      >
                        Add Certification
                      </button>
                    </form>
                    <div className="mt-4 space-y-2">
                      {workspace.certifications.map((cert) => (
                        <div
                          key={cert.id}
                          className="flex items-start justify-between rounded-lg border border-[#29212b]/20 bg-[#fffaf0] p-2.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#29212b]">{cert.title}</p>
                            <p className="text-[#524656]">
                              {cert.issuer} {cert.issueDate ? `· ${cert.issueDate}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleSafeDelete(
                                () => deleteUserCertification(cert.id),
                                'Certification removed.',
                              )
                            }
                            aria-label={`Delete certification ${cert.title}`}
                            className="text-[#991B1B] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: PORTFOLIO PREVIEW */}
            {activeTab === 'preview' && (
              <div className="paper-card bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#29212b]/15 pb-4">
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-[#29212b]">
                      Portfolio Preview
                    </h2>
                    <p className="mt-1 text-xs text-[#524656]">
                      Previewing your isolated PortfolioAI record (`#/u/
                      {workspace.portfolio?.slug || user.uid}`).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPublicPreview(workspace.portfolio?.slug || user.uid)
                    }
                    className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Standalone Preview Page</span>
                  </button>
                </div>

                <div className="mt-6 rounded-2xl border border-[#29212b] bg-[#fffaf0] p-6">
                  <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
                    {profileForm.roleTitle || 'Creator Role Pending'}
                  </p>
                  <h3 className="mt-1 font-editorial text-3xl font-semibold text-[#29212b]">
                    {profileForm.displayName || displayName}
                  </h3>
                  <p className="mt-2 text-base font-medium text-[#29212b]">
                    {profileForm.headline || 'Add a hero headline in Profile & Edit.'}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#524656]">
                    {profileForm.bio || 'Your bio will appear here once added.'}
                  </p>

                  <div className="mt-6 border-t border-[#29212b]/15 pt-5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                      Projects ({workspace.projects.length})
                    </h4>
                    {workspace.projects.length === 0 ? (
                      <p className="mt-2 text-xs text-[#524656]">No projects added yet.</p>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {workspace.projects.map((p) => (
                          <div key={p.id} className="paper-card-soft bg-white p-4">
                            <p className="text-[11px] font-semibold text-[#7e2853]">{p.category}</p>
                            <p className="font-editorial text-lg font-semibold text-[#29212b]">
                              {p.title}
                            </p>
                            <p className="mt-1 text-xs text-[#524656]">{p.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: ACCOUNT SETTINGS & SAFE OWNER MIGRATION */}
            {activeTab === 'settings' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="paper-card bg-white p-6 lg:col-span-7">
                  <h2 className="font-editorial text-2xl font-semibold text-[#29212b]">
                    Account Settings
                  </h2>
                  <dl className="mt-5 space-y-4 text-sm">
                    <div className="flex flex-wrap justify-between gap-2 border-b border-[#29212b]/10 pb-3">
                      <dt className="font-semibold text-[#524656]">Email</dt>
                      <dd className="font-medium text-[#29212b]">{user.email}</dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 border-b border-[#29212b]/10 pb-3">
                      <dt className="font-semibold text-[#524656]">Email Verification</dt>
                      <dd className="font-semibold text-[#15803D]">Verified</dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 border-b border-[#29212b]/10 pb-3">
                      <dt className="font-semibold text-[#524656]">Firebase UID</dt>
                      <dd className="font-mono text-xs text-[#29212b]">{user.uid}</dd>
                    </div>
                  </dl>

                  <div className="mt-6 flex flex-wrap gap-3">
                    {user.email && (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => {
                          void sendPasswordReset(user.email!).then((sent) => {
                            if (sent) {
                              notifySuccess(`Password reset email sent to ${user.email}.`);
                            }
                          });
                        }}
                        className="paper-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                        <span>Send Password Reset Email</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={() => void logout()}
                      className="paper-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>

                {ownerMigrationEligible && (
                  <div className="paper-card bg-[#ded5ff] p-6 lg:col-span-5">
                    <div className="flex items-start gap-3">
                      <Database className="mt-1 h-5 w-5 shrink-0 text-[#7e2853]" aria-hidden="true" />
                      <div>
                        <h3 className="font-editorial text-xl font-semibold text-[#29212b]">
                          Verified Owner Migration
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#29212b]">
                          One-time safe import of Krishna Ladva&apos;s existing localStorage profile,
                          portfolio projects, resume skills, and education into your Firestore
                          collections. Never runs for other users.
                        </p>
                      </div>
                    </div>

                    <div className="mt-5">
                      {alreadyMigrated ? (
                        <div className="rounded-xl border border-[#29212b] bg-[#fff19e] px-4 py-3 text-xs font-semibold text-[#29212b]">
                          Legacy Krishna Ladva portfolio data has already been safely migrated to
                          Firestore.
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRunOwnerMigration()}
                          className="paper-btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold disabled:opacity-60"
                        >
                          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                          <span>Migrate Krishna&apos;s Existing Portfolio to Firestore</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'analytics' && isAdmin && <AutomationAnalyticsPanel />}
          </div>
        )}
      </div>
    </section>
  );
}
