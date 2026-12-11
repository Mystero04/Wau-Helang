export interface TtsQueueDeps {
  fetchAudio: (text: string, signal: AbortSignal) => Promise<string | null>;
  playAudio: (dataUrl: string) => Promise<void>;
  stopAudio: () => void;
  onSpeakingChange: (msgId: string | null) => void;
  onPendingChange?: (pending: boolean) => void;
  onError?: (message: string) => void;
  maxCacheSize?: number;
}

interface QueuedAudioItem {
  text: string;
  msgId: string;
  sessionId: number;
  audioPromise: Promise<string | null>;
}

export class OrderedTtsQueue {
  private readonly deps: TtsQueueDeps;
  private readonly maxCacheSize: number;
  private readonly cache = new Map<string, string>();
  private readonly inflightCacheFetches = new Map<string, Promise<string | null>>();
  private readonly activeControllers = new Set<AbortController>();
  private queue: QueuedAudioItem[] = [];
  private sessionId = 0;
  private isLoopRunning = false;
  private isStreamActive = false;

  constructor(deps: TtsQueueDeps) {
    this.deps = deps;
    this.maxCacheSize = deps.maxCacheSize ?? 40;
  }

  getSessionId(): number {
    return this.sessionId;
  }

  hasCached(text: string): boolean {
    return this.cache.has(text.trim());
  }

  setStreamActive(active: boolean, sessionId: number): void {
    if (sessionId !== this.sessionId) return;
    this.isStreamActive = active;
    this.updatePendingState();
    if (!active && !this.isLoopRunning && this.queue.length === 0) {
      this.deps.onSpeakingChange(null);
    }
  }

  async prewarm(text: string): Promise<string | null> {
    const key = text.trim();
    if (!key) return null;
    const cached = this.cache.get(key);
    if (cached) return cached;

    const existing = this.inflightCacheFetches.get(key);
    if (existing) return existing;

    const controller = new AbortController();
    const promise = this.deps
      .fetchAudio(key, controller.signal)
      .then((dataUrl) => {
        if (dataUrl) {
          this.saveToCache(key, dataUrl);
        }
        return dataUrl;
      })
      .catch(() => null)
      .finally(() => {
        this.inflightCacheFetches.delete(key);
      });

    this.inflightCacheFetches.set(key, promise);
    return promise;
  }

  enqueue(text: string, msgId: string, sessionId: number): void {
    const key = text.trim();
    if (!key || sessionId !== this.sessionId) return;

    const audioPromise = this.fetchWithSessionAbort(key, sessionId);
    this.queue.push({
      text: key,
      msgId,
      sessionId,
      audioPromise,
    });
    this.updatePendingState();
    void this.runPlaybackLoop(sessionId);
  }

  stop(): number {
    this.sessionId += 1;
    this.isStreamActive = false;
    this.isLoopRunning = false;
    this.queue = [];

    for (const controller of this.activeControllers) {
      controller.abort();
    }
    this.activeControllers.clear();

    this.deps.stopAudio();
    this.deps.onSpeakingChange(null);
    this.updatePendingState();
    return this.sessionId;
  }

  private saveToCache(key: string, dataUrl: string): void {
    if (this.cache.size >= this.maxCacheSize && !this.cache.has(key)) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, dataUrl);
  }

  private fetchWithSessionAbort(key: string, sessionId: number): Promise<string | null> {
    const cached = this.cache.get(key);
    if (cached) {
      return Promise.resolve(cached);
    }

    const prewarmInflight = this.inflightCacheFetches.get(key);
    if (prewarmInflight) {
      return prewarmInflight;
    }

    const controller = new AbortController();
    this.activeControllers.add(controller);

    return this.deps
      .fetchAudio(key, controller.signal)
      .then((dataUrl) => {
        if (dataUrl) {
          this.saveToCache(key, dataUrl);
        }
        return sessionId === this.sessionId ? dataUrl : null;
      })
      .catch(() => null)
      .finally(() => {
        this.activeControllers.delete(controller);
      });
  }

  private updatePendingState(): void {
    this.deps.onPendingChange?.(
      this.isLoopRunning || this.queue.length > 0 || this.isStreamActive
    );
  }

  private async runPlaybackLoop(sessionId: number): Promise<void> {
    if (this.isLoopRunning || sessionId !== this.sessionId) return;
    this.isLoopRunning = true;
    this.updatePendingState();

    let reportedUnavailableInSession = false;
    try {
      while (this.queue.length > 0 && sessionId === this.sessionId) {
        const item = this.queue.shift()!;
        const dataUrl = await item.audioPromise;

        if (sessionId !== this.sessionId) break;

        if (!dataUrl) {
          if (!reportedUnavailableInSession) {
            reportedUnavailableInSession = true;
            this.deps.onError?.(
              'Voice playback is temporarily at capacity, so Helmi is replying in text.'
            );
          }
          continue;
        }

        this.deps.onSpeakingChange(item.msgId);
        try {
          await this.deps.playAudio(dataUrl);
        } catch {
          if (sessionId === this.sessionId && !reportedUnavailableInSession) {
            reportedUnavailableInSession = true;
            this.deps.onError?.(
              'Audio playback could not start in this browser, so Helmi is replying in text.'
            );
          }
        }
      }
    } finally {
      if (sessionId === this.sessionId) {
        this.isLoopRunning = false;
        this.updatePendingState();
        if (!this.isStreamActive && this.queue.length === 0) {
          this.deps.onSpeakingChange(null);
        }
      }
    }
  }
}
