import test from 'node:test';
import assert from 'node:assert/strict';
import { OrderedTtsQueue } from './ttsQueue.ts';

test('prefetches next sentence while current plays and plays strictly in order', async () => {
  const fetchStarted: string[] = [];
  const playedOrder: string[] = [];
  const speakingEvents: Array<string | null> = [];

  const queue = new OrderedTtsQueue({
    fetchAudio: async (text) => {
      fetchStarted.push(text);
      // Intentionally make sentence 2 resolve FASTER than sentence 1 to prove strict ordering
      const delayMs = text === 'First sentence.' ? 35 : 5;
      await new Promise((r) => setTimeout(r, delayMs));
      return `audio:${text}`;
    },
    playAudio: async (dataUrl) => {
      playedOrder.push(dataUrl);
      await new Promise((r) => setTimeout(r, 15));
    },
    stopAudio: () => {},
    onSpeakingChange: (msgId) => speakingEvents.push(msgId),
  });

  const sid = queue.getSessionId();
  queue.setStreamActive(true, sid);
  queue.enqueue('First sentence.', 'msg-1', sid);
  queue.enqueue('Second sentence.', 'msg-1', sid);
  queue.enqueue('Third sentence.', 'msg-1', sid);

  // All 3 fetches should have started immediately in background without waiting for playback
  assert.deepEqual(fetchStarted, [
    'First sentence.',
    'Second sentence.',
    'Third sentence.',
  ]);

  queue.setStreamActive(false, sid);
  await new Promise((r) => setTimeout(r, 150));

  assert.deepEqual(playedOrder, [
    'audio:First sentence.',
    'audio:Second sentence.',
    'audio:Third sentence.',
  ]);
  assert.equal(speakingEvents[speakingEvents.length - 1], null);
});

test('caches prewarmed opening greeting for instant zero-fetch replay', async () => {
  let fetchCount = 0;
  const played: string[] = [];

  const queue = new OrderedTtsQueue({
    fetchAudio: async (text) => {
      fetchCount += 1;
      return `cached:${text}`;
    },
    playAudio: async (dataUrl) => {
      played.push(dataUrl);
    },
    stopAudio: () => {},
    onSpeakingChange: () => {},
  });

  await queue.prewarm('Hello! Welcome to Wira.');
  assert.equal(fetchCount, 1);
  assert.equal(queue.hasCached('Hello! Welcome to Wira.'), true);

  const sid = queue.getSessionId();
  queue.enqueue('Hello! Welcome to Wira.', 'opening-1', sid);
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(fetchCount, 1);
  assert.deepEqual(played, ['cached:Hello! Welcome to Wira.']);
});

test('stop aborts inflight fetches, clears queued items, and stops current audio immediately', async () => {
  let abortedCount = 0;
  let stopAudioCalled = 0;
  const played: string[] = [];

  const queue = new OrderedTtsQueue({
    fetchAudio: async (text, signal) => {
      return await new Promise<string | null>((resolve) => {
        const timer = setTimeout(() => resolve(`audio:${text}`), 80);
        signal.addEventListener('abort', () => {
          abortedCount += 1;
          clearTimeout(timer);
          resolve(null);
        });
      });
    },
    playAudio: async (dataUrl) => {
      played.push(dataUrl);
    },
    stopAudio: () => {
      stopAudioCalled += 1;
    },
    onSpeakingChange: () => {},
  });

  const sid = queue.getSessionId();
  queue.setStreamActive(true, sid);
  queue.enqueue('Sentence one.', 'msg-1', sid);
  queue.enqueue('Sentence two.', 'msg-1', sid);

  await new Promise((r) => setTimeout(r, 10));
  queue.stop();
  await new Promise((r) => setTimeout(r, 100));

  assert.equal(abortedCount, 2);
  assert.equal(stopAudioCalled, 1);
  assert.deepEqual(played, []);
});
