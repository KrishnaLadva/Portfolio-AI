import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Inbox,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Reply,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ContactFormErrors, ContactFormValues, ProfileData } from '../types/portfolio';
import { hasValidationErrors, validateContactForm } from '../utils/portfolioLogic';
import { useFirebase } from '../contexts/FirebaseContext';
import { extractFriendlyFirestoreMessage } from '../lib/firebase';
import {
  COLLABORATION_TOPICS,
  FIRESTORE_BOUNDS,
  buildAdminMailtoReplyHref,
  type ContactMessageRecord,
  type ContactMessageStatus,
} from '../utils/firebaseSchema';

interface ContactSectionProps {
  profile: ProfileData;
}

const INITIAL_VALUES: ContactFormValues = {
  name: '',
  email: '',
  collaborationType: 'Digital Marketing Internship',
  message: '',
};

type InboxFilter = 'all' | ContactMessageStatus;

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

function StatusLabel({ status }: { status: ContactMessageStatus }) {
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
        Seen by Krishna
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded border border-[#29212b] bg-[#fff19e] px-2 py-0.5 text-[11px] font-semibold text-[#29212b]">
      New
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
    refreshVerificationStatus,
    logout,
    contactMessages,
    adminMessageNotes,
    messagesLoading,
    submitContactMessage,
    updateContactMessageStatus,
    deleteContactMessage,
  } = useFirebase();

  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  // Inbox UI state
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyMessageId, setBusyMessageId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [inboxActionFeedback, setInboxActionFeedback] = useState<string | null>(null);

  // Auto-prefill empty contact inputs from verified Google account
  useEffect(() => {
    if (!user) return;
    setValues((prev) => ({
      ...prev,
      name: prev.name.trim() ? prev.name : (user.displayName || '').slice(0, FIRESTORE_BOUNDS.senderNameMax),
      email: prev.email.trim() ? prev.email : (user.email || '').slice(0, FIRESTORE_BOUNDS.emailMax),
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validation = validateContactForm(values);
    setErrors(validation);
    setServerError('');
    clearAuthError();

    if (hasValidationErrors(validation)) {
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (activeUser && !activeUser.emailVerified) {
        const verifiedNow = await refreshVerificationStatus();
        if (!verifiedNow) {
          setServerError(
            'Please verify your email address in your Dashboard (or click "Switch account" to use Google Sign-In) before sending.',
          );
          return;
        }
      } else if (!activeUser) {
        activeUser = await signInWithGoogle();
      }
      if (!activeUser || !activeUser.emailVerified) {
        return;
      }

      const result = await submitContactMessage(values, activeUser);
      setSubmittedRef(result.id.slice(0, 8).toUpperCase());
      setValues({
        ...INITIAL_VALUES,
        name: (activeUser.displayName || '').slice(0, FIRESTORE_BOUNDS.senderNameMax),
        email: (activeUser.email || '').slice(0, FIRESTORE_BOUNDS.emailMax),
      });
      setErrors({});
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to send message to Firestore.');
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
      setInboxActionFeedback(
        nextStatus === 'replied'
          ? `Saved private admin note for ${msg.senderName} & marked Replied.`
          : `Marked ${msg.senderName}'s inquiry as Read.`,
      );
      window.setTimeout(() => setInboxActionFeedback(null), 3200);
    } catch (err) {
      setServerError(
        extractFriendlyFirestoreMessage(err, 'Unable to update inquiry status right now.'),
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

  const filteredInbox =
    inboxFilter === 'all'
      ? contactMessages
      : contactMessages.filter((item) => item.status === inboxFilter);

  const countByStatus = {
    all: contactMessages.length,
    new: contactMessages.filter((m) => m.status === 'new').length,
    read: contactMessages.filter((m) => m.status === 'read').length,
    replied: contactMessages.filter((m) => m.status === 'replied').length,
  };

  return (
    <section id="contact" className="paper-dots-bg scroll-mt-24 py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Direct Contact Info */}
          <div className="lg:col-span-5">
            <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
              let&apos;s collaborate
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#7e2853] sm:text-4xl [text-wrap:balance]">
              Open for Digital Marketing Internships &amp; Creative Collaborations
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#29212b]">
              Looking for a motivated BCA graduate with creative social media instincts, SEO
              foundations, AI workflow curiosity, and full-stack web literacy? Reach out directly.
            </p>

            <div className="mt-8 space-y-4 border-t border-[#29212b]/20 pt-6">
              <a
                href={`mailto:${profile.email}`}
                className="flex items-center gap-3 text-sm font-semibold text-[#29212b] hover:text-[#7e2853]"
              >
                <Mail className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                <span>{profile.email}</span>
              </a>
              <a
                href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-3 text-sm font-semibold text-[#29212b] hover:text-[#7e2853]"
              >
                <Phone className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                <span className="tabular-nums">{profile.phone}</span>
              </a>
              <div className="flex items-center gap-3 text-sm text-[#524656]">
                <MapPin className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                <span>{profile.location}</span>
              </div>
              {profile.linkedinUrl.trim() ? (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-[#7e2853] underline underline-offset-4 hover:text-[#29212b]"
                >
                  <span>Connect on LinkedIn</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <a
                  href="#about"
                  className="inline-flex items-center gap-1.5 pt-2 text-xs font-medium text-[#524656] underline decoration-[#29212b]/40 underline-offset-4 hover:text-[#7e2853]"
                >
                  <span>Add exact LinkedIn profile URL in About → Edit Profile</span>
                </a>
              )}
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
                  always down for chai &amp; campaign ideas
                </p>
                <p className="mt-0.5 text-xs text-[#524656]">
                  Google-verified inquiries save to Firestore with live reply status
                </p>
              </div>
            </div>
          </div>

          {/* Validated Postcard Contact Form */}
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
                Send a Message
              </h3>
              <p className="mt-1 font-handwritten text-lg text-[#7e2853]">
                postcard from ahmedabad · saved in firestore inbox
              </p>

              {/* Auth Status Strip */}
              {authReady && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#29212b]/25 bg-white px-3.5 py-2.5 text-xs">
                  {user ? (
                    <>
                      <span className="font-medium text-[#29212b]">
                        Signed in as <strong>{user.email}</strong>
                        {!isVerified && (
                          <a
                            href="#/dashboard"
                            className="ml-2 inline-flex items-center gap-1 rounded border border-[#29212b] bg-[#fff19e] px-2 py-0.5 text-[10px] font-semibold text-[#7e2853] underline"
                          >
                            Verify email to send
                          </a>
                        )}
                        {isAdmin && (
                          <span className="ml-2 inline-flex items-center gap-1 rounded border border-[#29212b] bg-[#ded5ff] px-1.5 py-0.5 text-[10px] font-semibold">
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
                        <span>Switch account</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-[#524656]">
                        Verify with Google or your account to send &amp; track replies here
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

              {submittedRef && (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-[#29212b] bg-[#fff19e] p-4 text-sm text-[#29212b] shadow-[2px_3px_0_#29212b]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#7e2853]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">Thank you! Your inquiry is saved in Krishna&apos;s inbox.</p>
                    <p className="mt-0.5 text-xs">
                      Reference: {submittedRef} · Watch your inquiry status update below once
                      Krishna reads or replies.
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

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#29212b]">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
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
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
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
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Collaboration Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={values.collaborationType}
                    onChange={(e) => {
                      setValues({ ...values, collaborationType: e.target.value });
                      if (errors.collaborationType)
                        setErrors({ ...errors, collaborationType: undefined });
                    }}
                    aria-invalid={Boolean(errors.collaborationType)}
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  >
                    {COLLABORATION_TOPICS.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                  {errors.collaborationType && (
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                      {errors.collaborationType}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-[#29212b]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    maxLength={FIRESTORE_BOUNDS.messageMax}
                    value={values.message}
                    onChange={(e) => {
                      setValues({ ...values, message: e.target.value });
                      if (errors.message) setErrors({ ...errors, message: undefined });
                    }}
                    aria-invalid={Boolean(errors.message)}
                    placeholder="Share details about the internship, project, or opportunity..."
                    className="mt-1.5 w-full rounded-lg border border-[#29212b]/40 bg-white px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                      {errors.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={`mailto:${profile.email}?subject=${encodeURIComponent(values.collaborationType || 'Portfolio Inquiry')}`}
                  className="text-xs font-medium text-[#524656] underline decoration-[#29212b]/30 underline-offset-4 hover:text-[#7e2853]"
                >
                  Prefer plain email? Open mail app ↗
                </a>

                <button
                  type="submit"
                  disabled={submitting || authLoading}
                  className="paper-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold disabled:opacity-60"
                >
                  {(submitting || authLoading) && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  {!isVerified && !submitting && (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? 'Saving Inquiry...'
                      : isVerified
                        ? "Let's Collaborate"
                        : user
                          ? 'Verify Email to Send'
                          : 'Sign in with Google & Send'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Visitor Sent Inquiries OR Owner Reply Inbox */}
        {authReady && isVerified && (isAdmin || contactMessages.length > 0) && (
          <div id="contact-inbox" className="mt-14 scroll-mt-24">
            <div className="paper-card bg-white p-6 sm:p-8">
              <div className="flex flex-col gap-4 border-b border-[#29212b]/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-handwritten text-xl font-semibold text-[#7e2853]">
                    {isAdmin ? 'owner response desk' : 'tracked inquiries'}
                  </p>
                  <h3 className="mt-0.5 flex items-center gap-2 font-editorial text-2xl font-semibold text-[#29212b]">
                    {isAdmin ? (
                      <>
                        <ShieldCheck className="h-5 w-5 text-[#7e2853]" aria-hidden="true" />
                        <span>Owner Inbox · Incoming Messages</span>
                      </>
                    ) : (
                      <>
                        <Inbox className="h-5 w-5 text-[#7e2853]" aria-hidden="true" />
                        <span>Your Sent Inquiries ({contactMessages.length})</span>
                      </>
                    )}
                  </h3>
                  <p className="mt-1 text-xs text-[#524656]">
                    {isAdmin
                      ? 'Update inquiry status, store private admin-only notes, or click Reply via Email.'
                      : 'Track live status updates (New, Seen by Krishna, Replied) for your sent inquiries here.'}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter inbox messages">
                    {(['all', 'new', 'read', 'replied'] as const).map((tab) => {
                      const active = inboxFilter === tab;
                      const label =
                        tab === 'all'
                          ? 'All'
                          : tab === 'new'
                            ? 'New'
                            : tab === 'read'
                              ? 'Read'
                              : 'Replied';
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setInboxFilter(tab)}
                          className={`rounded-md border border-[#29212b] px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                            active
                              ? 'bg-[#fff19e] text-[#29212b] shadow-[2px_2px_0_#29212b]'
                              : 'bg-[#fffaf0] text-[#524656] hover:bg-[#f6b7cb]/40'
                          }`}
                        >
                          {label} ({countByStatus[tab]})
                        </button>
                      );
                    })}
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
                  <span>Loading messages from Firestore...</span>
                </div>
              ) : filteredInbox.length === 0 ? (
                <div className="py-10 text-center">
                  <Inbox className="mx-auto h-7 w-7 text-[#7e2853]" aria-hidden="true" />
                  <p className="mt-2 font-editorial text-lg font-semibold text-[#29212b]">
                    {isAdmin
                      ? inboxFilter === 'all'
                        ? 'No contact messages yet'
                        : `No ${inboxFilter} messages right now`
                      : 'No inquiries submitted yet'}
                  </p>
                  <p className="mt-1 text-xs text-[#524656]">
                    New inquiries submitted via the postcard form appear here immediately.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {filteredInbox.map((msg) => {
                    const isBusy = busyMessageId === msg.id;
                    const draftNote = replyDrafts[msg.id] ?? adminMessageNotes[msg.id] ?? '';
                    return (
                      <article
                        key={msg.id}
                        className="paper-card-soft bg-[#fffaf0] p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h4 className="font-editorial text-lg font-semibold text-[#29212b]">
                                {msg.senderName}
                              </h4>
                              <StatusLabel status={msg.status} />
                            </div>
                            <p className="mt-0.5 text-xs text-[#524656]">
                              <span>{msg.senderEmail}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="font-medium text-[#7e2853]">
                                {msg.collaborationType}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span className="tabular-nums">{formatTimestamp(msg.createdAtMs)}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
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
                                aria-label={`Delete inquiry from ${msg.senderName}`}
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
                                Private Admin Note (admin-only — used to prefill Reply via Email)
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
                                placeholder="Write a brief reply note or next step..."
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
                                    Mark Read
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleAdminUpdate(msg, 'replied')}
                                  className="paper-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>
                                    {msg.status === 'replied'
                                      ? 'Update Reply Note'
                                      : 'Save Note & Mark Replied'}
                                  </span>
                                </button>
                              </div>

                              <a
                                href={buildAdminMailtoReplyHref(msg, profile.name, draftNote)}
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
