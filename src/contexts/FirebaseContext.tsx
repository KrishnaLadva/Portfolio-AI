import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  extractFriendlyFirestoreMessage,
  firebaseConfigDiagnostics,
  handleFirestoreError,
  isSerializedFirestoreError,
  isTransientFirestoreOfflineError,
  logFirestoreError,
  reloadCurrentAuthUser,
  resolvedFirebaseConfig,
  sendPasswordResetForEmail,
  sendVerificationEmailToCurrentUser,
  signInWithEmailPassword,
  signInWithGooglePopup,
  signOutFirebaseUser,
  signUpWithEmailPassword,
  testConnection,
  type FirebaseConfigDiagnostics,
  type FirebaseConnectionReport,
} from '../lib/firebase';
import type { ContactFormValues, ProfileData } from '../types/portfolio';
import { PORTFOLIO_PROJECTS } from '../data/portfolioData';
import {
  FIRESTORE_BOUNDS,
  PUBLIC_PROFILE_CONFIG_DOC_ID,
  buildCertificationDocPayload,
  buildContactMessageAdminNotePayload,
  buildContactMessageCreatePayload,
  buildEducationDocPayload,
  buildExperienceDocPayload,
  buildPortfolioConfigPayload,
  buildPortfolioPayload,
  buildProjectDocPayload,
  buildSkillDocPayload,
  buildUserProfileCreatePayload,
  normalizeSkillProficiency,
  normalizeThemeAccent,
  sanitizeBoardNote,
  sanitizeSavedPinIds,
  type CertificationDoc,
  type ContactEmailNotificationStatus,
  type ContactMessageRecord,
  type ContactMessageStatus,
  type EducationDoc,
  type ExperienceDoc,
  type PortfolioDoc,
  type PortfolioThemeAccent,
  type ProjectDoc,
  type SkillDoc,
} from '../utils/firebaseSchema';
import { mapFirestoreContactDoc } from '../utils/contactInboxLogic';
import {
  buildLegacyOwnerMigrationPlan,
  createEmptyPortfolioSeed,
  isEligibleForOwnerMigration,
} from '../utils/portfolioBuilderLogic';

export interface CloudUserBoardState {
  uid: string;
  savedPinIds: string[];
  boardNote: string;
  migratedOwnerPortfolio: boolean;
  loadedFromServer: boolean;
}

export interface UserWorkspaceBundle {
  portfolio: PortfolioDoc | null;
  projects: ProjectDoc[];
  skills: SkillDoc[];
  education: EducationDoc[];
  experience: ExperienceDoc[];
  certifications: CertificationDoc[];
  loading: boolean;
}

export interface PublicPortfolioBundle {
  portfolio: PortfolioDoc;
  projects: ProjectDoc[];
  skills: SkillDoc[];
  education: EducationDoc[];
  experience: ExperienceDoc[];
  certifications: CertificationDoc[];
}

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  isVerified: boolean;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  configDiagnostics: FirebaseConfigDiagnostics;
  connectionReport: FirebaseConnectionReport | null;
  runConnectionCheck: () => Promise<FirebaseConnectionReport>;
  signInWithGoogle: () => Promise<User | null>;
  signUpWithEmail: (params: {
    displayName: string;
    email: string;
    password: string;
  }) => Promise<User | null>;
  signInWithEmail: (params: { email: string; password: string }) => Promise<User | null>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  cloudBoard: CloudUserBoardState | null;
  cloudBoardSaving: boolean;
  saveUserBoardToCloud: (savedPinIds: string[], boardNote: string) => Promise<boolean>;
  publicConfigOverride: Partial<ProfileData> | null;
  savePortfolioConfigToCloud: (nextProfile: ProfileData) => Promise<boolean>;
  contactMessages: ContactMessageRecord[];
  adminMessageNotes: Record<string, string>;
  messagesLoading: boolean;
  submitContactMessage: (
    values: ContactFormValues,
    options?: {
      website?: string;
      formStartedAt?: number;
      clientSubmissionId?: string;
      overrideUser?: User;
      aiConsent?: boolean;
    },
  ) => Promise<{
    id: string;
    referenceId: string;
    identityType: 'google_verified' | 'guest_unverified';
    isVerifiedSender: boolean;
    emailOnly?: boolean;
    emailNotificationStatus?: ContactEmailNotificationStatus;
  }>;
  updateContactMessageStatus: (
    messageId: string,
    status: ContactMessageStatus,
    adminReplyNote: string,
  ) => Promise<void>;
  toggleContactMessageImportant: (messageId: string, isImportant: boolean) => Promise<void>;
  deleteContactMessage: (messageId: string) => Promise<void>;
  workspace: UserWorkspaceBundle;
  refreshWorkspace: () => Promise<void>;
  updateUserPortfolio: (updates: {
    slug: string;
    displayName: string;
    headline: string;
    roleTitle: string;
    bio: string;
    location: string;
    publicContactEmail: string;
    websiteUrl: string;
    linkedinUrl: string;
    githubUrl: string;
    themeAccent: PortfolioThemeAccent;
    isPublic: boolean;
  }) => Promise<PortfolioDoc | null>;
  createUserProject: (input: {
    title: string;
    category: string;
    summary: string;
    tags: string[];
    liveUrl: string;
    repoUrl: string;
    imageUrl: string;
    isPublic: boolean;
  }) => Promise<ProjectDoc>;
  updateUserProject: (
    projectId: string,
    input: {
      title: string;
      category: string;
      summary: string;
      tags: string[];
      liveUrl: string;
      repoUrl: string;
      imageUrl: string;
      isPublic: boolean;
    },
  ) => Promise<void>;
  deleteUserProject: (projectId: string) => Promise<void>;
  createUserSkill: (input: {
    name: string;
    category: string;
    proficiency: string;
    context: string;
    isPublic: boolean;
  }) => Promise<SkillDoc>;
  deleteUserSkill: (skillId: string) => Promise<void>;
  createUserEducation: (input: {
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startYear: string;
    endYear: string;
    notes: string;
    isPublic: boolean;
  }) => Promise<EducationDoc>;
  deleteUserEducation: (educationId: string) => Promise<void>;
  createUserExperience: (input: {
    organization: string;
    roleTitle: string;
    period: string;
    description: string;
    isPublic: boolean;
  }) => Promise<ExperienceDoc>;
  deleteUserExperience: (experienceId: string) => Promise<void>;
  createUserCertification: (input: {
    title: string;
    issuer: string;
    issueDate: string;
    credentialUrl: string;
    isPublic: boolean;
  }) => Promise<CertificationDoc>;
  deleteUserCertification: (certificationId: string) => Promise<void>;
  migrateOwnerLegacyData: (
    localProfile: ProfileData,
  ) => Promise<{ migratedProjects: number; migratedSkills: number }>;
  loadPublicPortfolioBySlugOrId: (slugOrId: string) => Promise<PublicPortfolioBundle | null>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

function timestampToMillis(value: unknown): number | null {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

function getFriendlyAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before finishing.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
    case 'auth/unauthorized-domain': {
      const currentHost =
        typeof window !== 'undefined' && window.location?.hostname
          ? window.location.hostname
          : 'this domain';
      return `Hostname "${currentHost}" is not in Firebase Authentication → Settings → Authorized domains for project "${resolvedFirebaseConfig.projectId}". Add "${currentHost}" in Firebase Console and try again.`;
    }
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in must be enabled in Firebase Console → Authentication → Sign-in method.';
    case 'auth/configuration-not-found':
      return `Firebase Authentication is not enabled yet for project "${resolvedFirebaseConfig.projectId}". Enable Authentication in Firebase Console or check your VITE_FIREBASE_* environment variables.`;
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password did not match an existing account.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    default:
      return error instanceof Error ? error.message : 'Unable to complete authentication right now.';
  }
}

function mapPortfolioDoc(id: string, data: Record<string, unknown>): PortfolioDoc {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : id,
    slug: typeof data.slug === 'string' ? data.slug : id,
    displayName: typeof data.displayName === 'string' ? data.displayName : 'Creator',
    headline: typeof data.headline === 'string' ? data.headline : '',
    roleTitle: typeof data.roleTitle === 'string' ? data.roleTitle : '',
    bio: typeof data.bio === 'string' ? data.bio : '',
    location: typeof data.location === 'string' ? data.location : '',
    publicContactEmail:
      typeof data.publicContactEmail === 'string' ? data.publicContactEmail : '',
    websiteUrl: typeof data.websiteUrl === 'string' ? data.websiteUrl : '',
    linkedinUrl: typeof data.linkedinUrl === 'string' ? data.linkedinUrl : '',
    githubUrl: typeof data.githubUrl === 'string' ? data.githubUrl : '',
    themeAccent: normalizeThemeAccent(
      typeof data.themeAccent === 'string' ? data.themeAccent : undefined,
    ),
    isPublic: Boolean(data.isPublic),
    migratedFromLegacy: Boolean(data.migratedFromLegacy),
    createdAtMs: timestampToMillis(data.createdAt),
    updatedAtMs: timestampToMillis(data.updatedAt),
  };
}

async function fetchOwnPortfolioSnapshot(uid: string): Promise<{
  id: string;
  data: Record<string, unknown>;
} | null> {
  // Query by ownerId instead of getDoc(portfolios/{uid}) so missing starter docs return empty cleanly
  // even when deployed Firestore rules evaluate resource.data before checking resource != null.
  const snap = await getDocs(
    query(collection(db, 'portfolios'), where('ownerId', '==', uid), limit(1)),
  );
  if (snap.empty) return null;
  const matched = snap.docs[0];
  return {
    id: matched.id,
    data: matched.data() as Record<string, unknown>,
  };
}

function mapProjectDoc(id: string, data: Record<string, unknown>): ProjectDoc {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    portfolioId: typeof data.portfolioId === 'string' ? data.portfolioId : '',
    title: typeof data.title === 'string' ? data.title : 'Untitled Project',
    category: typeof data.category === 'string' ? data.category : 'General',
    summary: typeof data.summary === 'string' ? data.summary : '',
    tags: Array.isArray(data.tags)
      ? data.tags.filter((item): item is string => typeof item === 'string')
      : [],
    liveUrl: typeof data.liveUrl === 'string' ? data.liveUrl : '',
    repoUrl: typeof data.repoUrl === 'string' ? data.repoUrl : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    isPublic: Boolean(data.isPublic),
    createdAtMs: timestampToMillis(data.createdAt),
    updatedAtMs: timestampToMillis(data.updatedAt),
  };
}

function mapSkillDoc(id: string, data: Record<string, unknown>): SkillDoc {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    portfolioId: typeof data.portfolioId === 'string' ? data.portfolioId : '',
    name: typeof data.name === 'string' ? data.name : '',
    category: typeof data.category === 'string' ? data.category : 'Core',
    proficiency: normalizeSkillProficiency(
      typeof data.proficiency === 'string' ? data.proficiency : undefined,
    ),
    context: typeof data.context === 'string' ? data.context : '',
    isPublic: Boolean(data.isPublic),
    createdAtMs: timestampToMillis(data.createdAt),
    updatedAtMs: timestampToMillis(data.updatedAt),
  };
}

function mapEducationDoc(id: string, data: Record<string, unknown>): EducationDoc {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    portfolioId: typeof data.portfolioId === 'string' ? data.portfolioId : '',
    institution: typeof data.institution === 'string' ? data.institution : '',
    degree: typeof data.degree === 'string' ? data.degree : '',
    fieldOfStudy: typeof data.fieldOfStudy === 'string' ? data.fieldOfStudy : '',
    startYear: typeof data.startYear === 'string' ? data.startYear : '',
    endYear: typeof data.endYear === 'string' ? data.endYear : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    isPublic: Boolean(data.isPublic),
    createdAtMs: timestampToMillis(data.createdAt),
    updatedAtMs: timestampToMillis(data.updatedAt),
  };
}

function mapExperienceDoc(id: string, data: Record<string, unknown>): ExperienceDoc {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    portfolioId: typeof data.portfolioId === 'string' ? data.portfolioId : '',
    organization: typeof data.organization === 'string' ? data.organization : '',
    roleTitle: typeof data.roleTitle === 'string' ? data.roleTitle : '',
    period: typeof data.period === 'string' ? data.period : '',
    description: typeof data.description === 'string' ? data.description : '',
    isPublic: Boolean(data.isPublic),
    createdAtMs: timestampToMillis(data.createdAt),
    updatedAtMs: timestampToMillis(data.updatedAt),
  };
}

function mapCertificationDoc(id: string, data: Record<string, unknown>): CertificationDoc {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    portfolioId: typeof data.portfolioId === 'string' ? data.portfolioId : '',
    title: typeof data.title === 'string' ? data.title : '',
    issuer: typeof data.issuer === 'string' ? data.issuer : '',
    issueDate: typeof data.issueDate === 'string' ? data.issueDate : '',
    credentialUrl: typeof data.credentialUrl === 'string' ? data.credentialUrl : '',
    isPublic: Boolean(data.isPublic),
    createdAtMs: timestampToMillis(data.createdAt),
    updatedAtMs: timestampToMillis(data.updatedAt),
  };
}

const EMPTY_WORKSPACE: UserWorkspaceBundle = {
  portfolio: null,
  projects: [],
  skills: [],
  education: [],
  experience: [],
  certifications: [],
  loading: false,
};

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authRevision, setAuthRevision] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cloudBoard, setCloudBoard] = useState<CloudUserBoardState | null>(null);
  const [cloudBoardSaving, setCloudBoardSaving] = useState(false);
  const [publicConfigOverride, setPublicConfigOverride] = useState<Partial<ProfileData> | null>(
    null,
  );
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [adminMessageNotes, setAdminMessageNotes] = useState<Record<string, string>>({});
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [workspace, setWorkspace] = useState<UserWorkspaceBundle>(EMPTY_WORKSPACE);
  const [connectionReport, setConnectionReport] = useState<FirebaseConnectionReport | null>(null);

  const syncInFlightRef = useRef<Promise<void> | null>(null);
  const isVerified = Boolean(user && user.emailVerified);

  const runConnectionCheck = useCallback(async (): Promise<FirebaseConnectionReport> => {
    const report = await testConnection();
    setConnectionReport(report);
    return report;
  }, []);

  useEffect(() => {
    let active = true;
    void testConnection().then((report) => {
      if (active) setConnectionReport(report);
    });
    return () => {
      active = false;
    };
  }, []);

  // 1. Auth readiness gate (persistent session across reloads)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthRevision((prev) => prev + 1);
      setAuthReady(true);
      if (!nextUser) {
        setIsAdmin(false);
        setCloudBoard(null);
        setContactMessages([]);
        setAdminMessageNotes({});
        setWorkspace(EMPTY_WORKSPACE);
      } else if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setAdminMessageNotes({});
      }
    });
    return unsubscribe;
  }, []);

  // 2. Load optional showcase profile overrides once auth is ready (falls back to bundled DEFAULT_PROFILE)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    let active = true;

    async function loadPublicConfig() {
      try {
        const snap = await getDoc(doc(db, 'portfolio_config', PUBLIC_PROFILE_CONFIG_DOC_ID));
        if (!active || !snap.exists()) return;
        const data = snap.data();
        const nextOverride: Partial<ProfileData> = {};
        if (typeof data.heroHeadline === 'string' && data.heroHeadline.trim()) {
          nextOverride.heroHeadline = data.heroHeadline;
        }
        if (typeof data.heroIntro === 'string' && data.heroIntro.trim()) {
          nextOverride.heroIntro = data.heroIntro;
        }
        if (typeof data.aboutIntro === 'string' && data.aboutIntro.trim()) {
          nextOverride.aboutIntro = data.aboutIntro;
        }
        if (typeof data.linkedinUrl === 'string') {
          nextOverride.linkedinUrl = data.linkedinUrl;
        }
        if (typeof data.nextAuraLiveDemoUrl === 'string') {
          nextOverride.nextAuraLiveDemoUrl = data.nextAuraLiveDemoUrl;
        }
        if (typeof data.nextAuraGithubUrl === 'string') {
          nextOverride.nextAuraGithubUrl = data.nextAuraGithubUrl;
        }
        setPublicConfigOverride(nextOverride);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const code =
          error && typeof error === 'object' && 'code' in error
            ? String((error as { code: unknown }).code)
            : '';
        if (
          code === 'permission-denied' ||
          message.toLowerCase().includes('missing or insufficient permissions')
        ) {
          console.warn(
            'Optional portfolio_config/public_profile override skipped: publish firestore.rules in Firebase Console if needed.',
          );
          return;
        }
        console.warn('Could not load optional portfolio_config override:', message);
      }
    }

    void loadPublicConfig();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // 3. Hydrate or bootstrap /users/{uid} and empty /portfolios/{uid} + user records
  const fetchWorkspaceForVerifiedUser = useCallback(async (activeUser: User) => {
    const uid = activeUser.uid;
    setWorkspace((prev) => ({ ...prev, loading: true }));

    let failedOp: OperationType = OperationType.GET;
    let failedPath = `portfolios/${uid}`;

    try {
      const portfolioRef = doc(db, 'portfolios', uid);
      failedOp = OperationType.LIST;
      failedPath = 'portfolios';
      const ownPortfolio = await fetchOwnPortfolioSnapshot(uid);

      let portfolioDoc: PortfolioDoc;
      if (!ownPortfolio) {
        // Strictly create an EMPTY private portfolio for new users — never assign Krishna's data.
        const emptySeed = createEmptyPortfolioSeed({
          uid,
          displayName: activeUser.displayName,
          email: activeUser.email,
        });
        failedOp = OperationType.CREATE;
        failedPath = `portfolios/${uid}`;
        await setDoc(portfolioRef, {
          ...emptySeed,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        portfolioDoc = {
          ...emptySeed,
          id: uid,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
      } else {
        portfolioDoc = mapPortfolioDoc(ownPortfolio.id, ownPortfolio.data);
      }

      const listOwned = async (collectionName: string, maxItems: number) => {
        try {
          return await getDocs(
            query(collection(db, collectionName), where('ownerId', '==', uid), limit(maxItems)),
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, collectionName);
        }
      };

      const [projSnap, skillSnap, eduSnap, expSnap, certSnap] = await Promise.all([
        listOwned('projects', 50),
        listOwned('skills', 50),
        listOwned('education', 30),
        listOwned('experience', 30),
        listOwned('certifications', 30),
      ]);

      const projects = projSnap.docs
        .map((d) => mapProjectDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      const skills = skillSnap.docs
        .map((d) => mapSkillDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      const education = eduSnap.docs
        .map((d) => mapEducationDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      const experience = expSnap.docs
        .map((d) => mapExperienceDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      const certifications = certSnap.docs
        .map((d) => mapCertificationDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

      setWorkspace({
        portfolio: portfolioDoc,
        projects,
        skills,
        education,
        experience,
        certifications,
        loading: false,
      });
    } catch (error) {
      setWorkspace((prev) => ({ ...prev, loading: false }));
      if (isSerializedFirestoreError(error)) {
        throw error;
      }
      handleFirestoreError(error, failedOp, failedPath);
    }
  }, []);

  useEffect(() => {
    const activeUser = user;
    const uid = activeUser?.uid;
    if (!authReady || !activeUser || !uid || !activeUser.emailVerified) {
      return;
    }

    let cancelled = false;
    const userDocPath = `users/${uid}`;

    function readStarterLocalBoardForOwner(verifiedAdmin: boolean): { pins: string[]; note: string } {
      const ownerEligible = isEligibleForOwnerMigration({
        isAdmin: verifiedAdmin,
        emailVerified: Boolean(activeUser?.emailVerified),
      });
      if (!ownerEligible) {
        return { pins: [], note: '' };
      }
      let pins = ['nextaura-ecommerce', 'mb-chai'];
      let note = '';
      try {
        const savedPins = localStorage.getItem('krishna_ladva_saved_pins_v1');
        if (savedPins) {
          const parsed = JSON.parse(savedPins);
          if (Array.isArray(parsed)) {
            pins = parsed.filter((item): item is string => typeof item === 'string');
          }
        }
        note = localStorage.getItem('krishna_ladva_board_note_v1') || '';
      } catch {
        // Fallback silently
      }
      return { pins, note };
    }

    async function resolveAdminRole(targetUid: string): Promise<boolean> {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', targetUid));
        if (!adminSnap.exists()) return false;
        const data = adminSnap.data();
        return data?.role === 'admin' && data?.active === true;
      } catch {
        return false;
      }
    }

    async function syncVerifiedSession() {
      // Serialize concurrent verification refreshes/auth events to avoid duplicate initial writes
      if (syncInFlightRef.current) {
        await syncInFlightRef.current.catch(() => undefined);
      }
      if (cancelled || !activeUser) return;

      let currentOp: OperationType = OperationType.GET;
      const task = (async () => {
        const verifiedAdmin = await resolveAdminRole(uid!);
        if (cancelled) return;
        setIsAdmin(verifiedAdmin);

        const verifiedEmail = (activeUser.email ?? '').trim();
        if (!verifiedEmail) {
          return;
        }

        const ref = doc(db, 'users', uid!);
        currentOp = OperationType.GET;
        let snap;
        const maxReadAttempts = 3;
        for (let attempt = 0; attempt < maxReadAttempts; attempt += 1) {
          try {
            snap = await getDoc(ref);
            break;
          } catch (readErr) {
            if (cancelled) return;
            const shouldRetry =
              isTransientFirestoreOfflineError(readErr) && attempt < maxReadAttempts - 1;
            if (!shouldRetry) throw readErr;
            await new Promise((resolve) => window.setTimeout(resolve, (attempt + 1) * 1000));
          }
        }
        if (cancelled || !snap) return;

        if (!snap.exists()) {
          currentOp = OperationType.CREATE;
          const starter = readStarterLocalBoardForOwner(verifiedAdmin);
          const payload = buildUserProfileCreatePayload({
            uid: uid!,
            displayName: activeUser.displayName,
            email: verifiedEmail,
            photoURL: activeUser.photoURL,
            savedPinIds: starter.pins,
            boardNote: starter.note,
            migratedOwnerPortfolio: false,
          });
          await setDoc(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (!cancelled) {
            setCloudBoard({
              uid: uid!,
              savedPinIds: payload.savedPinIds,
              boardNote: payload.boardNote,
              migratedOwnerPortfolio: false,
              loadedFromServer: true,
            });
          }
        } else {
          const data = snap.data();
          const serverPins = Array.isArray(data.savedPinIds)
            ? sanitizeSavedPinIds(
                data.savedPinIds.filter((item): item is string => typeof item === 'string'),
              )
            : [];
          const serverNote =
            typeof data.boardNote === 'string' ? sanitizeBoardNote(data.boardNote) : '';
          const migratedOwnerPortfolio = Boolean(data.migratedOwnerPortfolio);

          const nextDisplayName = (
            (activeUser.displayName ?? '').trim() ||
            verifiedEmail.split('@')[0] ||
            'Creator'
          ).slice(0, FIRESTORE_BOUNDS.displayNameMax);
          const nextPhotoURL = (activeUser.photoURL ?? '')
            .trim()
            .slice(0, FIRESTORE_BOUNDS.photoUrlMax);

          if (data.displayName !== nextDisplayName || data.photoURL !== nextPhotoURL) {
            try {
              await updateDoc(ref, {
                displayName: nextDisplayName,
                photoURL: nextPhotoURL,
                updatedAt: serverTimestamp(),
              });
            } catch (profileSyncError) {
              // Do not abort session/workspace hydration if a legacy /users/{uid} doc fails strict schema update
              if (isTransientFirestoreOfflineError(profileSyncError)) {
                console.warn('Deferred /users profile sync while Firestore reconnects.');
              } else {
                logFirestoreError(profileSyncError, OperationType.UPDATE, userDocPath);
              }
            }
          }

          if (!cancelled) {
            setCloudBoard({
              uid: uid!,
              savedPinIds: serverPins,
              boardNote: serverNote,
              migratedOwnerPortfolio,
              loadedFromServer: true,
            });
          }
        }

        if (!cancelled) {
          currentOp = OperationType.LIST;
          await fetchWorkspaceForVerifiedUser(activeUser);
        }
      })();

      syncInFlightRef.current = task;
      try {
        await task;
      } catch (error) {
        if (!cancelled) {
          if (isTransientFirestoreOfflineError(error)) {
            console.warn(
              'Cloud Firestore is temporarily unreachable during session sync; continuing in local mode until reconnected.',
            );
            setAuthError(
              'Cloud Firestore is temporarily unreachable. Your session is active locally and will sync when the connection returns.',
            );
          } else {
            if (!isSerializedFirestoreError(error)) {
              logFirestoreError(error, currentOp, userDocPath);
            }
            setAuthError(
              extractFriendlyFirestoreMessage(
                error,
                'Unable to sync your verified session with Firestore.',
              ),
            );
          }
        }
      } finally {
        if (syncInFlightRef.current === task) {
          syncInFlightRef.current = null;
        }
      }
    }

    void syncVerifiedSession();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, authRevision, fetchWorkspaceForVerifiedUser]);

  // 4. Live inquiry stream (scoped to senderUid for visitors; full inbox bounded to 50 for admin)
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid || !user?.emailVerified) {
      setContactMessages([]);
      setMessagesLoading(false);
      return;
    }

    setMessagesLoading(true);
    const collectionPath = 'contact_messages';
    const liveQuery = isAdmin
      ? query(collection(db, collectionPath), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, collectionPath), where('senderUid', '==', uid), limit(30));

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const records: ContactMessageRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          return mapFirestoreContactDoc(docSnap.id, data, {
            createdAtMs: timestampToMillis(data.createdAt),
            updatedAtMs: timestampToMillis(data.updatedAt),
          });
        });

        records.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
        setContactMessages(records);
        setMessagesLoading(false);
      },
      (error) => {
        setMessagesLoading(false);
        if (isTransientFirestoreOfflineError(error)) {
          console.warn('Live contact_messages stream waiting for Firestore to reconnect.');
          return;
        }
        logFirestoreError(error, OperationType.LIST, collectionPath);
      },
    );

    return unsubscribe;
  }, [authReady, user?.uid, user?.emailVerified, authRevision, isAdmin]);

  // 5. Admin-only confidential inquiry notes stream (never subscribed for non-admin users)
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid || !user?.emailVerified || !isAdmin) {
      setAdminMessageNotes({});
      return;
    }

    const notesPath = 'contact_message_notes';
    const notesQuery = query(collection(db, notesPath), limit(50));

    const unsubscribe = onSnapshot(
      notesQuery,
      (snapshot) => {
        const nextNotes: Record<string, string> = {};
        for (const docSnap of snapshot.docs) {
          const data = docSnap.data();
          nextNotes[docSnap.id] =
            typeof data.adminReplyNote === 'string' ? data.adminReplyNote : '';
        }
        setAdminMessageNotes(nextNotes);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, notesPath);
      },
    );

    return unsubscribe;
  }, [authReady, user?.uid, user?.emailVerified, authRevision, isAdmin]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGooglePopup();
      if (!signedInUser.emailVerified) {
        setAuthError('Your Google account email is not verified. Please verify your email first.');
        return null;
      }
      return signedInUser;
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (params: {
      displayName: string;
      email: string;
      password: string;
    }): Promise<User | null> => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const createdUser = await signUpWithEmailPassword(params);
        setUser(createdUser);
        return createdUser;
      } catch (error) {
        setAuthError(getFriendlyAuthError(error));
        return null;
      } finally {
        setAuthLoading(false);
      }
    },
    [],
  );

  const signInWithEmail = useCallback(
    async (params: { email: string; password: string }): Promise<User | null> => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const signedIn = await signInWithEmailPassword(params);
        setUser(signedIn);
        return signedIn;
      } catch (error) {
        setAuthError(getFriendlyAuthError(error));
        return null;
      } finally {
        setAuthLoading(false);
      }
    },
    [],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendPasswordResetForEmail(email);
      return true;
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendVerificationEmailToCurrentUser();
      return true;
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const reloaded = await reloadCurrentAuthUser();
      setUser(reloaded);
      setAuthRevision((prev) => prev + 1);
      return Boolean(reloaded?.emailVerified);
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOutFirebaseUser();
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const saveUserBoardToCloud = useCallback(
    async (savedPinIds: string[], boardNote: string): Promise<boolean> => {
      const currentUser = auth.currentUser;
      if (!authReady || !currentUser || !currentUser.emailVerified) return false;

      const userPath = `users/${currentUser.uid}`;
      const cleanPins = sanitizeSavedPinIds(savedPinIds);
      const cleanNote = sanitizeBoardNote(boardNote);

      setCloudBoardSaving(true);
      try {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          savedPinIds: cleanPins,
          boardNote: cleanNote,
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        logFirestoreError(error, OperationType.UPDATE, userPath);
        return false;
      } finally {
        setCloudBoardSaving(false);
      }
    },
    [authReady],
  );

  const savePortfolioConfigToCloud = useCallback(
    async (nextProfile: ProfileData): Promise<boolean> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified || !isAdmin) {
        return false;
      }

      const configPath = `portfolio_config/${PUBLIC_PROFILE_CONFIG_DOC_ID}`;
      try {
        const payload = buildPortfolioConfigPayload(nextProfile, currentUser.uid);
        await setDoc(doc(db, 'portfolio_config', PUBLIC_PROFILE_CONFIG_DOC_ID), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        setPublicConfigOverride({
          heroHeadline: payload.heroHeadline,
          heroIntro: payload.heroIntro,
          aboutIntro: payload.aboutIntro,
          linkedinUrl: payload.linkedinUrl,
          nextAuraLiveDemoUrl: payload.nextAuraLiveDemoUrl,
          nextAuraGithubUrl: payload.nextAuraGithubUrl,
        });
        return true;
      } catch (error) {
        logFirestoreError(error, OperationType.WRITE, configPath);
        return false;
      }
    },
    [isAdmin],
  );

  const refreshWorkspace = useCallback(async () => {
    const active = auth.currentUser;
    if (!active || !active.emailVerified) return;
    await fetchWorkspaceForVerifiedUser(active);
  }, [fetchWorkspaceForVerifiedUser]);

  const updateUserPortfolio = useCallback(
    async (updates: {
      slug: string;
      displayName: string;
      headline: string;
      roleTitle: string;
      bio: string;
      location: string;
      publicContactEmail: string;
      websiteUrl: string;
      linkedinUrl: string;
      githubUrl: string;
      themeAccent: PortfolioThemeAccent;
      isPublic: boolean;
    }): Promise<PortfolioDoc | null> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Please verify your email before editing your portfolio.');
      }
      const portfolioPath = `portfolios/${currentUser.uid}`;
      const existingMigrated = Boolean(workspace.portfolio?.migratedFromLegacy);
      const payload = buildPortfolioPayload({
        ownerId: currentUser.uid,
        ...updates,
        migratedFromLegacy: existingMigrated,
      });

      try {
        const ref = doc(db, 'portfolios', currentUser.uid);
        if (workspace.portfolio) {
          await updateDoc(ref, {
            slug: payload.slug,
            displayName: payload.displayName,
            headline: payload.headline,
            roleTitle: payload.roleTitle,
            bio: payload.bio,
            location: payload.location,
            publicContactEmail: payload.publicContactEmail,
            websiteUrl: payload.websiteUrl,
            linkedinUrl: payload.linkedinUrl,
            githubUrl: payload.githubUrl,
            themeAccent: payload.themeAccent,
            isPublic: payload.isPublic,
            migratedFromLegacy: payload.migratedFromLegacy,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        const saved: PortfolioDoc = {
          ...payload,
          id: currentUser.uid,
          createdAtMs: workspace.portfolio?.createdAtMs ?? Date.now(),
          updatedAtMs: Date.now(),
        };
        setWorkspace((prev) => ({ ...prev, portfolio: saved }));
        return saved;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, portfolioPath);
      }
    },
    [workspace.portfolio],
  );

  const createUserProject = useCallback(
    async (input: {
      title: string;
      category: string;
      summary: string;
      tags: string[];
      liveUrl: string;
      repoUrl: string;
      imageUrl: string;
      isPublic: boolean;
    }): Promise<ProjectDoc> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Verified email required.');
      }
      const docRef = doc(collection(db, 'projects'));
      const path = `projects/${docRef.id}`;
      const payload = buildProjectDocPayload({
        ownerId: currentUser.uid,
        portfolioId: currentUser.uid,
        ...input,
      });
      try {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const created: ProjectDoc = {
          ...payload,
          id: docRef.id,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setWorkspace((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  const updateUserProject = useCallback(
    async (
      projectId: string,
      input: {
        title: string;
        category: string;
        summary: string;
        tags: string[];
        liveUrl: string;
        repoUrl: string;
        imageUrl: string;
        isPublic: boolean;
      },
    ): Promise<void> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Verified email required.');
      }
      const path = `projects/${projectId}`;
      const payload = buildProjectDocPayload({
        ownerId: currentUser.uid,
        portfolioId: currentUser.uid,
        ...input,
      });
      try {
        await updateDoc(doc(db, 'projects', projectId), {
          title: payload.title,
          category: payload.category,
          summary: payload.summary,
          tags: payload.tags,
          liveUrl: payload.liveUrl,
          repoUrl: payload.repoUrl,
          imageUrl: payload.imageUrl,
          isPublic: payload.isPublic,
          updatedAt: serverTimestamp(),
        });
        setWorkspace((prev) => ({
          ...prev,
          projects: prev.projects.map((item) =>
            item.id === projectId
              ? { ...item, ...payload, updatedAtMs: Date.now() }
              : item,
          ),
        }));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [],
  );

  const deleteUserProject = useCallback(async (projectId: string): Promise<void> => {
    const path = `projects/${projectId}`;
    try {
      await deleteDoc(doc(db, 'projects', projectId));
      setWorkspace((prev) => ({
        ...prev,
        projects: prev.projects.filter((item) => item.id !== projectId),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const createUserSkill = useCallback(
    async (input: {
      name: string;
      category: string;
      proficiency: string;
      context: string;
      isPublic: boolean;
    }): Promise<SkillDoc> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Verified email required.');
      }
      const docRef = doc(collection(db, 'skills'));
      const path = `skills/${docRef.id}`;
      const payload = buildSkillDocPayload({
        ownerId: currentUser.uid,
        portfolioId: currentUser.uid,
        ...input,
      });
      try {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const created: SkillDoc = {
          ...payload,
          id: docRef.id,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setWorkspace((prev) => ({ ...prev, skills: [created, ...prev.skills] }));
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  const deleteUserSkill = useCallback(async (skillId: string): Promise<void> => {
    const path = `skills/${skillId}`;
    try {
      await deleteDoc(doc(db, 'skills', skillId));
      setWorkspace((prev) => ({
        ...prev,
        skills: prev.skills.filter((item) => item.id !== skillId),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const createUserEducation = useCallback(
    async (input: {
      institution: string;
      degree: string;
      fieldOfStudy: string;
      startYear: string;
      endYear: string;
      notes: string;
      isPublic: boolean;
    }): Promise<EducationDoc> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Verified email required.');
      }
      const docRef = doc(collection(db, 'education'));
      const path = `education/${docRef.id}`;
      const payload = buildEducationDocPayload({
        ownerId: currentUser.uid,
        portfolioId: currentUser.uid,
        ...input,
      });
      try {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const created: EducationDoc = {
          ...payload,
          id: docRef.id,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setWorkspace((prev) => ({ ...prev, education: [created, ...prev.education] }));
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  const deleteUserEducation = useCallback(async (educationId: string): Promise<void> => {
    const path = `education/${educationId}`;
    try {
      await deleteDoc(doc(db, 'education', educationId));
      setWorkspace((prev) => ({
        ...prev,
        education: prev.education.filter((item) => item.id !== educationId),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const createUserExperience = useCallback(
    async (input: {
      organization: string;
      roleTitle: string;
      period: string;
      description: string;
      isPublic: boolean;
    }): Promise<ExperienceDoc> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Verified email required.');
      }
      const docRef = doc(collection(db, 'experience'));
      const path = `experience/${docRef.id}`;
      const payload = buildExperienceDocPayload({
        ownerId: currentUser.uid,
        portfolioId: currentUser.uid,
        ...input,
      });
      try {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const created: ExperienceDoc = {
          ...payload,
          id: docRef.id,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setWorkspace((prev) => ({ ...prev, experience: [created, ...prev.experience] }));
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  const deleteUserExperience = useCallback(async (experienceId: string): Promise<void> => {
    const path = `experience/${experienceId}`;
    try {
      await deleteDoc(doc(db, 'experience', experienceId));
      setWorkspace((prev) => ({
        ...prev,
        experience: prev.experience.filter((item) => item.id !== experienceId),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const createUserCertification = useCallback(
    async (input: {
      title: string;
      issuer: string;
      issueDate: string;
      credentialUrl: string;
      isPublic: boolean;
    }): Promise<CertificationDoc> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Verified email required.');
      }
      const docRef = doc(collection(db, 'certifications'));
      const path = `certifications/${docRef.id}`;
      const payload = buildCertificationDocPayload({
        ownerId: currentUser.uid,
        portfolioId: currentUser.uid,
        ...input,
      });
      try {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const created: CertificationDoc = {
          ...payload,
          id: docRef.id,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setWorkspace((prev) => ({
          ...prev,
          certifications: [created, ...prev.certifications],
        }));
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  const deleteUserCertification = useCallback(async (certificationId: string): Promise<void> => {
    const path = `certifications/${certificationId}`;
    try {
      await deleteDoc(doc(db, 'certifications', certificationId));
      setWorkspace((prev) => ({
        ...prev,
        certifications: prev.certifications.filter((item) => item.id !== certificationId),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const migrateOwnerLegacyData = useCallback(
    async (localProfile: ProfileData): Promise<{ migratedProjects: number; migratedSkills: number }> => {
      const currentUser = auth.currentUser;
      if (
        !currentUser ||
        !isEligibleForOwnerMigration({
          isAdmin,
          emailVerified: currentUser.emailVerified,
        })
      ) {
        throw new Error('Only a verified administrator can run legacy data migration.');
      }

      if (cloudBoard?.migratedOwnerPortfolio || workspace.portfolio?.migratedFromLegacy) {
        return { migratedProjects: 0, migratedSkills: 0 };
      }

      const plan = buildLegacyOwnerMigrationPlan({
        ownerUid: currentUser.uid,
        profile: localProfile,
        legacyProjects: PORTFOLIO_PROJECTS,
      });

      const portfolioPath = `portfolios/${currentUser.uid}`;
      try {
        // Ensure parent portfolio document exists first so child relational rules succeed
        const portfolioRef = doc(db, 'portfolios', currentUser.uid);
        const existingPortfolio = await fetchOwnPortfolioSnapshot(currentUser.uid);
        if (!existingPortfolio) {
          await setDoc(portfolioRef, {
            ...plan.portfolio,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(portfolioRef, {
            slug: plan.portfolio.slug,
            displayName: plan.portfolio.displayName,
            headline: plan.portfolio.headline,
            roleTitle: plan.portfolio.roleTitle,
            bio: plan.portfolio.bio,
            location: plan.portfolio.location,
            publicContactEmail: plan.portfolio.publicContactEmail,
            websiteUrl: plan.portfolio.websiteUrl,
            linkedinUrl: plan.portfolio.linkedinUrl,
            githubUrl: plan.portfolio.githubUrl,
            themeAccent: plan.portfolio.themeAccent,
            isPublic: plan.portfolio.isPublic,
            migratedFromLegacy: true,
            updatedAt: serverTimestamp(),
          });
        }

        const batch = writeBatch(db);
        for (const proj of plan.projects) {
          const ref = doc(collection(db, 'projects'));
          batch.set(ref, {
            ...proj,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const skill of plan.skills) {
          const ref = doc(collection(db, 'skills'));
          batch.set(ref, {
            ...skill,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const edu of plan.education) {
          const ref = doc(collection(db, 'education'));
          batch.set(ref, {
            ...edu,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        batch.update(doc(db, 'users', currentUser.uid), {
          migratedOwnerPortfolio: true,
          updatedAt: serverTimestamp(),
        });

        await batch.commit();

        setCloudBoard((prev) =>
          prev ? { ...prev, migratedOwnerPortfolio: true } : prev,
        );
        await fetchWorkspaceForVerifiedUser(currentUser);

        return {
          migratedProjects: plan.projects.length,
          migratedSkills: plan.skills.length,
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, portfolioPath);
      }
    },
    [
      isAdmin,
      cloudBoard?.migratedOwnerPortfolio,
      workspace.portfolio?.migratedFromLegacy,
      fetchWorkspaceForVerifiedUser,
    ],
  );

  const loadPublicPortfolioBySlugOrId = useCallback(
    async (slugOrId: string): Promise<PublicPortfolioBundle | null> => {
      const cleanKey = slugOrId.trim();
      if (!cleanKey) return null;

      try {
        let portfolioDoc: PortfolioDoc | null = null;

        // Try direct public query by slug first (enforced by isPublic == true rule)
        const slugQuery = query(
          collection(db, 'portfolios'),
          where('slug', '==', cleanKey.toLowerCase()),
          where('isPublic', '==', true),
          limit(1),
        );
        const slugSnap = await getDocs(slugQuery);
        if (!slugSnap.empty) {
          const matched = slugSnap.docs[0];
          portfolioDoc = mapPortfolioDoc(matched.id, matched.data() as Record<string, unknown>);
        } else {
          // If signed-in & verified, check the owner's own portfolio doc so private drafts preview cleanly by either UID or slug
          const currentUser = auth.currentUser;
          if (currentUser?.emailVerified) {
            const ownPortfolio = await fetchOwnPortfolioSnapshot(currentUser.uid);
            if (ownPortfolio) {
              const ownSlug =
                typeof ownPortfolio.data.slug === 'string'
                  ? ownPortfolio.data.slug.toLowerCase()
                  : '';
              if (currentUser.uid === cleanKey || ownSlug === cleanKey.toLowerCase()) {
                portfolioDoc = mapPortfolioDoc(ownPortfolio.id, ownPortfolio.data);
              }
            }
          }

          if (!portfolioDoc) {
            // Public lookup by ownerId when portfolio is marked public
            const ownerPublicSnap = await getDocs(
              query(
                collection(db, 'portfolios'),
                where('ownerId', '==', cleanKey),
                where('isPublic', '==', true),
                limit(1),
              ),
            );
            if (!ownerPublicSnap.empty) {
              const matched = ownerPublicSnap.docs[0];
              portfolioDoc = mapPortfolioDoc(matched.id, matched.data() as Record<string, unknown>);
            }
          }
        }

        if (!portfolioDoc) return null;

        const targetOwner = portfolioDoc.ownerId;
        const targetPortfolioId = portfolioDoc.id;
        const isSelfOwner = auth.currentUser?.uid === targetOwner && auth.currentUser?.emailVerified;

        const makeFilteredQuery = (colName: string, cap: number) =>
          isSelfOwner
            ? query(collection(db, colName), where('ownerId', '==', targetOwner), limit(cap))
            : query(
                collection(db, colName),
                where('portfolioId', '==', targetPortfolioId),
                where('isPublic', '==', true),
                limit(cap),
              );

        const [projSnap, skillSnap, eduSnap, expSnap, certSnap] = await Promise.all([
          getDocs(makeFilteredQuery('projects', 50)),
          getDocs(makeFilteredQuery('skills', 50)),
          getDocs(makeFilteredQuery('education', 30)),
          getDocs(makeFilteredQuery('experience', 30)),
          getDocs(makeFilteredQuery('certifications', 30)),
        ]);

        return {
          portfolio: portfolioDoc,
          projects: projSnap.docs.map((d) =>
            mapProjectDoc(d.id, d.data() as Record<string, unknown>),
          ),
          skills: skillSnap.docs.map((d) =>
            mapSkillDoc(d.id, d.data() as Record<string, unknown>),
          ),
          education: eduSnap.docs.map((d) =>
            mapEducationDoc(d.id, d.data() as Record<string, unknown>),
          ),
          experience: expSnap.docs.map((d) =>
            mapExperienceDoc(d.id, d.data() as Record<string, unknown>),
          ),
          certifications: certSnap.docs.map((d) =>
            mapCertificationDoc(d.id, d.data() as Record<string, unknown>),
          ),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `portfolios/${cleanKey}`);
      }
    },
    [],
  );

  const submitContactMessage = useCallback(
    async (
      values: ContactFormValues,
      options?: {
        website?: string;
        formStartedAt?: number;
        clientSubmissionId?: string;
        overrideUser?: User;
        aiConsent?: boolean;
      },
    ): Promise<{
      id: string;
      referenceId: string;
      identityType: 'google_verified' | 'guest_unverified';
      isVerifiedSender: boolean;
      emailOnly?: boolean;
      emailNotificationStatus?: ContactEmailNotificationStatus;
    }> => {
      const activeUser = options?.overrideUser ?? auth.currentUser;
      const isVerifiedAccount = Boolean(activeUser && activeUser.emailVerified);
      const idToken = isVerifiedAccount && activeUser ? await activeUser.getIdToken() : null;

      const requestBody = {
        fullName: values.name,
        email: values.email,
        company: values.company,
        designation: values.designation,
        linkedinUrl: values.linkedinUrl,
        purpose: values.collaborationType,
        subject: values.subject,
        message: values.message,
        website: options?.website ?? '',
        formStartedAt: options?.formStartedAt,
        clientSubmissionId: options?.clientSubmissionId,
        aiConsent: options?.aiConsent === true,
      };

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        saved?: boolean;
        needsVerifiedClientWrite?: boolean;
        id?: string;
        docId?: string;
        referenceId?: string;
        identityType?: 'google_verified' | 'guest_unverified';
        isVerifiedSender?: boolean;
        verifiedAccountEmail?: string;
        error?: string;
        emailNotification?: {
          status?: ContactEmailNotificationStatus;
          messageId?: string;
          error?: string;
        };
      };

      if (response.ok && data.ok && data.referenceId) {
        return {
          id: data.id || data.referenceId,
          referenceId: data.referenceId,
          identityType: data.identityType ?? (isVerifiedAccount ? 'google_verified' : 'guest_unverified'),
          isVerifiedSender: Boolean(data.isVerifiedSender),
          emailNotificationStatus: data.emailNotification?.status,
        };
      }

      // Verified Google/email-verified users can persist directly to contact_messages via Firestore rules
      // when backend Admin SDK IAM is not yet configured in the host environment.
      if (data.needsVerifiedClientWrite && activeUser && activeUser.emailVerified && idToken) {
        const targetDocId = data.docId || doc(collection(db, 'contact_messages')).id;
        const docRef = doc(db, 'contact_messages', targetDocId);
        const docPath = `contact_messages/${targetDocId}`;
        const referenceId =
          data.referenceId || `ENQ-${targetDocId.slice(0, 8).toUpperCase()}`;

        try {
          const payload = buildContactMessageCreatePayload({
            senderUid: activeUser.uid,
            senderName: values.name,
            senderEmail: values.email,
            collaborationType: values.collaborationType,
            purpose: values.collaborationType,
            subject: values.subject,
            company: values.company,
            designation: values.designation,
            linkedinUrl: values.linkedinUrl,
            referenceId,
            verifiedAccountEmail: activeUser.email ?? values.email,
            message: values.message,
          });
          await setDoc(docRef, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          let emailNotificationStatus: ContactEmailNotificationStatus | undefined;
          try {
            const notifyRes = await fetch('/api/contact/notify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                ...requestBody,
                referenceId,
              }),
            });
            const notifyData = (await notifyRes.json().catch(() => ({}))) as {
              emailNotification?: { status?: ContactEmailNotificationStatus };
            };
            emailNotificationStatus = notifyData.emailNotification?.status;
          } catch {
            emailNotificationStatus = 'failed';
          }

          return {
            id: targetDocId,
            referenceId,
            identityType: 'google_verified',
            isVerifiedSender: true,
            emailNotificationStatus,
          };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, docPath);
        }
      }

      throw new Error(
        data.error || 'Unable to submit your enquiry right now. Please try again shortly.',
      );
    },
    [],
  );

  const updateContactMessageStatus = useCallback(
    async (
      messageId: string,
      status: ContactMessageStatus,
      adminReplyNote: string,
    ): Promise<void> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified || !isAdmin) {
        throw new Error('Only verified administrators can update inquiry status and private notes.');
      }
      const docPath = `contact_messages/${messageId}`;
      const noteRef = doc(db, 'contact_message_notes', messageId);
      const cleanNote = adminReplyNote.trim().slice(0, FIRESTORE_BOUNDS.adminReplyNoteMax);

      try {
        const noteSnap = await getDoc(noteRef);
        const batch = writeBatch(db);
        batch.update(doc(db, 'contact_messages', messageId), {
          status,
          updatedAt: serverTimestamp(),
        });

        if (noteSnap.exists()) {
          batch.update(noteRef, {
            adminReplyNote: cleanNote,
            updatedBy: currentUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else if (cleanNote.length > 0) {
          const notePayload = buildContactMessageAdminNotePayload({
            messageId,
            adminReplyNote: cleanNote,
            updatedBy: currentUser.uid,
          });
          batch.set(noteRef, {
            ...notePayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
    },
    [isAdmin],
  );

  const toggleContactMessageImportant = useCallback(
    async (messageId: string, isImportant: boolean): Promise<void> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified || !isAdmin) {
        throw new Error('Only verified administrators can star or prioritize enquiries.');
      }
      const docPath = `contact_messages/${messageId}`;
      try {
        await updateDoc(doc(db, 'contact_messages', messageId), {
          isImportant,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
    },
    [isAdmin],
  );

  const deleteContactMessage = useCallback(
    async (messageId: string): Promise<void> => {
      const docPath = `contact_messages/${messageId}`;
      try {
        if (isAdmin) {
          const noteRef = doc(db, 'contact_message_notes', messageId);
          const noteSnap = await getDoc(noteRef);
          if (noteSnap.exists()) {
            const batch = writeBatch(db);
            batch.delete(noteRef);
            batch.delete(doc(db, 'contact_messages', messageId));
            await batch.commit();
            return;
          }
        }
        await deleteDoc(doc(db, 'contact_messages', messageId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [isAdmin],
  );

  const value = useMemo<FirebaseContextValue>(
    () => ({
      authReady,
      user,
      isVerified,
      isAdmin,
      authLoading,
      authError,
      clearAuthError,
      configDiagnostics: firebaseConfigDiagnostics,
      connectionReport,
      runConnectionCheck,
      signInWithGoogle,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshVerificationStatus,
      logout,
      cloudBoard,
      cloudBoardSaving,
      saveUserBoardToCloud,
      publicConfigOverride,
      savePortfolioConfigToCloud,
      contactMessages,
      adminMessageNotes,
      messagesLoading,
      submitContactMessage,
      updateContactMessageStatus,
      toggleContactMessageImportant,
      deleteContactMessage,
      workspace,
      refreshWorkspace,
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
      loadPublicPortfolioBySlugOrId,
    }),
    [
      authReady,
      user,
      isVerified,
      isAdmin,
      authLoading,
      authError,
      clearAuthError,
      connectionReport,
      runConnectionCheck,
      signInWithGoogle,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshVerificationStatus,
      logout,
      cloudBoard,
      cloudBoardSaving,
      saveUserBoardToCloud,
      publicConfigOverride,
      savePortfolioConfigToCloud,
      contactMessages,
      adminMessageNotes,
      messagesLoading,
      submitContactMessage,
      updateContactMessageStatus,
      toggleContactMessageImportant,
      deleteContactMessage,
      workspace,
      refreshWorkspace,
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
      loadPublicPortfolioBySlugOrId,
    ],
  );

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider');
  }
  return ctx;
}
