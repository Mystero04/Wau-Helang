import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Send, Square, Volume2, VolumeX } from 'lucide-react';
import { STARTER_PROMPTS } from '../data/wauGuideData';
import type { WauModule } from '../lib/wauLogic';

export interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  module?: WauModule;
}

interface ChatStageProps {
  messages: UIMessage[];
  userName: string | null;
  activeModule: WauModule;
  isSending: boolean;
  speakingMessageId: string | null;
  canStopAudio?: boolean;
  autoSpeak: boolean;
  voiceStatusNote: string | null;
  onToggleAutoSpeak: () => void;
  onSendMessage: (text: string) => void;
  onPlayMessage: (msg: UIMessage) => void;
  onStopSpeaking: () => void;
}

const MODULE_READABLE: Record<WauModule, string> = {
  heritage: 'Heritage & History',
  anatomy: 'Design & Anatomy',
  making: 'Making Consultant',
  flying: 'Flying & Troubleshooting',
  recommendation: 'Recommendation',
  identity: 'About Helmi',
  off_topic: 'Topic Guidance',
};

export function ChatStage({
  messages,
  userName,
  activeModule,
  isSending,
  speakingMessageId,
  canStopAudio,
  autoSpeak,
  voiceStatusNote,
  onToggleAutoSpeak,
  onSendMessage,
  onPlayMessage,
  onStopSpeaking,
}: ChatStageProps) {
  const [inputText, setInputText] = useState('');
  const [avatarError, setAvatarError] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSending) return;
    setInputText('');
    onSendMessage(trimmed);
  };

  const isOnlyOpening = messages.length === 1 && messages[0]?.role === 'assistant';
  const isSpeaking = speakingMessageId !== null;
  const stopEnabled = Boolean(canStopAudio ?? isSpeaking);

  return (
    <section
      aria-label="Conversation with Helmi"
      className="flex flex-col rounded-3xl border-2 border-[#F59E0B]/55 bg-[#FFFDF5]/95 shadow-lg overflow-hidden backdrop-blur-sm"
    >
      {/* Header with Wira's gold-bordered eagle kite avatar & speaker controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#E0F2FE] via-[#FFFDF5] to-[#FEF3C7] px-5 py-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 flex items-center justify-center">
            {isSpeaking && (
              <>
                <span
                  aria-hidden="true"
                  className="wira-sound-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#0F5E72]"
                />
                <span
                  aria-hidden="true"
                  className="wira-sound-ring-delay pointer-events-none absolute -inset-1 rounded-full border-2 border-[#F59E0B]"
                />
              </>
            )}

            <div
              className={`relative h-full w-full rounded-full p-0.5 bg-[#FFFDF5] ring-3 ring-[#F59E0B] shadow-md overflow-hidden ${
                isSpeaking ? 'wira-avatar-speaking' : 'wira-avatar-float'
              }`}
            >
              {!avatarError ? (
                <img
                  src="/assets/aistudio/wira_avatar_5bc320da.png"
                  alt="Helmi, a friendly cream-headed eagle Wau Helang kite with crimson batik wings and golden tail inside a sky-blue circle"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[#0F5E72] text-xs font-serif font-bold text-amber-100">
                  Helmi
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#0F5E72] leading-tight">
                Helmi, the Wau Helang Guide
              </h1>
              {isSpeaking && (
                <div
                  aria-label="Helmi is speaking"
                  className="flex items-center gap-0.5 h-4 shrink-0"
                >
                  <span className="wira-wave-bar w-1 h-3.5 bg-[#0F5E72] rounded-full" />
                  <span
                    className="wira-wave-bar w-1 h-4 bg-[#F59E0B] rounded-full"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <span
                    className="wira-wave-bar w-1 h-3 bg-[#B91C1C] rounded-full"
                    style={{ animationDelay: '0.3s' }}
                  />
                </div>
              )}
            </div>

            <p className="mt-0.5 text-sm font-medium text-[#44403C]">
              Ask me anything about Malaysia&apos;s eagle kite
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#57534E]">
              <span className="font-semibold text-[#0F5E72]">{MODULE_READABLE[activeModule]}</span>
              {userName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#B91C1C]">Guest: {userName}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Speaker mute/unmute toggle + immediate Stop button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoSpeak}
            aria-pressed={autoSpeak}
            aria-label={autoSpeak ? "Mute Helmi's voice" : "Unmute Helmi's voice"}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoSpeak
                ? 'border-[#0F5E72] bg-[#0F5E72] text-white hover:bg-[#0B4A5A]'
                : 'border-[#CBD5E1] bg-white text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {autoSpeak ? (
              <>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Voice On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                <span>Voice Muted</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStopSpeaking}
            disabled={!stopEnabled}
            aria-label="Stop Helmi speaking"
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              stopEnabled
                ? 'border-[#B91C1C] bg-[#B91C1C] text-white hover:bg-[#991B1B] cursor-pointer shadow-xs'
                : 'border-[#E5E7EB] bg-white/70 text-[#9CA3AF] cursor-not-allowed'
            }`}
          >
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Stop</span>
          </button>
        </div>
      </div>

      {/* Subtle Malaysian batik divider */}
      <div className="batik-divider border-y border-[#FDE68A]" aria-hidden="true" />

      {/* Transcript Stream */}
      <div
        data-testid="chat-transcript"
        aria-live="polite"
        className="flex-1 min-h-[200px] sm:min-h-[310px] max-h-[460px] overflow-y-auto px-4 sm:px-5 py-4 sm:py-5 space-y-4 bg-gradient-to-b from-[#F0F9FF]/65 to-[#FFFDF5]/80"
      >
        {messages.map((msg) => {
          const isWira = msg.role === 'assistant';
          const isThisSpeaking = speakingMessageId === msg.id;

          if (isWira) {
            return (
              <div
                key={msg.id}
                className="msg-enter flex items-end justify-start gap-2.5 sm:gap-3"
              >
                <div className="h-9 w-9 shrink-0 rounded-full ring-2 ring-[#F59E0B] bg-[#FFFDF5] overflow-hidden shadow-xs">
                  {!avatarError ? (
                    <img
                      src="/assets/aistudio/wira_avatar_5bc320da.png"
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#0F5E72] text-[10px] font-serif font-bold text-amber-100">
                      W
                    </div>
                  )}
                </div>

                <div className="max-w-[82%] sm:max-w-[76%] rounded-3xl rounded-bl-md bg-[#FFFDF5] border-2 border-[#FDE68A] px-4 py-3.5 text-[#1C1917] shadow-xs">
                  <div className="flex items-center justify-between gap-4 mb-1.5">
                    <span className="text-xs font-bold text-[#92400E]">Helmi</span>
                    <button
                      type="button"
                      onClick={() =>
                        isThisSpeaking ? onStopSpeaking() : onPlayMessage(msg)
                      }
                      aria-label={
                        isThisSpeaking
                          ? 'Stop speaking message'
                          : 'Replay Helmi message'
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#E0F2FE] px-2.5 py-1 text-xs font-semibold text-[#0F5E72] hover:bg-[#BAE6FD] transition-colors cursor-pointer"
                    >
                      {isThisSpeaking ? (
                        <>
                          <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Replay</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[15px] leading-relaxed">{msg.text}</p>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="msg-enter flex justify-end">
              <div className="max-w-[82%] sm:max-w-[76%] rounded-3xl rounded-br-md bg-gradient-to-r from-[#991B1B] via-[#B91C1C] to-[#B45309] px-4 py-3.5 text-white shadow-sm">
                <div className="flex items-center justify-end gap-2 mb-1">
                  <span className="text-xs font-semibold text-[#FEF3C7]">
                    {userName || 'You'}
                  </span>
                </div>
                <p className="text-[15px] leading-relaxed">{msg.text}</p>
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="msg-enter flex items-end justify-start gap-2.5 sm:gap-3">
            <div className="h-9 w-9 shrink-0 rounded-full ring-2 ring-[#F59E0B] bg-[#FFFDF5] overflow-hidden shadow-xs">
              {!avatarError ? (
                <img
                  src="/assets/aistudio/wira_avatar_5bc320da.png"
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#0F5E72] text-[10px] font-serif font-bold text-amber-100">
                  W
                </div>
              )}
            </div>
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2.5 rounded-3xl rounded-bl-md border-2 border-[#FDE68A] bg-[#FFFDF5] px-4 py-3 text-sm font-medium text-[#92400E] shadow-xs"
            >
              <span>Helmi is thinking...</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="thinking-dot-1 h-2 w-2 rounded-full bg-[#B91C1C]" />
                <span className="thinking-dot-2 h-2 w-2 rounded-full bg-[#F59E0B]" />
                <span className="thinking-dot-3 h-2 w-2 rounded-full bg-[#0F5E72]" />
              </span>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Starter suggestions on fresh session */}
      {isOnlyOpening && (
        <div className="border-t border-[#FDE68A]/70 bg-[#FEF9E7]/85 px-4 sm:px-5 py-3">
          <p className="text-xs font-bold text-[#0F5E72] mb-2">
            Try asking Helmi
          </p>
          <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto pb-1 sm:pb-0">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSendMessage(prompt)}
                className="min-h-[36px] rounded-full border-2 border-[#BAE6FD] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F5E72] hover:border-[#0F5E72] hover:bg-[#E0F2FE] hover:-translate-y-0.5 active:translate-y-0 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Subtle Malaysian batik divider above composer */}
      <div className="batik-divider border-t border-[#FDE68A]" aria-hidden="true" />

      {/* Text Composer */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#FFFDF5] px-3 py-3 sm:px-5 sm:py-4 space-y-2"
      >
        <p className="text-xs font-medium text-[#0F5E72] px-1">
          Type your question and Helmi will answer out loud.
        </p>

        {voiceStatusNote && (
          <p
            className="text-xs font-medium text-[#92400E] bg-[#FEF3C7]/75 border border-[#FDE68A] rounded-xl px-3 py-1.5"
            role="status"
          >
            {voiceStatusNote}
          </p>
        )}

        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <label htmlFor="wira-chat-input" className="sr-only">
            Type your message to Helmi
          </label>
          <input
            id="wira-chat-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your question about Wau Helang..."
            className="min-h-[48px] min-w-0 flex-1 rounded-full border-2 border-[#BAE6FD] bg-white px-4 sm:px-5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#0F5E72] focus:outline-none shadow-inner"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            aria-label="Send message"
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#991B1B] via-[#B91C1C] to-[#B45309] px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Send</span>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  );
}
