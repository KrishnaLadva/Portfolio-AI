import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PROFILE,
  MOODBOARD_PINS,
  PORTFOLIO_PROJECTS,
  type MoodboardPin,
} from './data/portfolioData';
import { BLOG_ARTICLES } from './data/blogData';
import type { PortfolioProject, ProfileData } from './types/portfolio';
import {
  buildBlogArticleHash,
  findArticleBySlug,
} from './utils/blogLogic';
import { toggleSavedPinId } from './utils/pinterestBoardLogic';
import { parseAppRoute, type AppViewRoute } from './utils/portfolioBuilderLogic';
import { useFirebase } from './contexts/FirebaseContext';
import { sanitizeBoardNote, sanitizeSavedPinIds } from './utils/firebaseSchema';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import PortfolioBoard from './components/PortfolioBoard';
import MoodboardStrip from './components/MoodboardStrip';
import CanvaCarouselSection from './components/CanvaCarouselSection';
import ProjectDetailModal from './components/ProjectDetailModal';
import AboutSection from './components/AboutSection';
import SkillsSection from './components/SkillsSection';
import CreativeExperienceSection from './components/CreativeExperienceSection';
import LearningJourneySection from './components/LearningJourneySection';
import RecentlyLearnedSection from './components/RecentlyLearnedSection';
import GitHubActivitySection from './components/GitHubActivitySection';
import AICreativeLab from './components/AICreativeLab';
import ProjectQuickPreviewModal from './components/ProjectQuickPreviewModal';
import BlogSection from './components/BlogSection';
import BlogArticleView from './components/BlogArticleView';
import ResumeSection from './components/ResumeSection';
import SocialFriendsSection from './components/SocialFriendsSection';
import ContactSection from './components/ContactSection';
import { SocialInlineLinks } from './components/SocialBrandIcons';
import AIAssistantDrawer from './components/AIAssistantDrawer';
import SavedBoardDrawer from './components/SavedBoardDrawer';
import AuthPortalView, { type AuthMode } from './components/AuthPortalView';
import DashboardView from './components/DashboardView';
import PublicPortfolioView from './components/PublicPortfolioView';

const PROFILE_STORAGE_KEY = 'krishna_ladva_profile_v3';
const SAVED_PINS_STORAGE_KEY = 'krishna_ladva_saved_pins_v1';
const BOARD_NOTE_STORAGE_KEY = 'krishna_ladva_board_note_v1';

export default function App() {
  const {
    authReady,
    user,
    isVerified,
    isAdmin,
    authLoading,
    signInWithGoogle,
    cloudBoard,
    saveUserBoardToCloud,
    publicConfigOverride,
    savePortfolioConfigToCloud,
    contactMessages,
  } = useFirebase();

  const [profile, setProfile] = useState<ProfileData>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ProfileData>;
        return {
          ...DEFAULT_PROFILE,
          ...parsed,
          dob: parsed.dob?.trim() ? parsed.dob : DEFAULT_PROFILE.dob,
          linkedinUrl: parsed.linkedinUrl?.trim() ? parsed.linkedinUrl : DEFAULT_PROFILE.linkedinUrl,
        };
      }
    } catch {
      // Fallback to default resume profile
    }
    return DEFAULT_PROFILE;
  });

  const [savedPinIds, setSavedPinIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(SAVED_PINS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return sanitizeSavedPinIds(parsed);
      }
    } catch {
      // Fallback to starter curated pins
    }
    return ['nextaura-ecommerce', 'mb-chai'];
  });

  const [boardNote, setBoardNote] = useState<string>(() => {
    try {
      return sanitizeBoardNote(localStorage.getItem(BOARD_NOTE_STORAGE_KEY) || '');
    } catch {
      return '';
    }
  });

  const [savedBoardOpen, setSavedBoardOpen] = useState(false);
  const [externalInspectedMoodPin, setExternalInspectedMoodPin] = useState<MoodboardPin | null>(
    null,
  );
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [quickPreviewProject, setQuickPreviewProject] = useState<PortfolioProject | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [currentHash, setCurrentHash] = useState<string>(() => window.location.hash || '');
  const [authRedirectNotice, setAuthRedirectNotice] = useState<string | null>(null);
  const pendingScrollIdRef = useRef<string | null>(null);
  const lastCloudSyncFingerprintRef = useRef<string>('');
  const noteSaveTimeoutRef = useRef<number | null>(null);

  const activeRoute: AppViewRoute = useMemo(() => {
    const parsed = parseAppRoute(currentHash);
    if (parsed.view === 'article') {
      return findArticleBySlug(BLOG_ARTICLES, parsed.slug) ? parsed : { view: 'showcase' };
    }
    return parsed;
  }, [currentHash]);

  const activeArticle =
    activeRoute.view === 'article' ? findArticleBySlug(BLOG_ARTICLES, activeRoute.slug) : null;

  const effectiveProfile = useMemo<ProfileData>(() => {
    if (!publicConfigOverride) return profile;
    const isStaleMarketingOverride =
      publicConfigOverride.heroHeadline === 'Creative content. Thoughtful marketing. Built for the web.' ||
      Boolean(publicConfigOverride.roleTitle?.includes('Digital Marketing Intern'));
    if (isStaleMarketingOverride) {
      return profile;
    }
    return {
      ...profile,
      ...publicConfigOverride,
    };
  }, [profile, publicConfigOverride]);

  const savedProjects = PORTFOLIO_PROJECTS.filter((p) => savedPinIds.includes(p.id));
  const savedMoodPins = MOODBOARD_PINS.filter((m) => savedPinIds.includes(m.id));
  const newInboxCount = isAdmin
    ? contactMessages.filter((item) => item.status === 'new').length
    : 0;

  // Protect #/dashboard route when signed out
  useEffect(() => {
    if (authReady && activeRoute.view === 'dashboard' && !user) {
      setAuthRedirectNotice('Please sign in or create an account to access your protected PortfolioAI dashboard.');
      window.location.hash = '#/login';
    }
  }, [authReady, activeRoute.view, user]);

  // Apply cloud user board once when loaded on sign-in
  useEffect(() => {
    if (!cloudBoard || !cloudBoard.loadedFromServer) return;
    const fingerprint = JSON.stringify({
      uid: cloudBoard.uid,
      pins: cloudBoard.savedPinIds,
      note: cloudBoard.boardNote,
    });
    lastCloudSyncFingerprintRef.current = fingerprint;
    setSavedPinIds(cloudBoard.savedPinIds);
    setBoardNote(cloudBoard.boardNote);
  }, [cloudBoard]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota issues
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_PINS_STORAGE_KEY, JSON.stringify(savedPinIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedPinIds]);

  useEffect(() => {
    try {
      localStorage.setItem(BOARD_NOTE_STORAGE_KEY, boardNote);
    } catch {
      // Ignore storage quota issues
    }
  }, [boardNote]);

  // Cleanup debounced note save timer on unmount
  useEffect(() => {
    return () => {
      if (noteSaveTimeoutRef.current !== null) {
        window.clearTimeout(noteSaveTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function handleHashChange() {
      const hash = window.location.hash;
      setCurrentHash(hash);
      const parsed = parseAppRoute(hash);
      if (parsed.view === 'showcase') {
        const targetId = hash.replace(/^#/, '');
        if (targetId) {
          pendingScrollIdRef.current = targetId;
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (activeRoute.view === 'showcase' && pendingScrollIdRef.current) {
      const targetId = pendingScrollIdRef.current;
      pendingScrollIdRef.current = null;
      window.requestAnimationFrame(() => {
        if (targetId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }, [activeRoute.view]);

  function navigateToHash(href: string) {
    setAuthRedirectNotice(null);
    if (window.location.hash !== href) {
      window.location.hash = href;
    }
    setCurrentHash(href);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenArticle(slug: string) {
    navigateToHash(buildBlogArticleHash(slug));
  }

  function handleNavigateSection(href: string) {
    if (
      href.startsWith('#/') ||
      href === '#login' ||
      href === '#signup' ||
      href === '#forgot-password' ||
      href === '#dashboard'
    ) {
      navigateToHash(href);
      return;
    }

    const targetId = href.replace(/^#/, '');
    if (activeRoute.view !== 'showcase') {
      pendingScrollIdRef.current = targetId;
      if (window.location.hash !== href) {
        window.location.hash = href;
      }
      setCurrentHash(href);
      return;
    }

    if (window.location.hash !== href) {
      window.location.hash = href;
    }
    setCurrentHash(href);
    if (targetId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleUpdateProfile(nextProfile: ProfileData) {
    setProfile(nextProfile);
    if (isAdmin) {
      void savePortfolioConfigToCloud(nextProfile).catch(() => undefined);
    }
  }

  function handleResetProfile() {
    setProfile(DEFAULT_PROFILE);
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (isAdmin) {
      void savePortfolioConfigToCloud(DEFAULT_PROFILE).catch(() => undefined);
    }
  }

  function persistBoardImmediate(nextPins: string[], nextNote: string) {
    if (!authReady || !isVerified || !user) return;
    const cleanPins = sanitizeSavedPinIds(nextPins);
    const cleanNote = sanitizeBoardNote(nextNote);
    const fingerprint = JSON.stringify({ uid: user.uid, pins: cleanPins, note: cleanNote });
    if (fingerprint === lastCloudSyncFingerprintRef.current) return;
    lastCloudSyncFingerprintRef.current = fingerprint;
    void saveUserBoardToCloud(cleanPins, cleanNote).catch(() => undefined);
  }

  function handleToggleSavePin(pinId: string) {
    setSavedPinIds((prev) => {
      const nextPins = sanitizeSavedPinIds(toggleSavedPinId(prev, pinId));
      persistBoardImmediate(nextPins, boardNote);
      return nextPins;
    });
  }

  function handleClearBoard() {
    setSavedPinIds([]);
    persistBoardImmediate([], boardNote);
  }

  function handleUpdateBoardNote(nextRawNote: string) {
    const cleanNote = sanitizeBoardNote(nextRawNote);
    setBoardNote(cleanNote);

    if (!authReady || !isVerified || !user) return;
    if (noteSaveTimeoutRef.current !== null) {
      window.clearTimeout(noteSaveTimeoutRef.current);
    }
    const uid = user.uid;
    const currentPins = savedPinIds;
    noteSaveTimeoutRef.current = window.setTimeout(() => {
      const fingerprint = JSON.stringify({ uid, pins: currentPins, note: cleanNote });
      if (fingerprint === lastCloudSyncFingerprintRef.current) return;
      lastCloudSyncFingerprintRef.current = fingerprint;
      void saveUserBoardToCloud(currentPins, cleanNote).catch(() => undefined);
    }, 1200);
  }

  return (
    <div className="min-h-screen bg-[#fffaf0] text-[#29212b]">
      <Navbar
        brandName={effectiveProfile.name}
        isArticleView={activeRoute.view === 'article'}
        isAuthenticated={Boolean(user)}
        isAdmin={isAdmin}
        unreadInboxCount={newInboxCount}
        activeHash={currentHash}
        onNavigateSection={handleNavigateSection}
      />

      <main>
        {activeRoute.view === 'auth' ? (
          <AuthPortalView
            mode={activeRoute.mode}
            redirectNotice={authRedirectNotice}
            onChangeMode={(nextMode: AuthMode) => navigateToHash(`#/${nextMode}`)}
            onSuccessRedirect={() => navigateToHash('#/dashboard')}
            onBackToShowcase={() => handleNavigateSection('#top')}
          />
        ) : activeRoute.view === 'dashboard' ? (
          <DashboardView
            legacyProfile={effectiveProfile}
            onOpenPublicPreview={(slugOrId) => navigateToHash(`#/u/${slugOrId}`)}
            onBackToShowcase={() => handleNavigateSection('#top')}
            onRequireAuth={() => {
              setAuthRedirectNotice(
                'Please sign in or create an account to access your protected PortfolioAI dashboard.',
              );
              navigateToHash('#/login');
            }}
          />
        ) : activeRoute.view === 'public-portfolio' ? (
          <PublicPortfolioView
            slugOrId={activeRoute.slugOrId}
            onBackToShowcase={() => handleNavigateSection('#top')}
            onOpenDashboard={() => navigateToHash('#/dashboard')}
          />
        ) : activeArticle ? (
          <BlogArticleView
            article={activeArticle}
            onBackToBlog={() => handleNavigateSection('#blog')}
          />
        ) : (
          <>
            <HeroSection
              profile={effectiveProfile}
              onOpenAssistant={() => setAssistantOpen(true)}
              savedCount={savedProjects.length + savedMoodPins.length}
              onOpenSavedBoard={() => setSavedBoardOpen(true)}
              authReady={authReady}
              userDisplayName={user?.displayName || user?.email || null}
              isAdmin={isAdmin}
              newInboxCount={newInboxCount}
              authLoading={authLoading}
              onSignInWithGoogle={() => void signInWithGoogle()}
              onOpenAuth={() => navigateToHash('#/login')}
              onOpenDashboard={() => navigateToHash('#/dashboard')}
              onOpenInbox={() => handleNavigateSection('#contact-inbox')}
            />

            <PortfolioBoard
              projects={PORTFOLIO_PROJECTS}
              savedPinIds={savedPinIds}
              onToggleSavePin={handleToggleSavePin}
              onOpenSavedBoard={() => setSavedBoardOpen(true)}
              onSelectProject={(project) => setSelectedProject(project)}
              onQuickPreview={(project) => setQuickPreviewProject(project)}
            />

            <MoodboardStrip
              savedPinIds={savedPinIds}
              onToggleSavePin={handleToggleSavePin}
              onOpenSavedBoard={() => setSavedBoardOpen(true)}
              externalInspectedPin={externalInspectedMoodPin}
              onCloseExternalInspect={() => setExternalInspectedMoodPin(null)}
            />

            <CanvaCarouselSection
              profile={effectiveProfile}
              projects={PORTFOLIO_PROJECTS}
              onSelectProject={(project) => setSelectedProject(project)}
            />

            <AboutSection
              profile={effectiveProfile}
              isCloudAdmin={isAdmin}
              onUpdateProfile={handleUpdateProfile}
              onResetProfile={handleResetProfile}
            />

            <SkillsSection profile={effectiveProfile} />

            <CreativeExperienceSection
              projects={PORTFOLIO_PROJECTS}
              savedPinIds={savedPinIds}
              onToggleSavePin={handleToggleSavePin}
              onSelectProject={(project) => setSelectedProject(project)}
              onQuickPreview={(project) => setQuickPreviewProject(project)}
            />

            <LearningJourneySection />

            <RecentlyLearnedSection />

            <GitHubActivitySection />

            <AICreativeLab
              profile={effectiveProfile}
              projects={PORTFOLIO_PROJECTS}
              onSelectProject={(project) => setSelectedProject(project)}
            />

            <BlogSection
              articles={BLOG_ARTICLES}
              onOpenArticle={handleOpenArticle}
            />

            <ResumeSection profile={effectiveProfile} />

            <SocialFriendsSection linkedinUrlOverride={effectiveProfile.linkedinUrl} />

            <ContactSection profile={effectiveProfile} />
          </>
        )}
      </main>

      <footer className="border-t border-[#29212b] bg-[#fffaf0] pt-8 pb-20 sm:py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 text-xs text-[#524656] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="font-medium text-[#29212b]">
            © {new Date().getFullYear()} {effectiveProfile.name} · Powered by PortfolioAI ·{' '}
            {effectiveProfile.location}
          </p>
          <div className="flex flex-wrap items-center gap-5 sm:pr-44 lg:pr-48">
            <a
              href="#portfolio"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('#portfolio');
              }}
              className="hover:text-[#7e2853] transition-colors"
            >
              Projects
            </a>
            <a
              href={user ? '#/dashboard' : '#/login'}
              onClick={(e) => {
                e.preventDefault();
                navigateToHash(user ? '#/dashboard' : '#/login');
              }}
              className="font-semibold text-[#7e2853] hover:underline transition-colors"
            >
              {user ? 'PortfolioAI Dashboard' : 'Build Your Portfolio'}
            </a>
            <a
              href="#blog"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('#blog');
              }}
              className="hover:text-[#7e2853] transition-colors"
            >
              Blog
            </a>
            <a
              href="#resume"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('#resume');
              }}
              className="hover:text-[#7e2853] transition-colors"
            >
              Resume
            </a>
            <a
              href={`mailto:${effectiveProfile.email}`}
              className="hover:text-[#7e2853] transition-colors"
            >
              {effectiveProfile.email}
            </a>
            <SocialInlineLinks
              variant="footer"
              linkedinUrlOverride={effectiveProfile.linkedinUrl}
            />
          </div>
        </div>
      </footer>

      <ProjectQuickPreviewModal
        project={quickPreviewProject}
        profile={effectiveProfile}
        onClose={() => setQuickPreviewProject(null)}
        onOpenFullCase={(project) => setSelectedProject(project)}
      />

      <ProjectDetailModal
        project={selectedProject}
        allProjects={PORTFOLIO_PROJECTS}
        profile={effectiveProfile}
        onUpdateProfile={handleUpdateProfile}
        onClose={() => setSelectedProject(null)}
        onSelectProject={(project) => setSelectedProject(project)}
      />

      <SavedBoardDrawer
        open={savedBoardOpen}
        onOpenChange={setSavedBoardOpen}
        savedProjects={savedProjects}
        savedMoodPins={savedMoodPins}
        boardNote={boardNote}
        onUpdateBoardNote={handleUpdateBoardNote}
        onToggleSavePin={handleToggleSavePin}
        onClearBoard={handleClearBoard}
        onSelectProject={(project) => setSelectedProject(project)}
        onInspectMoodPin={(pin) => {
          setExternalInspectedMoodPin(pin);
          document.getElementById('moodboard')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {(activeRoute.view === 'showcase' || activeRoute.view === 'article') && (
        <AIAssistantDrawer
          open={assistantOpen}
          onOpenChange={setAssistantOpen}
          profile={effectiveProfile}
          projects={PORTFOLIO_PROJECTS}
        />
      )}
    </div>
  );
}
