import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  EyeOff,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import type {
  BlogComment,
  BlogCommentChallenge,
  BlogCommentFormErrors,
  BlogCommentStatus,
  BlogModerationCounts,
} from '../types/blog';
import {
  formatCommentDate,
  hasCommentValidationErrors,
  validateCommentForm,
} from '../utils/blogCommentLogic';

interface StoredReceipt {
  id: string;
  receipt: string;
}

interface BlogCommentsSectionProps {
  slug: string;
}

const RECEIPTS_STORAGE_KEY = 'kl_blog_comment_receipts_v1';

function readStoredReceipts(): StoredReceipt[] {
  try {
    const raw = window.localStorage.getItem(RECEIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredReceipt =>
        Boolean(item) && typeof item.id === 'string' && typeof item.receipt === 'string',
    );
  } catch {
    return [];
  }
}

function saveStoredReceipt(entry: StoredReceipt): void {
  try {
    const current = readStoredReceipts().filter((item) => item.id !== entry.id);
    const updated = [entry, ...current].slice(0, 30);
    window.localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export default function BlogCommentsSection({ slug }: BlogCommentsSectionProps) {
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [counts, setCounts] = useState<BlogModerationCounts>({
    approved: 0,
    pending: 0,
    hidden: 0,
  });
  const [loadingComments, setLoadingComments] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [challenge, setChallenge] = useState<BlogCommentChallenge | null>(null);
  const [loadingChallenge, setLoadingChallenge] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [message, setMessage] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [website, setWebsite] = useState('');
  const [formErrors, setFormErrors] = useState<BlogCommentFormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitNotice, setSubmitNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Moderation state: Bearer token is stored strictly in React memory (never localStorage)
  const [modPanelOpen, setModPanelOpen] = useState(false);
  const [modMode, setModMode] = useState<'env' | 'claimed' | 'unclaimed'>('unclaimed');
  const [modToken, setModToken] = useState<string | null>(null);
  const [modPasscode, setModPasscode] = useState('');
  const [modError, setModError] = useState('');
  const [modBusy, setModBusy] = useState(false);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchChallenge = useCallback(async () => {
    setLoadingChallenge(true);
    try {
      const res = await fetch('/api/blog/challenge');
      if (!res.ok) throw new Error('Unable to load verification check.');
      const data = (await res.json()) as BlogCommentChallenge;
      setChallenge(data);
      setChallengeAnswer('');
    } catch {
      setChallenge(null);
    } finally {
      setLoadingChallenge(false);
    }
  }, []);

  const fetchModerationStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/blog/moderation/status');
      if (!res.ok) return;
      const data = (await res.json()) as { mode?: 'env' | 'claimed' | 'unclaimed' };
      if (data.mode) {
        setModMode(data.mode);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchComments = useCallback(
    async (overrideToken?: string | null) => {
      setLoadingComments(true);
      setLoadError('');
      try {
        const tokenToUse = overrideToken !== undefined ? overrideToken : modToken;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (tokenToUse) {
          headers.Authorization = `Bearer ${tokenToUse}`;
        }

        const res = await fetch('/api/blog/comments/list', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            slug,
            receipts: readStoredReceipts(),
          }),
        });

        if (!res.ok) {
          throw new Error('Could not load reader notes right now.');
        }

        const data = (await res.json()) as {
          comments: BlogComment[];
          counts: BlogModerationCounts;
          isModerator: boolean;
        };

        setComments(Array.isArray(data.comments) ? data.comments : []);
        setCounts(data.counts ?? { approved: 0, pending: 0, hidden: 0 });
        if (tokenToUse && !data.isModerator) {
          setModToken(null);
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Unable to load notes.');
      } finally {
        setLoadingComments(false);
      }
    },
    [slug, modToken],
  );

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    void fetchChallenge();
    void fetchModerationStatus();
  }, [fetchChallenge, fetchModerationStatus]);

  async function handleCommentSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError('');
    setSubmitNotice('');

    const validation = validateCommentForm({
      authorName,
      authorRole,
      message,
      challengeAnswer,
      website,
    });
    setFormErrors(validation);
    if (hasCommentValidationErrors(validation)) {
      return;
    }

    if (!challenge?.challengeToken) {
      setSubmitError('Verification check is unavailable. Please refresh it and try again.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/blog/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          authorName: authorName.trim(),
          authorRole: authorRole.trim(),
          message: message.trim(),
          website,
          challengeToken: challenge.challengeToken,
          challengeAnswer: challengeAnswer.trim(),
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        comment?: BlogComment;
        receipt?: string;
        moderationNotice?: string;
      };

      if (!res.ok || !payload.comment || !payload.receipt) {
        setSubmitError(payload.error || 'Could not submit your note. Please try again.');
        void fetchChallenge();
        return;
      }

      saveStoredReceipt({ id: payload.comment.id, receipt: payload.receipt });
      setAuthorName('');
      setAuthorRole('');
      setMessage('');
      setChallengeAnswer('');
      setWebsite('');
      setFormErrors({});
      setSubmitNotice(
        payload.moderationNotice ||
          'Note submitted! It is marked Pending review until approved by the author.',
      );

      await Promise.all([fetchComments(), fetchChallenge()]);
    } catch {
      setSubmitError('Network issue while saving your note. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleModAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setModError('');
    const trimmed = modPasscode.trim();
    if (!trimmed) {
      setModError('Please enter a passcode.');
      return;
    }
    if (modMode === 'unclaimed' && trimmed.length < 6) {
      setModError('Passcode must be at least 6 characters.');
      return;
    }

    setModBusy(true);
    try {
      const endpoint =
        modMode === 'unclaimed' ? '/api/blog/moderation/setup' : '/api/blog/moderation/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });

      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.token) {
        setModError(data.error || 'Authentication failed.');
        if (res.status === 409) {
          void fetchModerationStatus();
        }
        return;
      }

      setModToken(data.token);
      setModPasscode('');
      if (modMode === 'unclaimed') {
        setModMode('claimed');
      }
      await fetchComments(data.token);
    } catch {
      setModError('Could not reach moderation server.');
    } finally {
      setModBusy(false);
    }
  }

  function handleLockModeration() {
    setModToken(null);
    setConfirmDeleteId(null);
    setModError('');
    void fetchComments(null);
  }

  async function handleModerateStatus(commentId: string, nextStatus: BlogCommentStatus) {
    if (!modToken) return;
    setActiveActionId(commentId);
    setModError('');
    try {
      const res = await fetch(`/api/blog/comments/${encodeURIComponent(commentId)}/moderate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${modToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (res.status === 401) {
          setModToken(null);
        }
        setModError(data.error || 'Could not update moderation status.');
        return;
      }

      await fetchComments(modToken);
    } catch {
      setModError('Could not update comment status.');
    } finally {
      setActiveActionId(null);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!modToken) return;
    setActiveActionId(commentId);
    setModError('');
    try {
      const res = await fetch(`/api/blog/comments/${encodeURIComponent(commentId)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${modToken}`,
        },
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (res.status === 401) {
          setModToken(null);
        }
        setModError(data.error || 'Could not remove comment.');
        return;
      }

      setConfirmDeleteId(null);
      await fetchComments(modToken);
    } catch {
      setModError('Could not delete comment.');
    } finally {
      setActiveActionId(null);
    }
  }

  const isModerator = Boolean(modToken);

  return (
    <section
      id="reader-notes"
      aria-labelledby="reader-notes-heading"
      className="mt-14 pt-10 border-t border-[#E6E1D8]"
    >
      <div className="relative rounded-2xl border-2 border-[#18181B] bg-white p-5 shadow-[6px_6px_0px_0px_#E6E1D8] sm:p-7">
        {/* Subtle Scrapbook Tape Detail */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 left-8 h-5 w-20 -rotate-2 rounded-xs border border-[#D4CEC3] bg-[#F5F0E6]/90"
        />

        {/* Header & Basic Moderation Indicators */}
        <div className="flex flex-col gap-4 border-b border-[#E6E1D8] pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-handwritten text-2xl font-semibold text-[#2563EB]">
              reader notes &amp; feedback
            </p>
            <h2
              id="reader-notes-heading"
              className="mt-0.5 font-editorial text-2xl font-semibold tracking-tight text-[#18181B]"
            >
              Notes from Readers
            </h2>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#52525B]">
              <span className="inline-flex items-center gap-1.5 text-[#18181B]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Protected by author moderation</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#15803D]">{counts.approved} Approved</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#B45309]">{counts.pending} Pending review</span>
              {isModerator && counts.hidden > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-[#71717A]">{counts.hidden} Hidden</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setModPanelOpen((prev) => !prev);
              setModError('');
            }}
            aria-expanded={modPanelOpen}
            aria-controls="author-moderation-panel"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 self-start ${
              isModerator
                ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#D4CEC3] bg-[#FAF8F5] text-[#18181B] hover:border-[#18181B]'
            }`}
          >
            {isModerator ? (
              <>
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Moderation Unlocked</span>
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
                <span>Author Moderation</span>
              </>
            )}
          </button>
        </div>

        {/* Protected Author Moderation Drawer */}
        {modPanelOpen && (
          <div
            id="author-moderation-panel"
            className="mt-5 rounded-xl border border-[#D4CEC3] bg-[#FAF8F5] p-4"
          >
            {isModerator ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#18181B]">
                    Moderation mode active
                  </p>
                  <p className="mt-0.5 text-xs text-[#52525B]">
                    All pending, approved, and hidden notes are visible below. Approve notes to publish them publicly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLockModeration}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#18181B] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F2EFE9] whitespace-nowrap shrink-0 self-start"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lock Moderation</span>
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleModAuthSubmit(e)} className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-[#18181B]">
                    {modMode === 'unclaimed'
                      ? 'Set Author Moderation Passcode'
                      : 'Unlock Author Moderation'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#52525B]">
                    {modMode === 'unclaimed'
                      ? 'First-time setup: choose a private passcode (at least 6 characters) to protect comment approvals.'
                      : 'Enter your author passcode to review, approve, hide, or remove reader notes.'}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label htmlFor="blog-mod-passcode" className="sr-only">
                    Moderator passcode
                  </label>
                  <input
                    id="blog-mod-passcode"
                    type="password"
                    value={modPasscode}
                    onChange={(e) => setModPasscode(e.target.value)}
                    placeholder={
                      modMode === 'unclaimed'
                        ? 'Create a private passcode (6+ chars)'
                        : 'Enter author passcode'
                    }
                    autoComplete={modMode === 'unclaimed' ? 'new-password' : 'current-password'}
                    className="w-full rounded-lg border border-[#D4CEC3] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#2563EB] focus:outline-none sm:max-w-xs"
                  />
                  <button
                    type="submit"
                    disabled={modBusy}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {modBusy
                        ? 'Verifying...'
                        : modMode === 'unclaimed'
                        ? 'Save Passcode'
                        : 'Unlock'}
                    </span>
                  </button>
                </div>

                {modError && (
                  <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                    {modError}
                  </p>
                )}
              </form>
            )}
          </div>
        )}

        {isModerator && !modPanelOpen && modError && (
          <p role="alert" className="mt-4 text-xs font-medium text-[#B91C1C]">
            {modError}
          </p>
        )}

        {/* Reader Feedback Form (Protected by Math Check, Honeypot & Pending Queue) */}
        <form onSubmit={(e) => void handleCommentSubmit(e)} noValidate className="mt-6 space-y-4">
          {/* Honeypot field hidden from human users */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="comment-website">Website</label>
            <input
              id="comment-website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="comment-author-name"
                className="block text-xs font-semibold uppercase tracking-wide text-[#52525B]"
              >
                Your Name <span className="text-[#2563EB]">*</span>
              </label>
              <input
                id="comment-author-name"
                type="text"
                maxLength={60}
                value={authorName}
                onChange={(e) => {
                  setAuthorName(e.target.value);
                  if (formErrors.authorName) {
                    setFormErrors((prev) => ({ ...prev, authorName: undefined }));
                  }
                }}
                placeholder="e.g., Riya Patel"
                className="mt-1.5 w-full rounded-lg border border-[#D4CEC3] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              {formErrors.authorName && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {formErrors.authorName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="comment-author-role"
                className="block text-xs font-semibold uppercase tracking-wide text-[#52525B]"
              >
                Role or City <span className="font-normal text-[#71717A]">(Optional)</span>
              </label>
              <input
                id="comment-author-role"
                type="text"
                maxLength={60}
                value={authorRole}
                onChange={(e) => {
                  setAuthorRole(e.target.value);
                  if (formErrors.authorRole) {
                    setFormErrors((prev) => ({ ...prev, authorRole: undefined }));
                  }
                }}
                placeholder="e.g., Product Designer · Ahmedabad"
                className="mt-1.5 w-full rounded-lg border border-[#D4CEC3] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              {formErrors.authorRole && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {formErrors.authorRole}
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="comment-message"
                className="block text-xs font-semibold uppercase tracking-wide text-[#52525B]"
              >
                Your Feedback <span className="text-[#2563EB]">*</span>
              </label>
              <span className="text-[11px] font-mono text-[#71717A] tabular-nums">
                {message.trim().length}/1000
              </span>
            </div>
            <textarea
              id="comment-message"
              rows={3}
              maxLength={1000}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (formErrors.message) {
                  setFormErrors((prev) => ({ ...prev, message: undefined }));
                }
              }}
              placeholder="Share a thought, a question about Pier 25, or feedback on this note..."
              className="mt-1.5 w-full rounded-lg border border-[#D4CEC3] bg-[#FAF8F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#18181B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            {formErrors.message && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {formErrors.message}
              </p>
            )}
          </div>

          {/* Human Check & Submit Bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] p-3.5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="comment-challenge-answer"
                  className="text-xs font-semibold text-[#18181B]"
                >
                  Quick human check:{' '}
                  <span className="font-mono text-[#2563EB]">
                    {challenge ? challenge.prompt : 'Loading...'}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => void fetchChallenge()}
                  disabled={loadingChallenge}
                  aria-label="Refresh verification question"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52525B] hover:text-[#18181B]"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${loadingChallenge ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>New</span>
                </button>
              </div>
              <input
                id="comment-challenge-answer"
                type="text"
                inputMode="numeric"
                value={challengeAnswer}
                onChange={(e) => {
                  setChallengeAnswer(e.target.value);
                  if (formErrors.challengeAnswer) {
                    setFormErrors((prev) => ({ ...prev, challengeAnswer: undefined }));
                  }
                }}
                placeholder="Enter number"
                className="mt-1.5 w-full rounded-lg border border-[#D4CEC3] bg-white px-3 py-2 text-sm text-[#18181B] tabular-nums focus:border-[#2563EB] focus:outline-none sm:max-w-[160px]"
              />
              {formErrors.challengeAnswer && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {formErrors.challengeAnswer}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !challenge}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#18181B] px-5 py-2.5 text-sm font-medium text-white shadow-[3px_3px_0px_0px_#2563EB] transition-colors hover:bg-[#2563EB] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Submitting...' : 'Submit Feedback'}</span>
            </button>
          </div>

          <p className="text-xs text-[#71717A]">
            To prevent spam, new notes enter a <span className="font-medium text-[#52525B]">Pending review</span> queue until approved by Krishna.
          </p>

          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
            >
              {submitError}
            </div>
          )}

          {submitNotice && (
            <div
              role="status"
              className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-xs font-medium text-[#15803D]"
            >
              {submitNotice}
            </div>
          )}
        </form>

        {/* Visible Notes List */}
        <div className="mt-7 border-t border-[#E6E1D8] pt-6">
          {loadingComments ? (
            <p className="text-sm text-[#71717A]">Loading reader notes...</p>
          ) : loadError ? (
            <p role="alert" className="text-sm text-[#B91C1C]">
              {loadError}
            </p>
          ) : comments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4CEC3] bg-[#FAF8F5] px-5 py-6 text-center">
              <p className="font-editorial text-lg font-medium text-[#18181B]">
                No approved notes yet.
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                Be the first to leave thoughtful feedback above—new submissions appear after author review.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {comments.map((comment) => {
                const isBusy = activeActionId === comment.id;
                const confirmingDelete = confirmDeleteId === comment.id;
                return (
                  <li
                    key={comment.id}
                    className={`rounded-xl border p-4 sm:p-5 ${
                      comment.status === 'pending'
                        ? 'border-[#FCD34D] bg-[#FFFBEB]'
                        : comment.status === 'hidden'
                        ? 'border-[#E4E4E7] bg-[#F4F4F5]'
                        : 'border-[#E6E1D8] bg-[#FAF8F5]'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-editorial text-base font-semibold text-[#18181B]">
                          {comment.authorName}
                        </span>
                        {comment.authorRole && (
                          <>
                            <span aria-hidden="true" className="text-xs text-[#71717A]">
                              ·
                            </span>
                            <span className="text-xs font-medium text-[#52525B]">
                              {comment.authorRole}
                            </span>
                          </>
                        )}
                      </div>

                      <time
                        dateTime={comment.createdAt}
                        className="text-xs font-mono text-[#71717A] tabular-nums"
                      >
                        {formatCommentDate(comment.createdAt)}
                      </time>
                    </div>

                    <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#27272A]">
                      {comment.message}
                    </p>

                    {/* Unboxed Moderation Indicator & Optional Author Controls */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E1D8]/80 pt-2.5">
                      <div className="inline-flex items-center gap-1.5 text-xs">
                        {comment.status === 'approved' && (
                          <>
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-[#15803D]"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#15803D]">Approved</span>
                          </>
                        )}
                        {comment.status === 'pending' && (
                          <>
                            <Clock className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                            <span className="font-medium text-[#B45309]">
                              {isModerator
                                ? 'Pending review · Awaiting approval'
                                : 'Pending review · Visible only to you until approved'}
                            </span>
                          </>
                        )}
                        {comment.status === 'hidden' && (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
                            <span className="font-medium text-[#71717A]">
                              Hidden from public
                            </span>
                          </>
                        )}
                      </div>

                      {isModerator && (
                        <div className="flex flex-wrap items-center gap-2">
                          {comment.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleModerateStatus(comment.id, 'approved')}
                              className="inline-flex items-center gap-1 rounded-md border border-[#15803D] bg-white px-2.5 py-1 text-xs font-medium text-[#15803D] hover:bg-[#F0FDF4] disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>Approve</span>
                            </button>
                          )}

                          {comment.status !== 'hidden' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleModerateStatus(comment.id, 'hidden')}
                              className="inline-flex items-center gap-1 rounded-md border border-[#D4CEC3] bg-white px-2.5 py-1 text-xs font-medium text-[#52525B] hover:border-[#18181B] hover:text-[#18181B] disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <EyeOff className="h-3 w-3" aria-hidden="true" />
                              <span>Hide</span>
                            </button>
                          )}

                          {!confirmingDelete ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(comment.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#FCA5A5] bg-white px-2.5 py-1 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteComment(comment.id)}
                                className="rounded-md bg-[#B91C1C] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#991B1B] disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-md border border-[#D4CEC3] bg-white px-2 py-1 text-xs font-medium text-[#52525B] hover:text-[#18181B] whitespace-nowrap shrink-0"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
