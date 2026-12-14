import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

const PROJECT_ID = 'portfolioai-rules-test';
let testEnv: RulesTestEnvironment;

const OWNER_UID = 'owner_uid_1';
const OTHER_UID = 'other_uid_2';
const UNVERIFIED_UID = 'unverified_uid_3';
const ADMIN_UID = 'admin_uid_4';

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(path.resolve('./firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();

    // Provision real administrator role document (never email-based)
    await setDoc(doc(db, 'admins', ADMIN_UID), {
      role: 'admin',
      active: true,
    });

    // Private portfolio for OWNER_UID with public child items (must remain hidden from public!)
    await setDoc(doc(db, 'portfolios', OWNER_UID), {
      ownerId: OWNER_UID,
      slug: 'owner-private-draft',
      displayName: 'Owner One',
      headline: 'Draft Headline',
      roleTitle: 'Designer',
      bio: 'Draft bio',
      location: 'Ahmedabad',
      publicContactEmail: 'owner@example.com',
      websiteUrl: '',
      linkedinUrl: '',
      githubUrl: '',
      themeAccent: 'butter',
      isPublic: false,
      migratedFromLegacy: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Public portfolio for OTHER_UID
    await setDoc(doc(db, 'portfolios', OTHER_UID), {
      ownerId: OTHER_UID,
      slug: 'other-public-portfolio',
      displayName: 'Other User',
      headline: 'Public Headline',
      roleTitle: 'Marketer',
      bio: 'Public bio',
      location: 'Mumbai',
      publicContactEmail: 'other@example.com',
      websiteUrl: '',
      linkedinUrl: '',
      githubUrl: '',
      themeAccent: 'lilac',
      isPublic: true,
      migratedFromLegacy: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Child records marked isPublic: true under PRIVATE parent portfolio (OWNER_UID)
    for (const [colName, id, payload] of [
      [
        'projects',
        'priv_parent_proj',
        {
          ownerId: OWNER_UID,
          portfolioId: OWNER_UID,
          title: 'Secret Launch',
          category: 'Design',
          summary: 'Should stay hidden while parent portfolio is private.',
          tags: ['Figma'],
          liveUrl: '',
          repoUrl: '',
          imageUrl: '',
          isPublic: true,
        },
      ],
      [
        'skills',
        'priv_parent_skill',
        {
          ownerId: OWNER_UID,
          portfolioId: OWNER_UID,
          name: 'Brand Strategy',
          category: 'Marketing',
          proficiency: 'Advanced',
          context: 'Hidden until portfolio published',
          isPublic: true,
        },
      ],
      [
        'education',
        'priv_parent_edu',
        {
          ownerId: OWNER_UID,
          portfolioId: OWNER_UID,
          institution: 'NID',
          degree: 'B.Des',
          fieldOfStudy: 'Design',
          startYear: '2022',
          endYear: '2026',
          notes: '',
          isPublic: true,
        },
      ],
      [
        'experience',
        'priv_parent_exp',
        {
          ownerId: OWNER_UID,
          portfolioId: OWNER_UID,
          organization: 'Studio',
          roleTitle: 'Intern',
          period: '2025',
          description: 'Campaign',
          isPublic: true,
        },
      ],
      [
        'certifications',
        'priv_parent_cert',
        {
          ownerId: OWNER_UID,
          portfolioId: OWNER_UID,
          title: 'SEO Fundamentals',
          issuer: 'Google',
          issueDate: '2025',
          credentialUrl: '',
          isPublic: true,
        },
      ],
    ] as const) {
      await setDoc(doc(db, colName, id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Public AND private project under PUBLIC parent portfolio (OTHER_UID)
    await setDoc(doc(db, 'projects', 'pub_parent_pub_proj'), {
      ownerId: OTHER_UID,
      portfolioId: OTHER_UID,
      title: 'Public Project',
      category: 'SEO',
      summary: 'Visible because both project and parent portfolio are public.',
      tags: ['SEO'],
      liveUrl: '',
      repoUrl: '',
      imageUrl: '',
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'projects', 'pub_parent_priv_proj'), {
      ownerId: OTHER_UID,
      portfolioId: OTHER_UID,
      title: 'Private Project',
      category: 'SEO',
      summary: 'Hidden because individual project is marked private.',
      tags: ['SEO'],
      liveUrl: '',
      repoUrl: '',
      imageUrl: '',
      isPublic: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Contact inquiry from OWNER_UID + confidential admin note in separate collection
    await setDoc(doc(db, 'contact_messages', 'msg_1'), {
      senderUid: OWNER_UID,
      senderName: 'Owner One',
      senderEmail: 'owner@example.com',
      collaborationType: 'General Inquiry',
      message: 'Hello, would love to collaborate on a campaign!',
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'contact_message_notes', 'msg_1'), {
      messageId: 'msg_1',
      adminReplyNote: 'Confidential: Strong portfolio, follow up on Tuesday.',
      updatedBy: ADMIN_UID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
});

test('1. Public portfolio privacy: child records require BOTH record isPublic and parent portfolio isPublic', async () => {
  const anonDb = testEnv.unauthenticatedContext().firestore();
  const ownerDb = testEnv.authenticatedContext(OWNER_UID, { email: 'owner@example.com', email_verified: true }).firestore();
  const otherDb = testEnv.authenticatedContext(OTHER_UID, { email: 'other@example.com', email_verified: true }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: 'admin@example.com', email_verified: true }).firestore();

  // Anonymous visitor CANNOT get or list items marked isPublic: true when parent portfolio is private
  for (const [colName, docId] of [
    ['projects', 'priv_parent_proj'],
    ['skills', 'priv_parent_skill'],
    ['education', 'priv_parent_edu'],
    ['experience', 'priv_parent_exp'],
    ['certifications', 'priv_parent_cert'],
  ] as const) {
    await assertFails(getDoc(doc(anonDb, colName, docId)));
    await assertFails(
      getDocs(
        query(
          collection(anonDb, colName),
          where('portfolioId', '==', OWNER_UID),
          where('isPublic', '==', true),
        ),
      ),
    );
    await assertFails(getDoc(doc(otherDb, colName, docId)));
  }

  // Anonymous visitor CAN get & list public item under PUBLIC portfolio, CANNOT read private item under PUBLIC portfolio
  await assertSucceeds(getDoc(doc(anonDb, 'projects', 'pub_parent_pub_proj')));
  await assertSucceeds(
    getDocs(
      query(
        collection(anonDb, 'projects'),
        where('portfolioId', '==', OTHER_UID),
        where('isPublic', '==', true),
      ),
    ),
  );
  await assertFails(getDoc(doc(anonDb, 'projects', 'pub_parent_priv_proj')));

  // Verified owner & provisioned admin CAN read owner's private-parent items
  await assertSucceeds(getDoc(doc(ownerDb, 'projects', 'priv_parent_proj')));
  await assertSucceeds(getDocs(query(collection(ownerDb, 'projects'), where('ownerId', '==', OWNER_UID))));
  await assertSucceeds(getDoc(doc(adminDb, 'projects', 'priv_parent_proj')));
});

test('2. Admin privacy: contact_message_notes is strictly admin-only while senders keep status visibility', async () => {
  const anonDb = testEnv.unauthenticatedContext().firestore();
  const senderDb = testEnv.authenticatedContext(OWNER_UID, { email: 'owner@example.com', email_verified: true }).firestore();
  const otherDb = testEnv.authenticatedContext(OTHER_UID, { email: 'other@example.com', email_verified: true }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: 'admin@example.com', email_verified: true }).firestore();

  // Sender can read their own contact_messages status and list their own messages
  await assertSucceeds(getDoc(doc(senderDb, 'contact_messages', 'msg_1')));
  await assertSucceeds(
    getDocs(query(collection(senderDb, 'contact_messages'), where('senderUid', '==', OWNER_UID))),
  );

  // Anonymous & other verified users CANNOT read contact_messages/msg_1
  await assertFails(getDoc(doc(anonDb, 'contact_messages', 'msg_1')));
  await assertFails(getDoc(doc(otherDb, 'contact_messages', 'msg_1')));

  // Confidential admin note in /contact_message_notes/{id} is DENIED to sender, other user, and anonymous
  await assertFails(getDoc(doc(senderDb, 'contact_message_notes', 'msg_1')));
  await assertFails(getDocs(collection(senderDb, 'contact_message_notes')));
  await assertFails(getDoc(doc(otherDb, 'contact_message_notes', 'msg_1')));
  await assertFails(getDoc(doc(anonDb, 'contact_message_notes', 'msg_1')));
  await assertFails(
    setDoc(doc(senderDb, 'contact_message_notes', 'msg_1'), {
      messageId: 'msg_1',
      adminReplyNote: 'Tampered',
      updatedBy: OWNER_UID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );

  // Provisioned admin CAN read, update note, and transition contact_messages status forward (but not backwards)
  await assertSucceeds(getDoc(doc(adminDb, 'contact_message_notes', 'msg_1')));
  await assertSucceeds(
    updateDoc(doc(adminDb, 'contact_message_notes', 'msg_1'), {
      adminReplyNote: 'Scheduled call for Friday.',
      updatedBy: ADMIN_UID,
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    updateDoc(doc(adminDb, 'contact_messages', 'msg_1'), {
      status: 'replied',
      updatedAt: serverTimestamp(),
    }),
  );
  // Invalid backwards status transition (replied -> new) must fail even for admin
  await assertFails(
    updateDoc(doc(adminDb, 'contact_messages', 'msg_1'), {
      status: 'new',
      updatedAt: serverTimestamp(),
    }),
  );
});

test('3. Role-based admin authorization rejects hardcoded email spoof and locks /admins writes', async () => {
  const formerBootstrapEmailDb = testEnv
    .authenticatedContext('non_admin_krishna_uid', {
      email: 'krishnaladva25@gmail.com',
      email_verified: true,
    })
    .firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: 'admin@example.com', email_verified: true }).firestore();

  // Hardcoded email without /admins/{uid} document MUST NOT have admin privileges
  await assertFails(getDoc(doc(formerBootstrapEmailDb, 'contact_messages', 'msg_1')));
  await assertFails(getDoc(doc(formerBootstrapEmailDb, 'contact_message_notes', 'msg_1')));
  await assertFails(
    setDoc(doc(formerBootstrapEmailDb, 'admins', 'non_admin_krishna_uid'), {
      role: 'admin',
      active: true,
    }),
  );

  // Even an admin cannot list or self-modify /admins collection from client SDK
  await assertSucceeds(getDoc(doc(adminDb, 'admins', ADMIN_UID)));
  await assertFails(getDocs(collection(adminDb, 'admins')));
  await assertFails(deleteDoc(doc(adminDb, 'admins', ADMIN_UID)));
  await assertSucceeds(
    setDoc(doc(adminDb, 'portfolio_config', 'public_profile'), {
      heroHeadline: 'Updated Headline',
      heroIntro: 'Updated hero intro longer than ten chars.',
      aboutIntro: 'Updated about intro longer than ten chars.',
      linkedinUrl: '',
      nextAuraLiveDemoUrl: '',
      nextAuraGithubUrl: '',
      updatedBy: ADMIN_UID,
      updatedAt: serverTimestamp(),
    }),
  );
});

test('4. Email verification gate blocks unverified users from profile/portfolio creation and allows verified owners', async () => {
  const unverifiedDb = testEnv
    .authenticatedContext(UNVERIFIED_UID, {
      email: 'unverified@example.com',
      email_verified: false,
    })
    .firestore();
  const verifiedDb = testEnv
    .authenticatedContext('verified_new_uid', {
      email: 'verified.new@example.com',
      email_verified: true,
    })
    .firestore();

  // Unverified account CANNOT create /users/{uid}, /portfolios/{uid}, or contact_messages
  await assertFails(
    setDoc(doc(unverifiedDb, 'users', UNVERIFIED_UID), {
      uid: UNVERIFIED_UID,
      displayName: 'Unverified User',
      email: 'unverified@example.com',
      photoURL: '',
      role: 'member',
      boardNote: '',
      savedPinIds: [],
      migratedOwnerPortfolio: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(unverifiedDb, 'portfolios', UNVERIFIED_UID), {
      ownerId: UNVERIFIED_UID,
      slug: 'unverified-user',
      displayName: 'Unverified User',
      headline: '',
      roleTitle: '',
      bio: '',
      location: '',
      publicContactEmail: '',
      websiteUrl: '',
      linkedinUrl: '',
      githubUrl: '',
      themeAccent: 'butter',
      isPublic: false,
      migratedFromLegacy: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );

  // Verified account CAN create /users/{uid} and /portfolios/{uid}
  await assertSucceeds(
    setDoc(doc(verifiedDb, 'users', 'verified_new_uid'), {
      uid: 'verified_new_uid',
      displayName: 'Verified Creator',
      email: 'verified.new@example.com',
      photoURL: '',
      role: 'member',
      boardNote: '',
      savedPinIds: [],
      migratedOwnerPortfolio: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    setDoc(doc(verifiedDb, 'portfolios', 'verified_new_uid'), {
      ownerId: 'verified_new_uid',
      slug: 'verified-creator',
      displayName: 'Verified Creator',
      headline: '',
      roleTitle: '',
      bio: '',
      location: '',
      publicContactEmail: '',
      websiteUrl: '',
      linkedinUrl: '',
      githubUrl: '',
      themeAccent: 'butter',
      isPublic: false,
      migratedFromLegacy: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
});
