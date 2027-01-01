import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BadgeCheck,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Inbox,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Reply,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { SocialInlineLinks } from './SocialBrandIcons';
import type { ContactFormErrors, ContactFormValues, ProfileData } from '../types/portfolio';
import { hasValidationErrors, validateContactForm } from '../utils/portfolioLogic';
import { useFirebase } from '../contexts/FirebaseContext';
import { extractFriendlyFirestoreMessage } from '../lib/firebase';
import {
  COLLABORATION_TOPICS,
  ENQUIRY_PURPOSES,
  FIRESTORE_BOUNDS,
  buildAdminMailtoReplyHref,
  type ContactEmailNotificationStatus,
  type ContactMessageRecord,
  type ContactMessageStatus,
} from '../utils/firebaseSchema';
import {
  computeInboxKpiMetrics,
  filterAdminInboxMessages,
  type AdminInboxTabFilter,
} from '../utils/contactInboxLogic';

interface ContactSectionProps {
  profile: ProfileData;
}

const ALERT_LABELS = {
  sent: 'Accepted by email service',
  pending: 'Pending',
  failed: 'Failed',
  not_configured: 'Not configured',
  unknown: 'No status recorded',
} satisfies Record<ContactEmailNotificationStatus | 'unknown', string>;

const INITIAL_VALUES: ContactFormValues = {
  name: '',
  email: '',
  company: '',
  designation: '',
  linkedinUrl: '',
  collaborationType: 'Job Opportunity',
  subject: '',
  message: '',
};

interface SubmittedConfirmation {
  referenceId: string;
  identityType: 'google_verified' | 'guest_unverified';
  isVerifiedSender: boolean;
  emailOnly?: boolean;
  emailNotificationStatus?: ContactEmailNotificationStatus;
}

function formatTimestamp(ms: number | null): string {
  if (!ms) return 'Just now';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  } catch {
    return 'Recent';
  }
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function StatusLabel({ status }: { status: ContactMessageStatus }) {
  if (status === 'archived') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-[#29212b] bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-semibold text-[#374151]">
        <Archive className="h-3 w-3" aria-hidden="true" />
        <span>Archived</span>
      </span>
    );
  }
  if (status === 'replied') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-[#29212b] bg-[#ded5ff] px-2 py-0.5 text-[11px] font-semibold text-[#29212b]">
        <Check className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
        <span>Replied</span>
      </span>
    );
  }
  if (status === 'read') {
    return (
      <span className="inline-flex items-center rounded border border-[#29212b] bg-[#fffaf0] px-2 py-0.5 text-[11px] font-semibold text-[#524656]">
        Read
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded border border-[#29212b] bg-[#fff19e] px-2 py-0.5 text-[11px] font-semibold text-[#29212b]">
      New
    </span>
  );
}

function VerificationIdentityBadge({ msg }: { msg: ContactMessageRecord }) {
  if (msg.isVerifiedSender || msg.identityType === 'google_verified') {
    const hasSeparateReplyEmail =
      msg.verifiedAccountEmail &&
      msg.senderEmail &&
      msg.verifiedAccountEmail.toLowerCase() !== msg.senderEmail.toLowerCase();

    return (
      <span
        title={
          msg.verifiedAccountEmail
            ? `Verified Firebase/Google account: ${msg.verifiedAccountEmail}`
            : 'Verified Google / Firebase account'
        }
        className="inline-flex items-center gap-1 rounded border border-[#047857] bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-semibold text-[#065f46]"
      >
        <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Verified Google Account
          {hasSeparateReplyEmail ? ` (${msg.verifiedAccountEmail})` : ''}
        </span>
      </span>
    );
  }

  return (
    <span
      title="Submitted without signing in — sender email is self-reported"
      className="inline-flex items-center gap-1 rounded border border-[#b45309] bg-[#fffbeb] px-2 py-0.5 text-[11px] font-semibold text-[#92400e]"
    >
      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Guest · Unverified Email</span>
    </span>
  );
}

export default function ContactSection({ profile }: ContactSectionProps) {
  const {
    authReady,
    user,
    isVerified,
    isAdmin,
    authLoading,
    authError,
    clearAuthError,
    signInWithGoogle,
    logout,
    contactMessages,
    adminMessageNotes,
    messagesLoading,
    submitContactMessage,
    updateContactMessageStatus,
    toggleContactMessageImportant,
    deleteContactMessage,
  } = useFirebase();

  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [honeypot, setHoneypot] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState<SubmittedConfirmation | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const formStartedAtRef = useRef<number>(Date.now());
  const submissionNonceRef = useRef<string>(
    `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );

  // Admin Inbox UI state
  const [inboxFilter, setInboxFilter] = useState<AdminInboxTabFilter>('all');
  const [alertFilter, setAlertFilter] = useState('all');
  const [purposeFilter, setPurposeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyMessageId, setBusyMessageId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [inboxActionFeedback, setInboxActionFeedback] = useState<string | null>(null);

  // Auto-prefill name & email from signed-in Google account when fields are still blank
  useEffect(() => {
    if (!user) return;
    setValues((prev) => ({
      ...prev,
      name: prev.name.trim()
        ? prev.name
        : (user.displayName || '').slice(0, FIRESTORE_BOUNDS.senderNameMax),
      email: prev.email.trim()
        ? prev.email
        : (user.email || '').slice(0, FIRESTORE_BOUNDS.emailMax),
    }));
  }, [user]);

  // Seed draft notes from admin-only contact_message_notes when loaded
  useEffect(() => {
    if (!isAdmin) return;
    setReplyDrafts((prev) => {
      const next = { ...prev };
      for (const msg of contactMessages) {
        if (!(msg.id in next) || next[msg.id] === '') {
          next[msg.id] = adminMessageNotes[msg.id] ?? '';
        }
      }
      return next;
    });
  }, [isAdmin, contactMessages, adminMessageNotes]);

  const kpis = useMemo(() => computeInboxKpiMetrics(contactMessages), [contactMessages]);

  const filteredInbox = useMemo(() => {
    if (!isAdmin) return contactMessages;
    const matching = filterAdminInboxMessages({
      messages: contactMessages,
      tab: inboxFilter,
      purposeFilter,
      searchQuery,
    });
    return alertFilter === 'all' ? matching : matching.filter(
      (msg) => (msg.emailNotificationStatus ?? 'unknown') === alertFilter,
    );
  }, [isAdmin, contactMessages, inboxFilter, purposeFilter, searchQuery, alertFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validation = validateContactForm(values);
    setErrors(validation);
    setServerError('');
    setSubmittedInfo(null);
    clearAuthError();

    if (hasValidationErrors(validation)) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitContactMessage(values, {
        website: honeypot,
        formStartedAt: formStartedAtRef.current,
        clientSubmissionId: submissionNonceRef.current,
        aiConsent,
      });

      setSubmittedInfo({
        referenceId: result.referenceId,
        identityType: result.identityType,
        isVerifiedSender: result.isVerifiedSender,
        emailOnly: result.emailOnly,
        emailNotificationStatus: result.emailNotificationStatus,
      });

      setValues({
        ...INITIAL_VALUES,
        name: user?.displayName
          ? user.displayName.slice(0, FIRESTORE_BOUNDS.senderNameMax)
          : '',
        email: user?.email ? user.email.slice(0, FIRESTORE_BOUNDS.emailMax) : '',
      });
      setHoneypot('');
      setAiConsent(false);
      setErrors({});
      formStartedAtRef.current = Date.now();
      submissionNonceRef.current = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    } catch (err) {
      setServerError(
        err instanceof Error
          ? extractFriendlyFirestoreMessage(err, 'Unable to send your enquiry right now.')
          : 'Unable to send your enquiry right now.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminUpdate(
    msg: ContactMessageRecord,
    nextStatus: ContactMessageStatus,
  ) {
    setBusyMessageId(msg.id);
    setInboxActionFeedback(null);
    setServerError('');
    try {
      const note = replyDrafts[msg.id] ?? adminMessageNotes[msg.id] ?? '';
      await updateContactMessageStatus(msg.id, nextStatus, note);
      const label =
        nextStatus === 'replied'
          ? `Saved private note for ${msg.senderName} & marked Replied.`
          : nextStatus === 'archived'
            ? `Archived enquiry from ${msg.senderName}.`
            : `Updated ${msg.senderName}'s enquiry to ${nextStatus === 'read' ? 'Read' : nextStatus}.`;
      setInboxActionFeedback(label);
      window.setTimeout(() => setInboxActionFeedback(null), 3200);
    } catch (err) {
      setServerError(
        extractFriendlyFirestoreMessage(err, 'Unable to update inquiry status right now.'),
      );
    } finally {
      setBusyMessageId(null);
    }
  }

  async function handleToggleImportant(msg: ContactMessageRecord) {
    setBusyMessageId(msg.id);
    setInboxActionFeedback(null);
    setServerError('');
    try {
      const nextVal = !msg.isImportant;
      await toggleContactMessageImportant(msg.id, nextVal);
      setInboxActionFeedback(
        nextVal
          ? `Starred ${msg.senderName}'s enquiry as Important.`
          : `Removed Important star from ${msg.senderName}'s enquiry.`,
      );
      window.setTimeout(() => setInboxActionFeedback(null), 2600);
    } catch (err) {
      setServerError(
        extractFriendlyFirestoreMessage(err, 'Unable to update priority marker right now.'),
      );
    } finally {
      setBusyMessageId(null);
    }
  }

  async function handleDelete(msgId: string) {
    setBusyMessageId(msgId);
    setServerError('');
    try {
      await deleteContactMessage(msgId);
      setConfirmDeleteId(null);
    } catch (err) {
      setServerError(
        extractFriendlyFirestoreMessage(err, 'Unable to delete inquiry right now.'),
      );
    } finally {
      setBusyMessageId(null);
    }
  }

  return (
    <section id="contact" className="paper-dots-bg scroll-mt-24 py-16 pb-24 sm:pb-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Direct Contact Info */}
          <div className="lg:col-span-5">
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              let&apos;s collaborate
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#7e2853] sm:text-4xl [text-wrap:balance]">
              Open for AI Automation Internships, Workflow Projects &amp; Collaborations
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#29212b]">
              Looking for an enthusiastic BCA graduate focused on AI automation, intelligent
              applications, React &amp; TypeScript web systems, and cloud technologies? Send an
              enquiry anytime — no account required.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#29212b] bg-[#c9ecd8] px-3 py-1.5 font-mono text-[11px] font-bold text-[#29212b] shadow-[2px_2px_0_#29212b] -rotate-1">
              <Clock className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
              <span>Typically replies within 24 hours</span>
            </div>

            {/* Quick Enquiry Opportunity Stickers (mapped to valid existing ENQUIRY_PURPOSES) */}
            <div className="mt-6">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7e2853]">
                Open Opportunities
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(
                  [
                    {
                      label: 'AI Automation Internship',
                      purpose: 'Internship Opportunity',
                      subject: 'AI Automation Internship',
                    },
                    {
                      label: 'Workflow Automation Project',
                      purpose: 'AI/ML Project',
                      subject: 'Workflow Automation Project',
                    },
                    {
                      label: 'AI Development',
                      purpose: 'Software Development',
                      subject: 'AI Development Opportunity',
                    },
                    {
                      label: 'Technical Collaboration',
                      purpose: 'Technical Collaboration',
                      subject: 'Technical Collaboration',
                    },
                  ] as const
                ).map((item) => {
                  const isActive =
                    values.collaborationType === item.purpose &&
                    values.subject === item.subject;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setValues((prev) => ({
                          ...prev,
                          collaborationType: item.purpose,
                          subject: item.subject,
                        }));
                        document.getElementById('contact-message')?.focus();
                      }}
                      className={`rounded-lg border border-[#29212b] px-3 py-1.5 text-xs font-bold transition-transform hover:-translate-y-0.5 ${
                        isActive
                          ? 'bg-[#29212b] text-[#fff19e] shadow-[2px_2px_0_#7e2853]'
                          : 'bg-white text-[#29212b] shadow-[2px_2px_0_#29212b] hover:bg-[#fff19e]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 space-y-3.5 border-t border-[#29212b]/20 pt-5">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${profile.email}`}
                  className="flex items-center gap-2.5 text-sm font-semibold text-[#29212b] hover:text-[#7e2853]"
                >
                  <Mail className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                  <span>{profile.email}</span>
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(profile.email);
                      setCopiedEmail(true);
                      window.setTimeout(() => setCopiedEmail(false), 2200);
                    } catch {
                      // Ignore clipboard failures in restricted contexts
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[#29212b] bg-[#fffaf0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#29212b] shadow-[1px_2px_0_#29212b] hover:bg-[#fff19e]"
                >
                  {copiedEmail ? (
                    <Check className="h-3 w-3 text-[#15803d]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
                  )}
                  <span>{copiedEmail ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <a
                href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 text-sm font-semibold text-[#29212b] hover:text-[#7e2853]"
              >
                <Phone className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                <span className="tabular-nums">{profile.phone}</span>
              </a>
              <div className="flex items-center gap-2.5 text-sm text-[#524656]">
                <MapPin className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                <span>{profile.location}</span>
              </div>
              <div id="social" className="scroll-mt-24 pt-1">
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7e2853]">
                  Find Me Elsewhere
                </p>
                <SocialInlineLinks
                  variant="contact"
                  linkedinUrlOverride={profile.linkedinUrl}
                />
              </div>
            </div>

            {/* Tactile Pinterest Keepsake Card */}
            <div className="paper-card-soft mt-8 flex items-center gap-4 p-3 -rotate-1 transition-transform hover:rotate-0">
              <div className="h-16 w-3 shrink-0 overflow-hidden rounded-full border border-[#29212b]">
                <img
                  src="/assets/aistudio/iPhone_wallpaper_a21cd8b7.jpg"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <img
                src="/assets/aistudio/I_think_so___502dd031.jpg"
                alt="The Chai Story glass illustration"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-16 w-14 shrink-0 rounded-xl border border-[#29212b] object-cover -rotate-2"
              />
              <div>
                <p className="font-handwritten text-xl font-semibold leading-tight text-[#29212b]">
                  always down for chai &amp; building software
                </p>
                <p className="mt-0.5 text-xs text-[#524656]">
                  Guest enquiries work seamlessly; Google sign-in adds verified tracking
                </p>
              </div>
            </div>
          </div>

          {/* Upgraded 8-Field Postcard Contact Form */}
          <div className="lg:col-span-7">
            <form
              noValidate
              onSubmit={handleSubmit}
              className="paper-card relative bg-[#fffaf0] p-6 sm:p-8"
            >
              <span
                aria-hidden="true"
                className="washi-strip pointer-events-none absolute -top-3 left-8 h-6 w-24 -rotate-3 rounded-xs"
              />

              <div
                aria-hidden="true"
                className="postcard-stamp hidden sm:flex absolute top-5 right-5 h-14 w-12 flex-col items-center justify-center rounded-sm rotate-2"
              >
                <Mail className="h-4 w-4 text-[#7e2853]" />
                <span className="mt-0.5 font-mono text-[9px] font-semibold text-[#29212b]">
                  POST
                </span>
              </div>

              <h3 className="font-editorial text-2xl font-semibold text-[#29212b]">
                Send an Enquiry
              </h3>
              <p className="mt-1 font-handwritten text-lg text-[#7e2853]">
                postcard from ahmedabad · direct to krishna&apos;s inbox
              </p>

              {/* Optional Auth & Identity Verification Strip */}
              {authReady && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#29212b]/25 bg-white px-3.5 py-2.5 text-xs">
                  {user ? (
                    <>
                      <span className="flex flex-wrap items-center gap-1.5 font-medium text-[#29212b]">
                        {isVerified ? (
                          <BadgeCheck
                            className="h-4 w-4 shrink-0 text-[#047857]"
                            aria-hidden="true"
                          />
                        ) : (
                          <ShieldAlert
                            className="h-4 w-4 shrink-0 text-[#b45309]"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {isVerified ? 'Verified Google identity:' : 'Unverified session:'}{' '}
                          <strong>{user.email}</strong>
                        </span>
                        {!isVerified && (
                          <a
                            href="#/dashboard"
                            className="ml-1 inline-flex items-center rounded border border-[#29212b] bg-[#fff19e] px-2 py-0.5 text-[10px] font-semibold text-[#7e2853] underline"
                          >
                            Verify in Dashboard
                          </a>
                        )}
                        {isAdmin && (
                          <span className="inline-flex items-center rounded border border-[#29212b] bg-[#ded5ff] px-1.5 py-0.5 text-[10px] font-semibold">
                            Owner
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => void logout()}
                        className="inline-flex items-center gap-1 font-semibold text-[#7e2853] hover:underline"
                      >
                        <LogOut className="h-3 w-3" aria-hidden="true" />
                        <span>Sign out / Switch</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-[#524656]">
                        Sending as guest (no login needed) · Optional{' '}
                        <strong className="text-[#29212b]">Google Sign-In</strong> adds verified badge &amp; live tracking
                      </span>
                      <div className="flex items-center gap-3">
                        <a
                          href="#/login"
                          className="font-semibold text-[#29212b] underline decoration-[#29212b]/40 underline-offset-4 hover:text-[#7e2853]"
                        >
                          Email Sign-In
                        </a>
                        <button
                          type="button"
                          disabled={authLoading}
                          onClick={() => {
                            clearAuthError();
                            void signInWithGoogle();
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-[#7e2853] hover:underline"
                        >
                          <LogIn className="h-3 w-3" aria-hidden="true" />
                          <span>Google Sign-In</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Confirmation Banner */}
              {submittedInfo && (
                <div
                  role="status"
                  data-testid="contact-confirmation-banner"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-[#29212b] bg-[#fff19e] p-4 text-sm text-[#29212b] shadow-[2px_3px_0_#29212b]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#7e2853]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {submittedInfo.emailOnly
                        ? 'Your message was accepted for email delivery to Krishna. Save your reference ID, as this enquiry won’t appear in the online inbox.'
                        : 'Thank you for reaching out! Your message was saved in my inbox.'}
                    </p>
                    <p className="text-xs text-[#29212b]">
                      Reference ID:{' '}
                      <span className="font-mono font-bold">{submittedInfo.referenceId}</span>
                      {!submittedInfo.emailOnly && ' · '}
                      {!submittedInfo.emailOnly && (submittedInfo.isVerifiedSender
                        ? 'Google-verified sender (live tracking enabled below)'
                        : 'Guest enquiry')}

                    </p>
                  </div>
                </div>
              )}

              {(serverError || authError) && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#29212b] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
                >
                  {serverError || authError}
                </div>
              )}

              {/* Hidden Honeypot Anti-Spam Input */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website-hp">Company Website</label>
                <input
                  id="contact-website-hp"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* 1. Full name (required) */}
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#29212b]">
                    Full name <span className="text-[#7e2853]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={FIRESTORE_BOUNDS.senderNameMax}
                    value={values.name}
                    onChange={(e) => {
                      setValues({ ...values, name: e.target.value });
                      if (errors.name) setErrors({ ...errors, name: undefined });
                    }}
                    aria-invalid={Boolean(errors.name)}
                    placeholder="Priya Sharma"
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.name && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* 2. Email address (required) */}
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Email address <span className="text-[#7e2853]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={FIRESTORE_BOUNDS.emailMax}
                    value={values.email}
                    onChange={(e) => {
                      setValues({ ...values, email: e.target.value });
                      if (errors.email) setErrors({ ...errors, email: undefined });
                    }}
                    aria-invalid={Boolean(errors.email)}
                    placeholder="priya@company.com"
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* 3. Company or organization (optional) */}
                <div>
                  <label
                    htmlFor="contact-company"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Company or organization{' '}
                    <span className="font-normal text-[#524656]">(optional)</span>
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    maxLength={FIRESTORE_BOUNDS.companyMax}
                    value={values.company}
                    onChange={(e) => {
                      setValues({ ...values, company: e.target.value });
                      if (errors.company) setErrors({ ...errors, company: undefined });
                    }}
                    aria-invalid={Boolean(errors.company)}
                    placeholder="Acme Labs / Independent"
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.company && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.company}
                    </p>
                  )}
                </div>

                {/* 4. Designation (optional) */}
                <div>
                  <label
                    htmlFor="contact-designation"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Designation{' '}
                    <span className="font-normal text-[#524656]">(optional)</span>
                  </label>
                  <input
                    id="contact-designation"
                    type="text"
                    maxLength={FIRESTORE_BOUNDS.designationMax}
                    value={values.designation}
                    onChange={(e) => {
                      setValues({ ...values, designation: e.target.value });
                      if (errors.designation) setErrors({ ...errors, designation: undefined });
                    }}
                    aria-invalid={Boolean(errors.designation)}
                    placeholder="Engineering Manager / Founder"
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.designation && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.designation}
                    </p>
                  )}
                </div>

                {/* 5. LinkedIn profile URL (optional) */}
                <div>
                  <label
                    htmlFor="contact-linkedin"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    LinkedIn profile URL{' '}
                    <span className="font-normal text-[#524656]">(optional)</span>
                  </label>
                  <input
                    id="contact-linkedin"
                    type="url"
                    maxLength={FIRESTORE_BOUNDS.urlMax}
                    value={values.linkedinUrl}
                    onChange={(e) => {
                      setValues({ ...values, linkedinUrl: e.target.value });
                      if (errors.linkedinUrl) setErrors({ ...errors, linkedinUrl: undefined });
                    }}
                    aria-invalid={Boolean(errors.linkedinUrl)}
                    placeholder="https://www.linkedin.com/in/username"
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.linkedinUrl && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.linkedinUrl}
                    </p>
                  )}
                </div>

                {/* 6. Purpose of contact (required dropdown - exact 9 options) */}
                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Purpose of contact <span className="text-[#7e2853]">*</span>
                  </label>
                  <select
                    id="contact-topic"
                    required
                    value={values.collaborationType}
                    onChange={(e) => {
                      setValues({ ...values, collaborationType: e.target.value });
                      if (errors.collaborationType)
                        setErrors({ ...errors, collaborationType: undefined });
                    }}
                    aria-invalid={Boolean(errors.collaborationType)}
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  >
                    {ENQUIRY_PURPOSES.map((purpose) => (
                      <option key={purpose} value={purpose}>
                        {purpose}
                      </option>
                    ))}
                  </select>
                  {errors.collaborationType && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.collaborationType}
                    </p>
                  )}
                </div>

                {/* 7. Subject (required) */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Subject <span className="text-[#7e2853]">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={FIRESTORE_BOUNDS.subjectMax}
                    value={values.subject}
                    onChange={(e) => {
                      setValues({ ...values, subject: e.target.value });
                      if (errors.subject) setErrors({ ...errors, subject: undefined });
                    }}
                    aria-invalid={Boolean(errors.subject)}
                    placeholder="e.g., AI Automation Internship or Workflow Automation Project"
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.subject && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.subject}
                    </p>
                  )}
                </div>

                {/* 8. Message (required) */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Message <span className="text-[#7e2853]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    maxLength={FIRESTORE_BOUNDS.messageMax}
                    value={values.message}
                    onChange={(e) => {
                      setValues({ ...values, message: e.target.value });
                      if (errors.message) setErrors({ ...errors, message: undefined });
                    }}
                    aria-invalid={Boolean(errors.message)}
                    placeholder="Share details about your role, project timeline, goals, or how you'd like to collaborate..."
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[#991B1B]">
                      {errors.message}
                    </p>
                  )}
                </div>
              </div>

              <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#29212b]/25 bg-[#fffaf0] p-3 text-xs text-[#524656]">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#7e2853]"
                />
                <span>
                  <strong className="text-[#29212b]">Optional AI triage:</strong> Allow an automated category &amp;
                  short summary of my message to help Krishna organize enquiries faster. No automated reply will be
                  sent to you.
                </span>
              </label>

              {/* Submit Row marked with #contact-submit-zone so floating Ask AI tucks away cleanly */}
              <div
                id="contact-submit-zone"
                data-contact-submit-zone="true"
                className="mt-5 flex flex-wrap items-center justify-between gap-3"
              >
                <a
                  href={`mailto:${profile.email}?subject=${encodeURIComponent(
                    values.subject || values.collaborationType || 'Portfolio Enquiry',
                  )}`}
                  className="text-xs font-medium text-[#524656] underline decoration-[#29212b]/30 underline-offset-4 hover:text-[#7e2853]"
                >
                  Prefer plain email? Open mail app ↗
                </a>

                <button
                  type="submit"
                  disabled={submitting}
                  className="paper-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{submitting ? 'Sending Enquiry...' : 'Send Enquiry'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Visitor Sent Inquiries OR Enhanced Private Owner Dashboard / Inbox */}
        {authReady && isVerified && (isAdmin || contactMessages.length > 0) && (
          <div id="contact-inbox" className="mt-14 scroll-mt-24">
            <div className="paper-card bg-white p-6 sm:p-8">
              <div className="flex flex-col gap-4 border-b border-[#29212b]/15 pb-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
                      {isAdmin ? 'owner enquiry desk' : 'tracked enquiries'}
                    </p>
                    <h3 className="mt-0.5 flex items-center gap-2 font-editorial text-2xl font-semibold text-[#29212b]">
                      {isAdmin ? (
                        <>
                          <ShieldCheck className="h-5 w-5 text-[#7e2853]" aria-hidden="true" />
                          <span>Owner Inbox · Enquiry Management</span>
                        </>
                      ) : (
                        <>
                          <Inbox className="h-5 w-5 text-[#7e2853]" aria-hidden="true" />
                          <span>Your Sent Enquiries ({contactMessages.length})</span>
                        </>
                      )}
                    </h3>
                    <p className="mt-1 text-xs text-[#524656]">
                      {isAdmin
                        ? 'Search, filter, prioritize, archive, record private notes, and reply via email. Confidential notes remain invisible to senders.'
                        : 'Track live status updates (New, Read, Replied, Archived) for your verified submissions here.'}
                    </p>
                  </div>
                </div>

                {/* Admin KPI Summary Metrics */}
                {isAdmin && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-lg border border-[#29212b] bg-[#fffaf0] px-3 py-2">
                      <p className="text-[11px] font-medium text-[#524656]">Total</p>
                      <p className="font-editorial text-xl font-semibold text-[#29212b] tabular-nums">
                        {kpis.total}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-2">
                      <p className="text-[11px] font-semibold text-[#29212b]">Unread</p>
                      <p className="font-editorial text-xl font-semibold text-[#29212b] tabular-nums">
                        {kpis.unread}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#ffdfcc] px-3 py-2">
                      <p className="text-[11px] font-medium text-[#29212b]">New</p>
                      <p className="font-editorial text-xl font-semibold text-[#29212b] tabular-nums">
                        {kpis.newCount}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#ded5ff] px-3 py-2">
                      <p className="text-[11px] font-medium text-[#29212b]">Replied</p>
                      <p className="font-editorial text-xl font-semibold text-[#29212b] tabular-nums">
                        {kpis.repliedCount}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#f6b7cb]/65 px-3 py-2">
                      <p className="text-[11px] font-medium text-[#29212b]">Important</p>
                      <p className="font-editorial text-xl font-semibold text-[#29212b] tabular-nums">
                        {kpis.importantCount}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#29212b] bg-[#f3f4f6] px-3 py-2">
                      <p className="text-[11px] font-medium text-[#524656]">Archived</p>
                      <p className="font-editorial text-xl font-semibold text-[#29212b] tabular-nums">
                        {kpis.archivedCount}
                      </p>
                    </div>
                  </div>
                )}

                {/* Admin Search, Purpose Filter & Status Tabs */}
                {isAdmin && (
                  <div className="flex flex-col gap-3 pt-1">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="relative sm:col-span-8">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#524656]"
                          aria-hidden="true"
                        />
                        <label htmlFor="inbox-search-input" className="sr-only">
                          Search enquiries
                        </label>
                        <input
                          id="inbox-search-input"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search name, email, company, subject, reference ID, or message..."
                          className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] py-2 pr-3 pl-9 text-xs text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label htmlFor="inbox-purpose-filter" className="sr-only">
                          Filter by purpose
                        </label>
                        <select
                          id="inbox-purpose-filter"
                          value={purposeFilter}
                          onChange={(e) => setPurposeFilter(e.target.value)}
                          className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2 text-xs font-medium text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                        >
                          <option value="all">All Purposes</option>
                          {COLLABORATION_TOPICS.map((topic) => (
                            <option key={topic} value={topic}>
                              {topic}
                            </option>
                          ))}
                        </select>
                      </div>
                  <label className="sm:col-span-12 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    Owner email alerts
                    <select
                      value={alertFilter}
                      onChange={(event) => setAlertFilter(event.target.value)}
                      className="max-w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3 py-2"
                    >
                      <option value="all">All statuses</option>
                      {Object.entries(ALERT_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-2"
                      role="tablist"
                      aria-label="Filter inbox messages"
                    >
                      {(
                        [
                          { id: 'all', label: `Active (${kpis.total - kpis.archivedCount})` },
                          { id: 'new', label: `New (${kpis.newCount})` },
                          { id: 'read', label: `Read (${kpis.readCount})` },
                          { id: 'replied', label: `Replied (${kpis.repliedCount})` },
                          { id: 'important', label: `Important (${kpis.importantCount})` },
                          { id: 'archived', label: `Archived (${kpis.archivedCount})` },
                        ] as const
                      ).map((tab) => {
                        const active = inboxFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setInboxFilter(tab.id)}
                            className={`rounded-md border border-[#29212b] px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                              active
                                ? 'bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                                : 'bg-[#fffaf0] text-[#524656] hover:bg-[#f6b7cb]/40'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {inboxActionFeedback && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-[#29212b] bg-[#fff19e] px-4 py-2.5 text-xs font-semibold text-[#29212b]"
                >
                  {inboxActionFeedback}
                </div>
              )}

              {messagesLoading ? (
                <div className="flex items-center gap-2 py-8 text-sm text-[#524656]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#7e2853]" aria-hidden="true" />
                  <span>Loading enquiries from Firestore...</span>
                </div>
              ) : filteredInbox.length === 0 ? (
                <div className="py-10 text-center">
                  <Inbox className="mx-auto h-7 w-7 text-[#7e2853]" aria-hidden="true" />
                  <p className="mt-2 font-editorial text-lg font-semibold text-[#29212b]">
                    {isAdmin
                      ? searchQuery.trim() || purposeFilter !== 'all' || alertFilter !== 'all'
                        ? 'No matching enquiries found'
                        : inboxFilter === 'all'
                          ? 'No active enquiries yet'
                          : `No ${inboxFilter} enquiries right now`
                      : 'No enquiries submitted yet'}
                  </p>
                  <p className="mt-1 text-xs text-[#524656]">
                    New enquiries submitted via the form appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {filteredInbox.map((msg) => {
                    const isBusy = busyMessageId === msg.id;
                    const draftNote = replyDrafts[msg.id] ?? adminMessageNotes[msg.id] ?? '';
                    const validLinkedin =
                      msg.linkedinUrl && isSafeExternalUrl(msg.linkedinUrl)
                        ? msg.linkedinUrl
                        : '';

                    return (
                      <article
                        key={msg.id}
                        className={`paper-card-soft p-4 sm:p-5 ${
                          msg.isImportant ? 'bg-[#fffdf0]' : 'bg-[#fffaf0]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded border border-[#29212b]/40 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#29212b]">
                                {msg.referenceId}
                              </span>
                              <StatusLabel status={msg.status} />
                              {isAdmin && <VerificationIdentityBadge msg={msg} />}
                          {isAdmin && (
                            <span className={`rounded px-2 py-1 text-xs font-semibold ${
                              msg.emailNotificationStatus === 'sent' ? 'bg-[#c9ecd8]' :
                              msg.emailNotificationStatus === 'failed' || msg.emailNotificationStatus === 'not_configured'
                                ? 'bg-[#f6b7cb]' : 'bg-[#fff19e]'
                            }`}>
                              Email alert · {ALERT_LABELS[msg.emailNotificationStatus ?? 'unknown']}
                            </span>
                          )}
                              {msg.isImportant && (
                                <span className="inline-flex items-center gap-1 rounded border border-[#29212b] bg-[#f6b7cb] px-2 py-0.5 text-[11px] font-semibold text-[#29212b]">
                                  <Star className="h-3 w-3 fill-[#7e2853] text-[#7e2853]" aria-hidden="true" />
                                  <span>Important</span>
                                </span>
                              )}
                              {isAdmin && msg.aiCategory && (
                                <span
                                  title={msg.aiSummary || 'AI triage category (generated with visitor consent)'}
                                  className="inline-flex items-center gap-1 rounded border border-[#29212b] bg-[#dfd1fa] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#29212b]"
                                >
                                  AI: {msg.aiCategory}
                                </span>
                              )}
                            </div>

                            {isAdmin && msg.aiSummary && (
                              <p className="rounded-md border border-[#29212b]/20 bg-[#dfd1fa]/35 px-2.5 py-1.5 text-[11px] text-[#433747]">
                                <strong>AI Triage Summary:</strong> {msg.aiSummary}
                              </p>
                            )}

                            <h4 className="font-editorial text-lg font-semibold text-[#29212b]">
                              {msg.subject || msg.purpose}
                            </h4>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#524656]">
                              <span className="font-semibold text-[#29212b]">{msg.senderName}</span>
                              <span aria-hidden="true">·</span>
                              <a
                                href={`mailto:${msg.senderEmail}`}
                                className="font-medium text-[#7e2853] hover:underline"
                              >
                                {msg.senderEmail}
                              </a>
                              <span aria-hidden="true">·</span>
                              <span className="rounded border border-[#29212b]/25 bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#29212b]">
                                {msg.purpose}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{formatTimestamp(msg.createdAtMs)}</span>
                            </div>

                            {(msg.company || msg.designation || validLinkedin) && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#524656]">
                                {msg.company && (
                                  <span className="inline-flex items-center gap-1">
                                    <Building2 className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                                    <span>{msg.company}</span>
                                  </span>
                                )}
                                {msg.designation && (
                                  <span className="inline-flex items-center gap-1">
                                    <Briefcase className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                                    <span>{msg.designation}</span>
                                  </span>
                                )}
                                {validLinkedin && (
                                  <a
                                    href={validLinkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[#7e2853] hover:underline"
                                  >
                                    <span>LinkedIn Profile</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isAdmin && (
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-pressed={msg.isImportant}
                                aria-label={
                                  msg.isImportant
                                    ? `Unmark ${msg.senderName}'s enquiry as important`
                                    : `Mark ${msg.senderName}'s enquiry as important`
                                }
                                onClick={() => void handleToggleImportant(msg)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
                                  msg.isImportant
                                    ? 'border-[#29212b] bg-[#fff19e] text-[#29212b]'
                                    : 'border-[#29212b]/25 bg-white text-[#524656] hover:bg-[#fff19e]/50'
                                }`}
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    msg.isImportant ? 'fill-[#7e2853] text-[#7e2853]' : ''
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className="hidden sm:inline">
                                  {msg.isImportant ? 'Starred' : 'Star'}
                                </span>
                              </button>
                            )}

                            {confirmDeleteId === msg.id ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDelete(msg.id)}
                                  className="rounded-md border border-[#29212b] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#991B1B]"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-xs font-medium text-[#524656] hover:text-[#29212b]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(msg.id)}
                                aria-label={`Delete enquiry from ${msg.senderName}`}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#524656] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap rounded-lg border border-[#29212b]/15 bg-white p-3.5 text-sm leading-relaxed text-[#29212b]">
                          {msg.message}
                        </p>

                        {/* Admin private reply notes & workflow controls */}
                        {isAdmin && (
                          <div className="mt-4 space-y-3 border-t border-[#29212b]/15 pt-3.5">
                            <div>
                              <label
                                htmlFor={`reply-note-${msg.id}`}
                                className="block text-xs font-semibold text-[#29212b]"
                              >
                                Private admin note (excluded from email replies)
                              </label>
                              <textarea
                                id={`reply-note-${msg.id}`}
                                rows={2}
                                maxLength={FIRESTORE_BOUNDS.adminReplyNoteMax}
                                value={draftNote}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [msg.id]: e.target.value,
                                  }))
                                }
                                placeholder="Write a private follow-up note..."
                                className="mt-1.5 w-full rounded-lg border border-[#29212b]/35 bg-white px-3 py-2 text-xs text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                              />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                              <div className="flex flex-wrap items-center gap-2">
                                {msg.status === 'new' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleAdminUpdate(msg, 'read')}
                                    className="paper-btn-secondary px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                                  >
                                    Mark as Read
                                  </button>
                                )}

                                {msg.status !== 'archived' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleAdminUpdate(msg, 'replied')}
                                    className="paper-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
                                  >
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      {msg.status === 'replied'
                                        ? 'Update Private Note'
                                        : 'Save Note & Mark Replied'}
                                    </span>
                                  </button>
                                )}

                                {msg.status !== 'archived' ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleAdminUpdate(msg, 'archived')}
                                    className="paper-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                                  >
                                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Archive</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleAdminUpdate(msg, 'read')}
                                    className="paper-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                                  >
                                    <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Unarchive</span>
                                  </button>
                                )}
                              </div>

                              <a
                                href={buildAdminMailtoReplyHref(msg, profile.name)}
                                className="paper-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
                              >
                                <Reply className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                                <span>Reply via Email</span>
                              </a>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
