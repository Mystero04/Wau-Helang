import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { ChatStage, type UIMessage } from './components/ChatStage';
import { FieldGuidePanel } from './components/FieldGuidePanel';
import { SkyBackdrop } from './components/SkyBackdrop';
import { TopBar } from './components/TopBar';
import { OrderedTtsQueue } from './lib/ttsQueue';
import { fetchGeminiTtsWithSingleRetry } from './lib/ttsRetry';
import {
  OPENING_MESSAGE,
  sanitizeSpokenResponse,
  type AnatomyPartId,
  type ChatTurn,
  type WauModule,
} from './lib/wauLogic';

function createInitialMessages(): UIMessage[] {
  return [
    {
      id: 'opening-1',
      role: 'assistant',
      text: OPENING_MESSAGE,
      module: 'heritage',
    },
  ];
}

export default function App() {
  const [messages, setMessages] = useState<UIMessage[]>(createInitialMessages);
  const [userName, setUserName] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<WauModule>('heritage');
  const [activeGuideTab, setActiveGuideTab] =
    useState<Exclude<WauModule, 'identity' | 'off_topic'>>('anatomy');
  const [selectedPart, setSelectedPart] = useState<AnatomyPartId>('sayap');
  const [isSending, setIsSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isAudioPending, setIsAudioPending] = useState(false);
  const [voiceStatusNote, setVoiceStatusNote] = useState<string | null>(null);
  const [mobileGuideOpen, setMobileGuideOpen] = useState(false);

  const autoSpeakRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioDoneResolverRef = useRef<(() => void) | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const ttsQueueRef = useRef<OrderedTtsQueue | null>(null);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  const stopActiveAudioElement = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    if (audioDoneResolverRef.current) {
      const resolve = audioDoneResolverRef.current;
      audioDoneResolverRef.current = null;
      resolve();
    }
  }, []);

  if (!ttsQueueRef.current) {
    ttsQueueRef.current = new OrderedTtsQueue({
      fetchAudio: async (text, signal) => {
        const requestGeminiTts = async (reqSignal: AbortSignal): Promise<string | null> => {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
            signal: reqSignal,
          });
          if (!res.ok) return null;
          const data = (await res.json()) as {
            available?: boolean;
            audioBase64?: string;
            mimeType?: string;
          };
          if (!data.available || !data.audioBase64) return null;
          return `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        };

        const outcome = await fetchGeminiTtsWithSingleRetry(requestGeminiTts, signal);
        return outcome.kind === 'audio' ? outcome.dataUrl : null;
      },
      playAudio: (dataUrl) => {
        return new Promise<void>((resolve, reject) => {
          stopActiveAudioElement();
          const audio = new Audio(dataUrl);
          audioRef.current = audio;
          let settled = false;

          const finish = (err?: unknown) => {
            if (settled) return;
            settled = true;
            if (audioRef.current === audio) {
              audioRef.current = null;
            }
            if (audioDoneResolverRef.current === finishOk) {
              audioDoneResolverRef.current = null;
            }
            if (err) reject(err);
            else resolve();
          };

          const finishOk = () => finish();
          audioDoneResolverRef.current = finishOk;

          audio.onended = () => finish();
          audio.onerror = () => finish(new Error('Audio playback failed'));

          audio.play().catch((err) => finish(err));
        });
      },
      stopAudio: stopActiveAudioElement,
      onSpeakingChange: (msgId) => setSpeakingMessageId(msgId),
      onPendingChange: (pending) => setIsAudioPending(pending),
      onError: (message) => setVoiceStatusNote(message),
    });
  }

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      ttsQueueRef.current?.stop();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    ttsQueueRef.current?.stop();
  }, []);

  const playMessage = useCallback(
    (msg: UIMessage) => {
      const queue = ttsQueueRef.current;
      if (!queue) return;

      const sessionId = queue.stop();
      setVoiceStatusNote(null);

      const cleanFull = sanitizeSpokenResponse(msg.text);
      if (!cleanFull) return;

      queue.enqueue(cleanFull, msg.id, sessionId);
    },
    []
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending) return;

      setVoiceStatusNote(null);
      abortControllerRef.current?.abort();

      const queue = ttsQueueRef.current;
      const speechSessionId = queue ? queue.stop() : 0;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const userMsg: UIMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };

      const historyPayload: ChatTurn[] = messages.map((m) => ({
        role: m.role,
        text: m.text,
        module: m.module,
      }));

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);

      const assistantId = `wira-${Date.now()}`;
      queue?.setStreamActive(true, speechSessionId);

      let assistantAdded = false;
      let resolvedModule: WauModule = activeModule;
      let fullRawText = '';

      const upsertAssistantText = (displayText: string) => {
        if (!displayText) return;
        if (!assistantAdded) {
          assistantAdded = true;
          setIsSending(false);
          setMessages((prev) => [
            ...prev,
            {
              id: assistantId,
              role: 'assistant',
              text: displayText,
              module: resolvedModule,
            },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, text: displayText, module: resolvedModule }
                : m
            )
          );
        }
      };

      const handleDeltaText = (delta: string) => {
        if (!delta) return;
        fullRawText += delta;
        const cleanDisplay = sanitizeSpokenResponse(fullRawText);
        if (cleanDisplay) {
          upsertAssistantText(cleanDisplay);
        }
      };

      try {
        const res = await fetch('/api/chat-stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            userName,
            activeModule,
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error('Stream request failed');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          sseBuffer += decoder.decode(value, { stream: true });
          const frames = sseBuffer.split('\n\n');
          sseBuffer = frames.pop() ?? '';

          for (const frame of frames) {
            if (!frame.trim()) continue;
            let eventName = 'message';
            let dataLine = '';
            for (const line of frame.split('\n')) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLine += line.slice(5).trim();
              }
            }
            if (!dataLine) continue;

            try {
              const payload = JSON.parse(dataLine) as {
                text?: string;
                detectedModule?: WauModule;
                extractedUserName?: string | null;
                highlightedPart?: AnatomyPartId | null;
              };

              if (eventName === 'meta') {
                resolvedModule = payload.detectedModule || activeModule;
                setActiveModule(resolvedModule);
                if (
                  resolvedModule === 'heritage' ||
                  resolvedModule === 'anatomy' ||
                  resolvedModule === 'making' ||
                  resolvedModule === 'flying' ||
                  resolvedModule === 'recommendation'
                ) {
                  setActiveGuideTab(resolvedModule);
                }
                if (payload.extractedUserName) {
                  setUserName(payload.extractedUserName);
                }
                if (payload.highlightedPart) {
                  setSelectedPart(payload.highlightedPart);
                }
              } else if (eventName === 'delta' && payload.text) {
                handleDeltaText(payload.text);
              }
            } catch {
              // Ignore malformed partial SSE frame
            }
          }
        }

        const fullSpoken = sanitizeSpokenResponse(fullRawText);
        if (
          fullSpoken &&
          autoSpeakRef.current &&
          queue &&
          queue.getSessionId() === speechSessionId
        ) {
          queue.enqueue(fullSpoken, assistantId, speechSessionId);
        }
        queue?.setStreamActive(false, speechSessionId);
      } catch (err) {
        queue?.setStreamActive(false, speechSessionId);
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
        const fallbackText =
          "Sorry, my connection dropped for a moment. Could you repeat your wau question for me?";
        upsertAssistantText(fallbackText);
        if (autoSpeakRef.current && queue && queue.getSessionId() === speechSessionId) {
          queue.enqueue(fallbackText, assistantId, speechSessionId);
        }
      } finally {
        queue?.setStreamActive(false, speechSessionId);
        setIsSending(false);
      }
    },
    [activeModule, isSending, messages, userName]
  );

  const handleNewSession = () => {
    abortControllerRef.current?.abort();
    stopSpeaking();
    setIsSending(false);
    setVoiceStatusNote(null);
    setMessages(createInitialMessages());
    setUserName(null);
    setActiveModule('heritage');
    setActiveGuideTab('anatomy');
    setSelectedPart('sayap');
  };

  const handleSelectModuleFromNav = (
    mod: Exclude<WauModule, 'identity' | 'off_topic'>
  ) => {
    setActiveGuideTab(mod);
    setMobileGuideOpen(true);
  };

  const handleAskWiraFromGuide = (question: string) => {
    setMobileGuideOpen(false);
    void sendMessage(question);
  };

  return (
    <div
      id="top"
      className="relative min-h-screen flex flex-col text-[#1C1917]"
    >
      <SkyBackdrop />

      <TopBar
        activeGuideTab={activeGuideTab}
        onSelectModule={handleSelectModuleFromNav}
        onNewSession={handleNewSession}
      />

      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-8">
        {/* Mobile Field Guide Toggle */}
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <p className="text-xs font-bold text-[#0F5E72] bg-[#FFFDF5]/90 rounded-full px-3.5 py-2 whitespace-nowrap shadow-2xs">
            Wau Helang Consultant
          </p>
          <button
            type="button"
            onClick={() => setMobileGuideOpen((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border-2 border-[#F59E0B]/70 bg-[#FFFDF5] px-4 py-2 text-xs font-bold text-[#0F5E72] shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mobileGuideOpen ? (
              <>
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Close Guide</span>
              </>
            ) : (
              <>
                <BookOpen className="h-4 w-4 text-[#B91C1C] shrink-0" aria-hidden="true" />
                <span>Field Guide</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Primary Conversation & Voice Stage */}
          <div className="lg:col-span-7 xl:col-span-8">
            <ChatStage
              messages={messages}
              userName={userName}
              activeModule={activeModule}
              isSending={isSending}
              speakingMessageId={speakingMessageId}
              canStopAudio={speakingMessageId !== null || isAudioPending}
              autoSpeak={autoSpeak}
              voiceStatusNote={voiceStatusNote}
              onToggleAutoSpeak={() => {
                const next = !autoSpeak;
                autoSpeakRef.current = next;
                if (!next) stopSpeaking();
                setAutoSpeak(next);
              }}
              onSendMessage={(text) => void sendMessage(text)}
              onPlayMessage={(msg) => playMessage(msg)}
              onStopSpeaking={stopSpeaking}
            />
          </div>

          {/* Interactive Cultural & Anatomy Field Guide */}
          <div
            className={`lg:col-span-5 xl:col-span-4 ${
              mobileGuideOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <FieldGuidePanel
              activeTab={activeGuideTab}
              selectedPart={selectedPart}
              onChangeTab={setActiveGuideTab}
              onSelectPart={setSelectedPart}
              onAskWira={handleAskWiraFromGuide}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
