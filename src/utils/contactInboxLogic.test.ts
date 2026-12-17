import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeInboxKpiMetrics,
  filterAdminInboxMessages,
  mapFirestoreContactDoc,
} from './contactInboxLogic';

test('mapFirestoreContactDoc preserves legacy messages and enriches new fields cleanly', () => {
  const legacy = mapFirestoreContactDoc(
    'legacy_doc_1234',
    {
      senderUid: 'uid-legacy',
      senderName: 'Riya',
      senderEmail: 'riya@example.com',
      collaborationType: 'SEO & Website Support',
      message: 'Legacy message from earlier deployment.',
      status: 'replied',
    },
    { createdAtMs: 1000, updatedAtMs: 2000 },
  );

  assert.equal(legacy.purpose, 'SEO & Website Support');
  assert.equal(legacy.subject, 'SEO & Website Support');
  assert.equal(legacy.identityType, 'google_verified');
  assert.equal(legacy.isVerifiedSender, true);
  assert.equal(legacy.isImportant, false);
  assert.equal(legacy.referenceId, 'ENQ-LEGACY_D');

  const guest = mapFirestoreContactDoc(
    'guest_doc_1',
    {
      senderUid: '',
      senderName: 'Guest Sam',
      senderEmail: 'sam@company.io',
      company: 'CloudSpark',
      designation: 'Recruiter',
      linkedinUrl: 'https://linkedin.com/in/sam',
      purpose: 'Job Opportunity',
      collaborationType: 'Job Opportunity',
      subject: 'Junior AI Engineer',
      referenceId: 'ENQ-20261217-SAM123',
      identityType: 'guest_unverified',
      isVerifiedSender: false,
      verifiedAccountEmail: '',
      isImportant: true,
      emailNotificationStatus: 'sent',
      message: 'Would love to connect about an open AI engineering role.',
      status: 'new',
    },
    { createdAtMs: 3000, updatedAtMs: 3000 },
  );

  assert.equal(guest.isVerifiedSender, false);
  assert.equal(guest.identityType, 'guest_unverified');
  assert.equal(guest.company, 'CloudSpark');
  assert.equal(guest.isImportant, true);
  assert.equal(guest.emailNotificationStatus, 'sent');
});

test('computeInboxKpiMetrics and filterAdminInboxMessages work accurately', () => {
  const m1 = mapFirestoreContactDoc(
    'id1',
    {
      senderUid: '',
      senderName: 'Asha',
      senderEmail: 'asha@ai.co',
      company: 'VectorLabs',
      purpose: 'AI/ML Project',
      subject: 'RAG Pipeline',
      referenceId: 'ENQ-1',
      isImportant: true,
      message: 'Need help with a Gemini project.',
      status: 'new',
    },
    { createdAtMs: 5, updatedAtMs: 5 },
  );
  const m2 = mapFirestoreContactDoc(
    'id2',
    {
      senderUid: 'u2',
      senderName: 'Dev',
      senderEmail: 'dev@web.io',
      purpose: 'Software Development',
      subject: 'React App',
      referenceId: 'ENQ-2',
      isImportant: false,
      message: 'React TypeScript collaboration.',
      status: 'read',
    },
    { createdAtMs: 4, updatedAtMs: 4 },
  );
  const m3 = mapFirestoreContactDoc(
    'id3',
    {
      senderUid: 'u3',
      senderName: 'Old Lead',
      senderEmail: 'old@co.in',
      purpose: 'Networking',
      subject: 'Coffee Chat',
      referenceId: 'ENQ-3',
      isImportant: false,
      message: 'Archived note from last month.',
      status: 'archived',
    },
    { createdAtMs: 3, updatedAtMs: 3 },
  );

  const list = [m1, m2, m3];
  const kpis = computeInboxKpiMetrics(list);
  assert.equal(kpis.total, 3);
  assert.equal(kpis.unread, 1);
  assert.equal(kpis.newCount, 1);
  assert.equal(kpis.readCount, 1);
  assert.equal(kpis.importantCount, 1);
  assert.equal(kpis.archivedCount, 1);

  // 'all' excludes archived
  assert.deepEqual(
    filterAdminInboxMessages({ messages: list, tab: 'all', purposeFilter: 'all', searchQuery: '' }).map(
      (m) => m.id,
    ),
    ['id1', 'id2'],
  );

  // 'archived' shows archived only
  assert.deepEqual(
    filterAdminInboxMessages({ messages: list, tab: 'archived', purposeFilter: 'all', searchQuery: '' }).map(
      (m) => m.id,
    ),
    ['id3'],
  );

  // 'important' filters starred
  assert.deepEqual(
    filterAdminInboxMessages({ messages: list, tab: 'important', purposeFilter: 'all', searchQuery: '' }).map(
      (m) => m.id,
    ),
    ['id1'],
  );

  // search by company or ref ID
  assert.deepEqual(
    filterAdminInboxMessages({
      messages: list,
      tab: 'all',
      purposeFilter: 'all',
      searchQuery: 'vectorlabs',
    }).map((m) => m.id),
    ['id1'],
  );
});
