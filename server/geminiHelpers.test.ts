import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isRetryableGeminiError,
  parseGeminiErrorDetails,
  parseGeminiJsonPayload,
  withGeminiRetry,
} from './geminiHelpers';

test('parseGeminiErrorDetails unpacks nested 503 UNAVAILABLE JSON cleanly', () => {
  const nestedError = new Error(
    JSON.stringify({
      error: {
        code: 503,
        message: 'This model is currently experiencing high demand.',
        status: 'UNAVAILABLE',
      },
    }),
  );

  const parsed = parseGeminiErrorDetails(nestedError);
  assert.equal(parsed.status, 503);
  assert.equal(parsed.code, 'UNAVAILABLE');
  assert.match(parsed.message, /temporarily experiencing high demand/i);
  assert.equal(parsed.message.startsWith('{'), false);
});

test('parseGeminiErrorDetails handles missing GEMINI_API_KEY and 429 quota errors', () => {
  const missingKey = parseGeminiErrorDetails(new Error('GEMINI_API_KEY is not configured'));
  assert.equal(missingKey.status, 503);
  assert.equal(missingKey.code, 'MISSING_API_KEY');

  const rateLimited = parseGeminiErrorDetails(
    new Error(JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota' } })),
  );
  assert.equal(rateLimited.status, 429);
  assert.equal(rateLimited.code, 'RESOURCE_EXHAUSTED');
});

test('withGeminiRetry retries transient 503 errors with backoff and succeeds when upstream recovers', async () => {
  let attempts = 0;
  const delays: number[] = [];

  const result = await withGeminiRetry(
    async () => {
      attempts += 1;
      if (attempts < 3) {
        throw new Error(JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE', message: 'Busy' } }));
      }
      return 'recovered-response';
    },
    {
      maxRetries: 2,
      baseDelayMs: 100,
      sleep: async (ms) => {
        delays.push(ms);
      },
    },
  );

  assert.equal(result, 'recovered-response');
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [100, 200]);
});

test('withGeminiRetry does not retry non-retryable configuration or 404 errors', async () => {
  let attempts = 0;
  assert.equal(isRetryableGeminiError(new Error('GEMINI_API_KEY missing')), false);

  await assert.rejects(
    () =>
      withGeminiRetry(
        async () => {
          attempts += 1;
          throw new Error(JSON.stringify({ error: { code: 404, status: 'NOT_FOUND', message: 'Bad model' } }));
        },
        { maxRetries: 2, sleep: async () => {} },
      ),
  );

  assert.equal(attempts, 1);
});

test('parseGeminiJsonPayload strips markdown code fences and parses valid JSON', () => {
  const parsed = parseGeminiJsonPayload<{ matchedIds: string[] }>(
    '```json\n{"matchedIds":["nextaura-ecommerce"]}\n```',
  );
  assert.deepEqual(parsed.matchedIds, ['nextaura-ecommerce']);
});
