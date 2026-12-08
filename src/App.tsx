import { useEffect, useRef, useState } from 'react';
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
  parseBlogSlugFromHash,
} from './utils/blogLogic';
import { toggleSavedPinId } from './utils/pinterestBoardLogic';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import PortfolioBoard from './components/PortfolioBoard';
import MoodboardStrip from './components/MoodboardStrip';
import CanvaCarouselSection from './components/CanvaCarouselSection';
import ProjectDetailModal from './components/ProjectDetailModal';
import AboutSection from './components/AboutSection';
import SkillsSection from './components/SkillsSection';
import AICreativeLab from './components/AICreativeLab';
import BlogSection from './components/BlogSection';
import BlogArticleView from './components/BlogArticleView';
import ResumeSection from './components/ResumeSection';
import ContactSection from './components/ContactSection';
import AIAssistantDrawer from './components/AIAssistantDrawer';
import SavedBoardDrawer from './components/SavedBoardDrawer';

const PROFILE_STORAGE_KEY = 'krishna_ladva_profile_v2';
const SAVED_PINS_STORAGE_KEY = 'krishna_ladva_saved_pins_v1';
const BOARD_NOTE_STORAGE_KEY = 'krishna_ladva_board_note_v1';

export default function App() {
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
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to starter curated pins
    }
    return ['nextaura-ecommerce', 'mb-chai'];
  });

  const [boardNote, setBoardNote] = useState<string>(() => {
    try {
      return localStorage.getItem(BOARD_NOTE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [savedBoardOpen, setSavedBoardOpen] = useState(false);
  const [externalInspectedMoodPin, setExternalInspectedMoodPin] = useState<MoodboardPin | null>(
    null,
  );
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [activeArticleSlug, setActiveArticleSlug] = useState<string | null>(() => {
    const slug = parseBlogSlugFromHash(window.location.hash);
    return findArticleBySlug(BLOG_ARTICLES, slug) ? slug : null;
  });
  const pendingScrollIdRef = useRef<string | null>(null);

  const activeArticle = findArticleBySlug(BLOG_ARTICLES, activeArticleSlug);

  const savedProjects = PORTFOLIO_PROJECTS.filter((p) => savedPinIds.includes(p.id));
  const savedMoodPins = MOODBOARD_PINS.filter((m) => savedPinIds.includes(m.id));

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

  useEffect(() => {
    function handleHashChange() {
      const hash = window.location.hash;
      const slug = parseBlogSlugFromHash(hash);
      const matched = findArticleBySlug(BLOG_ARTICLES, slug);
      if (matched) {
        setActiveArticleSlug(matched.slug);
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        const targetId = hash.replace(/^#/, '');
        if (targetId) {
          pendingScrollIdRef.current = targetId;
        }
        setActiveArticleSlug(null);
      }
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!activeArticle && pendingScrollIdRef.current) {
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
  }, [activeArticle]);

  function handleOpenArticle(slug: string) {
    const targetHash = buildBlogArticleHash(slug);
    setActiveArticleSlug(slug);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigateSection(href: string) {
    const targetId = href.replace(/^#/, '');
    if (activeArticle) {
      pendingScrollIdRef.current = targetId;
      setActiveArticleSlug(null);
      window.location.hash = href;
      return;
    }
    if (window.location.hash !== href) {
      window.location.hash = href;
    }
    if (targetId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleResetProfile() {
    setProfile(DEFAULT_PROFILE);
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  function handleToggleSavePin(pinId: string) {
    setSavedPinIds((prev) => toggleSavedPinId(prev, pinId));
  }

  return (
    <div className="min-h-screen bg-[#fffaf0] text-[#29212b]">
      <Navbar
        brandName={profile.name}
        isArticleView={Boolean(activeArticle)}
        onNavigateSection={handleNavigateSection}
      />

      <main>
        {activeArticle ? (
          <BlogArticleView
            article={activeArticle}
            onBackToBlog={() => handleNavigateSection('#blog')}
          />
        ) : (
          <>
            <HeroSection
              profile={profile}
              onOpenAssistant={() => setAssistantOpen(true)}
              savedCount={savedProjects.length + savedMoodPins.length}
              onOpenSavedBoard={() => setSavedBoardOpen(true)}
            />

            <PortfolioBoard
              projects={PORTFOLIO_PROJECTS}
              savedPinIds={savedPinIds}
              onToggleSavePin={handleToggleSavePin}
              onOpenSavedBoard={() => setSavedBoardOpen(true)}
              onSelectProject={(project) => setSelectedProject(project)}
            />

            <MoodboardStrip
              savedPinIds={savedPinIds}
              onToggleSavePin={handleToggleSavePin}
              onOpenSavedBoard={() => setSavedBoardOpen(true)}
              externalInspectedPin={externalInspectedMoodPin}
              onCloseExternalInspect={() => setExternalInspectedMoodPin(null)}
            />

            <CanvaCarouselSection
              profile={profile}
              projects={PORTFOLIO_PROJECTS}
              onSelectProject={(project) => setSelectedProject(project)}
            />

            <AboutSection
              profile={profile}
              onUpdateProfile={setProfile}
              onResetProfile={handleResetProfile}
            />

            <SkillsSection profile={profile} />

            <AICreativeLab
              profile={profile}
              projects={PORTFOLIO_PROJECTS}
              onSelectProject={(project) => setSelectedProject(project)}
            />

            <BlogSection
              articles={BLOG_ARTICLES}
              onOpenArticle={handleOpenArticle}
            />

            <ResumeSection profile={profile} />

            <ContactSection profile={profile} />
          </>
        )}
      </main>

      <footer className="border-t border-[#29212b] bg-[#fffaf0] py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 text-xs text-[#524656] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="font-medium text-[#29212b]">
            © {new Date().getFullYear()} {profile.name} · {profile.location}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="#portfolio"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('#portfolio');
              }}
              className="hover:text-[#7e2853] transition-colors"
            >
              Portfolio
            </a>
            <a
              href="#moodboard"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('#moodboard');
              }}
              className="hover:text-[#7e2853] transition-colors"
            >
              Moodboard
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
            <a href={`mailto:${profile.email}`} className="hover:text-[#7e2853] transition-colors">
              {profile.email}
            </a>
            {profile.linkedinUrl.trim() && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#7e2853] transition-colors"
              >
                LinkedIn
              </a>
            )}
          </div>
        </div>
      </footer>

      <ProjectDetailModal
        project={selectedProject}
        allProjects={PORTFOLIO_PROJECTS}
        profile={profile}
        onUpdateProfile={setProfile}
        onClose={() => setSelectedProject(null)}
        onSelectProject={(project) => setSelectedProject(project)}
      />

      <SavedBoardDrawer
        open={savedBoardOpen}
        onOpenChange={setSavedBoardOpen}
        savedProjects={savedProjects}
        savedMoodPins={savedMoodPins}
        boardNote={boardNote}
        onUpdateBoardNote={setBoardNote}
        onToggleSavePin={handleToggleSavePin}
        onClearBoard={() => setSavedPinIds([])}
        onSelectProject={(project) => setSelectedProject(project)}
        onInspectMoodPin={(pin) => {
          setExternalInspectedMoodPin(pin);
          document.getElementById('moodboard')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <AIAssistantDrawer
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        profile={profile}
        projects={PORTFOLIO_PROJECTS}
      />
    </div>
  );
}
