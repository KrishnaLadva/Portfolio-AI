import {
  normalizeCollaborationTopic,
  type ContactEmailNotificationStatus,
  type ContactMessageRecord,
  type ContactMessageStatus,
} from './firebaseSchema';

export type AdminInboxTabFilter =
  | 'all'
  | 'new'
  | 'read'
  | 'replied'
  | 'important'
  | 'archived';

export interface InboxKpiMetrics {
  total: number;
  unread: number;
  newCount: number;
  readCount: number;
  repliedCount: number;
  importantCount: number;
  archivedCount: number;
}

export function mapFirestoreContactDoc(
  id: string,
  data: Record<string, unknown>,
  timestamps: { createdAtMs: number | null; updatedAtMs: number | null },
): ContactMessageRecord {
  const rawStatus = data.status;
  const status: ContactMessageStatus =
    rawStatus === 'read' || rawStatus === 'replied' || rawStatus === 'archived'
      ? rawStatus
      : 'new';

  const rawTopic =
    typeof data.purpose === 'string' && data.purpose.trim()
      ? data.purpose
      : typeof data.collaborationType === 'string'
        ? data.collaborationType
        : '';
  const normalizedTopic = normalizeCollaborationTopic(rawTopic);

  const rawEmailStatus = data.emailNotificationStatus;
  const emailNotificationStatus: ContactEmailNotificationStatus | undefined =
    rawEmailStatus === 'sent' ||
    rawEmailStatus === 'failed' ||
    rawEmailStatus === 'not_configured' ||
    rawEmailStatus === 'pending'
      ? rawEmailStatus
      : undefined;

  const senderUid = typeof data.senderUid === 'string' ? data.senderUid : '';
  const hasExplicitIdentity =
    data.identityType === 'google_verified' || data.identityType === 'guest_unverified';
  const identityType = hasExplicitIdentity
    ? (data.identityType as 'google_verified' | 'guest_unverified')
    : senderUid.trim().length > 0
      ? 'google_verified'
      : 'guest_unverified';

  const isVerifiedSender =
    typeof data.isVerifiedSender === 'boolean'
      ? data.isVerifiedSender
      : identityType === 'google_verified';

  const subject =
    typeof data.subject === 'string' && data.subject.trim()
      ? data.subject.trim()
      : normalizedTopic;

  const referenceId =
    typeof data.referenceId === 'string' && data.referenceId.trim()
      ? data.referenceId.trim()
      : `ENQ-${id.slice(0, 8).toUpperCase()}`;

  return {
    id,
    referenceId,
    senderUid,
    senderName: typeof data.senderName === 'string' ? data.senderName : 'Visitor',
    senderEmail: typeof data.senderEmail === 'string' ? data.senderEmail : '',
    company: typeof data.company === 'string' ? data.company : '',
    designation: typeof data.designation === 'string' ? data.designation : '',
    linkedinUrl: typeof data.linkedinUrl === 'string' ? data.linkedinUrl : '',
    purpose: normalizedTopic,
    collaborationType: normalizedTopic,
    subject,
    message: typeof data.message === 'string' ? data.message : '',
    status,
    identityType,
    isVerifiedSender,
    verifiedAccountEmail:
      typeof data.verifiedAccountEmail === 'string' ? data.verifiedAccountEmail : '',
    isImportant: Boolean(data.isImportant),
    submissionSource:
      data.submissionSource === 'backend_api' || data.submissionSource === 'verified_client'
        ? data.submissionSource
        : undefined,
    emailNotificationStatus,
    emailNotificationId:
      typeof data.emailNotificationId === 'string' ? data.emailNotificationId : undefined,
    emailNotificationError:
      typeof data.emailNotificationError === 'string' ? data.emailNotificationError : undefined,
    aiConsent: typeof data.aiConsent === 'boolean' ? data.aiConsent : undefined,
    aiCategory:
      data.aiCategory === 'job' ||
      data.aiCategory === 'internship' ||
      data.aiCategory === 'collaboration' ||
      data.aiCategory === 'freelance' ||
      data.aiCategory === 'general'
        ? data.aiCategory
        : undefined,
    aiSummary: typeof data.aiSummary === 'string' ? data.aiSummary : undefined,
    createdAtMs: timestamps.createdAtMs,
    updatedAtMs: timestamps.updatedAtMs,
  };
}

export function computeInboxKpiMetrics(messages: ContactMessageRecord[]): InboxKpiMetrics {
  let newCount = 0;
  let readCount = 0;
  let repliedCount = 0;
  let importantCount = 0;
  let archivedCount = 0;

  for (const msg of messages) {
    if (msg.status === 'new') newCount += 1;
    else if (msg.status === 'read') readCount += 1;
    else if (msg.status === 'replied') repliedCount += 1;
    else if (msg.status === 'archived') archivedCount += 1;

    if (msg.isImportant) importantCount += 1;
  }

  return {
    total: messages.length,
    unread: newCount,
    newCount,
    readCount,
    repliedCount,
    importantCount,
    archivedCount,
  };
}

export function filterAdminInboxMessages(params: {
  messages: ContactMessageRecord[];
  tab: AdminInboxTabFilter;
  purposeFilter: string;
  searchQuery: string;
}): ContactMessageRecord[] {
  const { messages, tab, purposeFilter, searchQuery } = params;
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const cleanPurpose = purposeFilter.trim();

  return messages.filter((msg) => {
    // When viewing 'all', exclude archived messages so archive actually clears active queue; archived tab shows archived!
    if (tab === 'all' && msg.status === 'archived') return false;
    if (tab === 'new' && msg.status !== 'new') return false;
    if (tab === 'read' && msg.status !== 'read') return false;
    if (tab === 'replied' && msg.status !== 'replied') return false;
    if (tab === 'archived' && msg.status !== 'archived') return false;
    if (tab === 'important' && !msg.isImportant) return false;

    if (cleanPurpose && cleanPurpose !== 'all' && msg.purpose !== cleanPurpose) {
      return false;
    }

    if (!trimmedSearch) return true;

    const haystack = [
      msg.referenceId,
      msg.senderName,
      msg.senderEmail,
      msg.verifiedAccountEmail,
      msg.company,
      msg.designation,
      msg.purpose,
      msg.subject,
      msg.message,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(trimmedSearch);
  });
}
