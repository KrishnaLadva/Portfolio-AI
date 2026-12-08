import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCommentDate,
  hasCommentValidationErrors,
  summarizeModerationCounts,
  validateCommentForm,
} from './blogCommentLogic';
import type { BlogComment } from '../types/blog';

test('validateCommentForm rejects empty, short, honeypot, and non-numeric challenge inputs', () => {
  const errors = validateCommentForm({
    authorName: 'A',
    authorRole: 'Developer',
    message: 'Hi',
    challengeAnswer: 'abc',
    website: 'https://spam.example.com',
  });

  assert.equal(hasCommentValidationErrors(errors), true);
  assert.ok(errors.authorName);
  assert.ok(errors.message);
  assert.ok(errors.challengeAnswer);
  assert.ok(errors.website);
});

test('validateCommentForm accepts clean reader feedback', () => {
  const errors = validateCommentForm({
    authorName: 'Riya Patel',
    authorRole: 'Product Designer',
    message: 'Really enjoyed the "Plan My Table" idea and the honest note about paneer prices.',
    challengeAnswer: '7',
    website: '',
  });

  assert.equal(hasCommentValidationErrors(errors), false);
});

test('summarizeModerationCounts counts approved, pending, and hidden notes accurately', () => {
  const sample: BlogComment[] = [
    {
      id: '1',
      slug: 'post-a',
      authorName: 'Riya',
      authorRole: 'Reader',
      message: 'Great write-up!',
      status: 'approved',
      createdAt: '2026-11-26T00:00:00.000Z',
    },
    {
      id: '2',
      slug: 'post-a',
      authorName: 'Aman',
      authorRole: '',
      message: 'Looking forward to DevFest.',
      status: 'pending',
      createdAt: '2026-11-26T01:00:00.000Z',
    },
    {
      id: '3',
      slug: 'post-a',
      authorName: 'Spam',
      authorRole: '',
      message: 'Hidden comment',
      status: 'hidden',
      createdAt: '2026-11-26T02:00:00.000Z',
    },
  ];

  assert.deepEqual(summarizeModerationCounts(sample), {
    approved: 1,
    pending: 1,
    hidden: 1,
  });
});

test('formatCommentDate formats valid ISO dates and falls back gracefully', () => {
  assert.equal(formatCommentDate('2026-11-25T10:00:00.000Z').includes('2026'), true);
  assert.equal(formatCommentDate('invalid-date'), 'Recently');
});
