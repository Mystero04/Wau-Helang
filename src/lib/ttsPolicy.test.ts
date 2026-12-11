import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTtsError,
  TtsAudioCache,
  TtsQuotaCircuitBreaker,
} from './ttsPolicy.ts';

test('classifyTtsError detects 429 RESOURCE_EXHAUSTED and caps retryDelay', () => {
  const err = new Error(
    '{"error":{"code":429,"message":"Quota exceeded","status":"RESOURCE_EXHAUSTED","details":[{"retryDelay":"50376s"}]}}'
  );
  const classified = classifyTtsError(err);
  assert.equal(classified.kind, 'quota_exceeded');
  assert.equal(classified.retryAfterMs, 15 * 60 * 1000);
});

test('classifyTtsError detects 400 INVALID_ARGUMENT for parameter fallback', () => {
  const classified = classifyTtsError({
    status: 400,
    message: 'INVALID_ARGUMENT: Unknown field speechMetadata',
  });
  assert.equal(classified.kind, 'invalid_argument');
  assert.equal(classified.retryAfterMs, 0);
});

test('classifyTtsError detects auth failures cleanly', () => {
  const classified = classifyTtsError({
    status: 403,
    message: 'PERMISSION_DENIED',
  });
  assert.equal(classified.kind, 'auth_error');
});

test('TtsAudioCache caches and evicts oldest entry via LRU', () => {
  const cache = new TtsAudioCache(2);
  cache.set('First', { audioBase64: 'a', mimeType: 'audio/wav' });
  cache.set('Second', { audioBase64: 'b', mimeType: 'audio/wav' });
  // Access First so Second becomes LRU
  assert.equal(cache.get('First')?.audioBase64, 'a');
  cache.set('Third', { audioBase64: 'c', mimeType: 'audio/wav' });

  assert.equal(cache.size(), 2);
  assert.equal(cache.get('Second'), undefined);
  assert.equal(cache.get('First')?.audioBase64, 'a');
  assert.equal(cache.get('Third')?.audioBase64, 'c');
});

test('TtsQuotaCircuitBreaker trips and recovers after cooldown expires', () => {
  const breaker = new TtsQuotaCircuitBreaker();
  assert.equal(breaker.isCoolingDown(1000), false);

  breaker.trip(60_000, 1000);
  assert.equal(breaker.isCoolingDown(30_000), true);
  assert.equal(breaker.remainingMs(30_000), 31_000);
  assert.equal(breaker.isCoolingDown(61_000), false);
});
