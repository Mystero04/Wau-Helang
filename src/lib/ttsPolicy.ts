export type TtsErrorKind =
  | 'quota_exceeded'
  | 'invalid_argument'
  | 'auth_error'
  | 'transient';

export interface ClassifiedTtsError {
  kind: TtsErrorKind;
  retryAfterMs: number;
  summary: string;
}

export interface CachedTtsAudio {
  audioBase64: string;
  mimeType: string;
}

const DEFAULT_QUOTA_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
const MAX_QUOTA_COOLDOWN_MS = 15 * 60 * 1000; // Cap per-process cooldown at 15 minutes

export function classifyTtsError(err: unknown): ClassifiedTtsError {
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : JSON.stringify(err ?? '');

  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  const isQuota =
    status === 429 ||
    /\b429\b/.test(rawMessage) ||
    /RESOURCE_EXHAUSTED/i.test(rawMessage) ||
    /quota\s+exceeded/i.test(rawMessage) ||
    /rate[\s-]?limit/i.test(rawMessage);

  if (isQuota) {
    let retryAfterMs = DEFAULT_QUOTA_COOLDOWN_MS;
    const retryMatch = rawMessage.match(/retryDelay["']?\s*:\s*["']?(\d+)s/i);
    if (retryMatch) {
      const parsedMs = Number(retryMatch[1]) * 1000;
      if (Number.isFinite(parsedMs) && parsedMs > 0) {
        retryAfterMs = Math.min(parsedMs, MAX_QUOTA_COOLDOWN_MS);
      }
    }
    return {
      kind: 'quota_exceeded',
      retryAfterMs,
      summary: 'Gemini TTS quota limit reached; using fallback.',
    };
  }

  const isAuth =
    status === 401 ||
    status === 403 ||
    /PERMISSION_DENIED/i.test(rawMessage) ||
    /API_KEY_INVALID/i.test(rawMessage);

  if (isAuth) {
    return {
      kind: 'auth_error',
      retryAfterMs: DEFAULT_QUOTA_COOLDOWN_MS,
      summary: 'Gemini TTS authentication unavailable; using fallback.',
    };
  }

  const isInvalidArg =
    status === 400 ||
    /INVALID_ARGUMENT/i.test(rawMessage) ||
    /speechMetadata/i.test(rawMessage);

  if (isInvalidArg) {
    return {
      kind: 'invalid_argument',
      retryAfterMs: 0,
      summary: 'TTS request parameter rejected; retrying compatible format.',
    };
  }

  return {
    kind: 'transient',
    retryAfterMs: 0,
    summary: 'Gemini TTS temporarily unavailable; using fallback.',
  };
}

export class TtsAudioCache {
  private readonly maxEntries: number;
  private readonly store = new Map<string, CachedTtsAudio>();

  constructor(maxEntries = 120) {
    this.maxEntries = maxEntries;
  }

  get(text: string): CachedTtsAudio | undefined {
    const key = text.trim();
    const entry = this.store.get(key);
    if (!entry) return undefined;
    // Refresh insertion order for LRU behavior
    this.store.delete(key);
    this.store.set(key, entry);
    return entry;
  }

  set(text: string, value: CachedTtsAudio): void {
    const key = text.trim();
    if (!key) return;
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) {
        this.store.delete(oldest);
      }
    }
    this.store.set(key, value);
  }

  size(): number {
    return this.store.size;
  }
}

export class TtsQuotaCircuitBreaker {
  private cooldownUntil = 0;

  isCoolingDown(now = Date.now()): boolean {
    return now < this.cooldownUntil;
  }

  trip(durationMs: number, now = Date.now()): void {
    if (durationMs <= 0) return;
    const nextDeadline = now + durationMs;
    if (nextDeadline > this.cooldownUntil) {
      this.cooldownUntil = nextDeadline;
    }
  }

  remainingMs(now = Date.now()): number {
    return Math.max(0, this.cooldownUntil - now);
  }

  reset(): void {
    this.cooldownUntil = 0;
  }
}
