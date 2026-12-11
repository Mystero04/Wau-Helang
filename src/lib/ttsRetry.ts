export type TtsFetchOutcome =
  | { kind: 'audio'; dataUrl: string }
  | { kind: 'unavailable' }
  | { kind: 'aborted' };

export const TTS_RETRY_DELAY_MS = 3000;

export function waitWithAbort(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) {
    return Promise.resolve(false);
  }
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      resolve(false);
    };

    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export async function fetchGeminiTtsWithSingleRetry(
  attemptFetch: (signal: AbortSignal) => Promise<string | null>,
  signal: AbortSignal,
  retryDelayMs = TTS_RETRY_DELAY_MS
): Promise<TtsFetchOutcome> {
  if (signal.aborted) {
    return { kind: 'aborted' };
  }

  try {
    const first = await attemptFetch(signal);
    if (signal.aborted) return { kind: 'aborted' };
    if (first) return { kind: 'audio', dataUrl: first };
  } catch (err) {
    if (signal.aborted || (err as Error)?.name === 'AbortError') {
      return { kind: 'aborted' };
    }
  }

  const waited = await waitWithAbort(retryDelayMs, signal);
  if (!waited || signal.aborted) {
    return { kind: 'aborted' };
  }

  try {
    const second = await attemptFetch(signal);
    if (signal.aborted) return { kind: 'aborted' };
    if (second) return { kind: 'audio', dataUrl: second };
  } catch (err) {
    if (signal.aborted || (err as Error)?.name === 'AbortError') {
      return { kind: 'aborted' };
    }
  }

  return { kind: 'unavailable' };
}
