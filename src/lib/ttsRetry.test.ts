import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchGeminiTtsWithSingleRetry } from './ttsRetry.ts';

test('returns audio immediately on first success without retrying', async () => {
  let calls = 0;
  const controller = new AbortController();

  const result = await fetchGeminiTtsWithSingleRetry(
    async () => {
      calls += 1;
      return 'data:audio/wav;base64,abc';
    },
    controller.signal,
    50
  );

  assert.equal(calls, 1);
  assert.deepEqual(result, { kind: 'audio', dataUrl: 'data:audio/wav;base64,abc' });
});

test('retries once after delay when first attempt fails or is unavailable, and succeeds on retry', async () => {
  let calls = 0;
  const controller = new AbortController();
  const start = Date.now();

  const result = await fetchGeminiTtsWithSingleRetry(
    async () => {
      calls += 1;
      if (calls === 1) return null;
      return 'data:audio/wav;base64,retry-ok';
    },
    controller.signal,
    40
  );

  const elapsed = Date.now() - start;
  assert.equal(calls, 2);
  assert.ok(elapsed >= 30);
  assert.deepEqual(result, { kind: 'audio', dataUrl: 'data:audio/wav;base64,retry-ok' });
});

test('returns unavailable when both initial attempt and single retry fail', async () => {
  let calls = 0;
  const controller = new AbortController();

  const result = await fetchGeminiTtsWithSingleRetry(
    async () => {
      calls += 1;
      if (calls === 1) throw new Error('network error');
      return null;
    },
    controller.signal,
    25
  );

  assert.equal(calls, 2);
  assert.deepEqual(result, { kind: 'unavailable' });
});

test('cancels immediately during retry wait when aborted', async () => {
  let calls = 0;
  const controller = new AbortController();

  setTimeout(() => controller.abort(), 15);

  const result = await fetchGeminiTtsWithSingleRetry(
    async () => {
      calls += 1;
      return null;
    },
    controller.signal,
    500
  );

  assert.equal(calls, 1);
  assert.deepEqual(result, { kind: 'aborted' });
});
