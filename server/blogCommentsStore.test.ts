import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBlogCommentsStore } from './blogCommentsStore';

function createTempStore(envPasscode = '') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kl-blog-comments-'));
  const filePath = path.join(dir, 'comments.json');
  const store = createBlogCommentsStore({
    filePath,
    sessionSecret: 'test-secret-for-unit-suite-only',
    getEnvPasscode: () => envPasscode,
  });
  return { dir, store };
}

test('challenge creation verifies correct math answer and rejects wrong or tampered answers', () => {
  const { dir, store } = createTempStore();
  try {
    const challenge = store.createChallenge();
    const match = challenge.prompt.match(/What is (\d+) \+ (\d+)\?/);
    assert.ok(match);
    const sum = String(Number(match[1]) + Number(match[2]));

    assert.equal(store.verifyChallenge(challenge.challengeToken, sum), true);
    assert.equal(store.verifyChallenge(challenge.challengeToken, '999'), false);
    assert.equal(store.verifyChallenge(`${challenge.challengeToken}tamper`, sum), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('first-run passcode setup, login, bearer verification, and moderation workflow work end-to-end', () => {
  const { dir, store } = createTempStore();
  try {
    assert.equal(store.getModerationStatus().passcodeConfigured, false);
    assert.equal(store.getModerationStatus().mode, 'unclaimed');

    const badSetup = store.setupModerationPasscode('123');
    assert.equal(badSetup.ok, false);

    const setup = store.setupModerationPasscode('secret-pass-2026');
    assert.equal(setup.ok, true);
    assert.ok(setup.token);
    assert.equal(store.getModerationStatus().passcodeConfigured, true);
    assert.equal(store.getModerationStatus().mode, 'claimed');

    // Second claim must fail
    const secondClaim = store.setupModerationPasscode('another-pass-99');
    assert.equal(secondClaim.ok, false);
    assert.equal(secondClaim.status, 409);

    // Wrong login fails, right login succeeds
    assert.equal(store.verifyModerationPasscode('wrong').ok, false);
    const login = store.verifyModerationPasscode('secret-pass-2026');
    assert.equal(login.ok, true);
    assert.ok(login.token);
    assert.equal(store.verifyModeratorBearer(`Bearer ${login.token}`), true);
    assert.equal(store.verifyModeratorBearer('Bearer invalid.token'), false);

    // Submitted comment starts as pending and is only visible to its receipt holder or moderator
    const created = store.addComment({
      slug: 'post-1',
      authorName: 'Aarav',
      authorRole: 'Developer',
      message: 'Loved the honest breakdown of Plan My Table!',
    });
    assert.equal(created.comment.status, 'pending');

    const publicView = store.listCommentsForViewer({ slug: 'post-1', isModerator: false });
    assert.equal(publicView.comments.length, 0);
    assert.equal(publicView.counts.pending, 1);

    const ownView = store.listCommentsForViewer({
      slug: 'post-1',
      isModerator: false,
      ownReceipts: [{ id: created.comment.id, receipt: created.receipt }],
    });
    assert.equal(ownView.comments.length, 1);
    assert.equal(ownView.comments[0].status, 'pending');
    assert.equal(ownView.comments[0].isOwnSubmission, true);

    // Moderator approves -> becomes publicly visible
    const approved = store.moderateComment(created.comment.id, 'approved');
    assert.equal(approved.ok, true);

    const publicAfterApprove = store.listCommentsForViewer({ slug: 'post-1', isModerator: false });
    assert.equal(publicAfterApprove.comments.length, 1);
    assert.equal(publicAfterApprove.comments[0].status, 'approved');
    assert.equal(publicAfterApprove.counts.approved, 1);

    // Moderator hides -> removed from public view, visible to moderator
    store.moderateComment(created.comment.id, 'hidden');
    assert.equal(
      store.listCommentsForViewer({ slug: 'post-1', isModerator: false }).comments.length,
      0,
    );
    assert.equal(
      store.listCommentsForViewer({ slug: 'post-1', isModerator: true }).comments.length,
      1,
    );

    // Delete removes it completely
    assert.equal(store.deleteComment(created.comment.id), true);
    assert.equal(
      store.listCommentsForViewer({ slug: 'post-1', isModerator: true }).comments.length,
      0,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
