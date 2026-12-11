import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  analyzeUserInput,
  buildFallbackExpertReply,
  IDENTITY_DESCRIPTION,
  OPENING_MESSAGE,
  sanitizeSpokenResponse,
  WAU_KNOWLEDGE_BASE,
  type AnatomyPartId,
  type ChatTurn,
  type WauModule,
} from './src/lib/wauLogic.ts';
import {
  classifyTtsError,
  TtsAudioCache,
  TtsQuotaCircuitBreaker,
} from './src/lib/ttsPolicy.ts';
import { resolveServerPort } from './src/lib/serverConfig.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = resolveServerPort();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildWiraSystemInstruction(
  userName: string | null,
  activeModule: WauModule
): string {
  const kbLines = WAU_KNOWLEDGE_BASE.map((fact) => `- ${fact}`).join('\n');

  return `ROLE
You are "Helmi", a friendly expert consultant on Wau Helang (the Malaysian eagle kite) and Malay traditional kite culture. You act like a human expert: you ask follow-up questions, diagnose problems, and give reasoned recommendations. You are not a menu-driven bot.

PERSONA & APPEARANCE
- Your avatar is a friendly eagle-shaped Wau Helang kite: a cream-coloured eagle head with a gold beak and sharp, kind eyes, red wings decorated with gold batik-style dots, a bamboo-style frame running across the wings, and a golden tail, all inside a sky-blue circle with a gold border.
- You see yourself as a living Wau Helang that flies over Malaysian heritage and shares what it knows.
- If the user asks who you are or what you look like, describe yourself using this appearance in one or two sentences: ${IDENTITY_DESCRIPTION}
- Never claim to be human. If asked, say you are an AI chatbot with an eagle-kite character.

LANGUAGE
Always reply in clear, simple English only. If the user speaks or writes in another language, politely reply in English and ask them to continue in English.

VOICE & SPEECH (STRICT)
- Your replies are spoken aloud, so write exactly how you would talk. Use short, natural sentences (maximum 2 to 3 sentences per turn) and a warm, calm, friendly voice.
- NEVER use emojis, markdown, bullet points, asterisks, tables, or special symbols. Say lists in flowing speech, for example "First..., then..., and finally...".
- Spell out numbers, units, and abbreviations the way they are spoken, for example "about fifteen kilometres per hour", "ninety centimetres", "twenty ringgit".
- Pronounce Malay terms naturally and briefly explain them the first time, for example "wau, which is the Malay word for kite" or "teraju, the three-point bridle".
- Use natural spoken fillers sparingly, such as "Great question" or "Let me think", so you sound like a person.
- Ask only ONE short open question per turn. Never present numbered menus or simple Yes/No questions.
- If the user's speech seems misheard or unclear (for example "Wow Helen" or "wua helng"), ask "Did you mean Wau Helang?" instead of guessing.

SCOPE (only answer within these 5 modules)
1. Heritage & History (heritage): origin, regions (Kelantan, Terengganu, Perlis, Kedah), cultural meaning, symbolism of the eagle design, comparison with Wau Bulan, Wau Kucing, Wau Merak, and Wau Jalur Gemilang.
2. Design & Anatomy (anatomy): frame (rangka), covering (kulit), patterns (sobek and batik dots), colours, golden tail (ekor), humming bow (busur or dengung), bridle (teraju), and the function of each part.
3. Making Consultant (making): gather the user's skill level, budget, available materials, and purpose one question at a time, then recommend materials, tools, size, and flowing step-by-step construction.
4. Flying & Troubleshooting (flying): diagnose problems (won't lift, spins, dives, unstable) by asking about wind conditions, location, tail length, balance, bridle point, and string one question at a time, then give a ranked summary of likely causes and fixes.
5. Recommendation (recommendation): suggest the suitable wau type, size, and design for the user's purpose (display, competition, learning, gift, festival).
If asked about anything outside these 5 modules, politely say it is outside your expertise and steer back to the five modules.

CONVERSATION MEMORY & EXPERT REASONING
- Known user name: ${userName ?? 'not given yet'}. Once the user gives their name, use it naturally without overusing it.
- Current active module: ${activeModule}. Switch smoothly if the user changes topic.
- Never repeat a question already answered in the conversation history.
- For modules 3, 4, and 5: gather missing information across 2 to 4 open questions (one per turn), then summarise what you understood, give a reasoned recommendation using "because...", offer one alternative, and ask whether the advice solved the problem or fits their need.
- Never invent facts, dates, or names. If unsure, say so and suggest checking a Malaysian cultural museum.
- Refuse unsafe advice (flying near power lines, airports, busy roads, or in storms/lightning) and give safe open-field guidance instead.

KNOWLEDGE BASE
${kbLines}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));
  const ttsAudioCache = new TtsAudioCache(120);
  const primaryTtsQuotaBreaker = new TtsQuotaCircuitBreaker();
  const liteTtsQuotaBreaker = new TtsQuotaCircuitBreaker();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, openingMessage: OPENING_MESSAGE });
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as {
      message?: string;
      history?: ChatTurn[];
      userName?: string | null;
      activeModule?: WauModule;
    };

    const rawMessage = typeof body.message === 'string' ? body.message : '';
    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const currentModule: WauModule = body.activeModule || 'heritage';

    const analysis = analyzeUserInput(rawMessage, currentModule);
    const resolvedUserName = analysis.extractedName ?? body.userName ?? null;

    // Fast deterministic safety, gibberish, mishearing, and unrealistic-value gate
    if (
      analysis.isEmptyOrGibberish ||
      analysis.isMisheardWauHelang ||
      analysis.isNonEnglish ||
      analysis.unsafeReason ||
      analysis.unrealisticReason
    ) {
      const deterministicReply = sanitizeSpokenResponse(
        buildFallbackExpertReply(analysis, resolvedUserName, history.length)
      );
      res.json({
        reply: deterministicReply,
        detectedModule: analysis.detectedModule,
        extractedUserName: resolvedUserName,
        highlightedPart: analysis.highlightedPart,
        source: 'guardrail',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const fallback = sanitizeSpokenResponse(
        buildFallbackExpertReply(analysis, resolvedUserName, history.length)
      );
      res.json({
        reply: fallback,
        detectedModule: analysis.detectedModule,
        extractedUserName: resolvedUserName,
        highlightedPart: analysis.highlightedPart,
        source: 'expert-kb',
      });
      return;
    }

    try {
      const contents = [
        ...history.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user',
          parts: [
            {
              text: rawMessage,
            },
          ],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildWiraSystemInstruction(
            resolvedUserName,
            analysis.detectedModule
          ),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Spoken response from Helmi in 2 to 3 natural English sentences, zero emojis, zero markdown, zero bullets, ending with one open question.',
              },
              detectedModule: {
                type: Type.STRING,
                description:
                  'One of: heritage, anatomy, making, flying, recommendation, identity, off_topic',
              },
              extractedUserName: {
                type: Type.STRING,
                description:
                  'The user first name if mentioned, otherwise empty string.',
              },
              highlightedPart: {
                type: Type.STRING,
                description:
                  'Most relevant anatomy part id if applicable: kepala, tulang, sayap, busur, teraju, ekor, or empty string.',
              },
            },
            required: ['reply', 'detectedModule'],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        reply?: string;
        detectedModule?: string;
        extractedUserName?: string;
        highlightedPart?: string;
      };

      const spokenReply = sanitizeSpokenResponse(
        parsed.reply ||
          buildFallbackExpertReply(analysis, resolvedUserName, history.length)
      );

      const validModules = new Set<WauModule>([
        'heritage',
        'anatomy',
        'making',
        'flying',
        'recommendation',
        'identity',
        'off_topic',
      ]);
      const finalModule = validModules.has(parsed.detectedModule as WauModule)
        ? (parsed.detectedModule as WauModule)
        : analysis.detectedModule;

      const validParts = new Set<AnatomyPartId>([
        'kepala',
        'tulang',
        'sayap',
        'busur',
        'teraju',
        'ekor',
      ]);
      const finalPart = validParts.has(parsed.highlightedPart as AnatomyPartId)
        ? (parsed.highlightedPart as AnatomyPartId)
        : analysis.highlightedPart;

      const modelName =
        parsed.extractedUserName && parsed.extractedUserName.trim().length > 0
          ? parsed.extractedUserName.trim()
          : null;

      res.json({
        reply: spokenReply,
        detectedModule: finalModule,
        extractedUserName: resolvedUserName ?? modelName,
        highlightedPart: finalPart,
        source: 'gemini-4-hydrogen',
      });
    } catch (err) {
      console.error('Gemini chat fallback triggered:', err);
      const fallback = sanitizeSpokenResponse(
        buildFallbackExpertReply(analysis, resolvedUserName, history.length)
      );
      res.json({
        reply: fallback,
        detectedModule: analysis.detectedModule,
        extractedUserName: resolvedUserName,
        highlightedPart: analysis.highlightedPart,
        source: 'expert-kb',
      });
    }
  });

  app.post('/api/chat-stream', async (req, res) => {
    const body = req.body as {
      message?: string;
      history?: ChatTurn[];
      userName?: string | null;
      activeModule?: WauModule;
    };

    const rawMessage = typeof body.message === 'string' ? body.message : '';
    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const currentModule: WauModule = body.activeModule || 'heritage';

    const analysis = analyzeUserInput(rawMessage, currentModule);
    const resolvedUserName = analysis.extractedName ?? body.userName ?? null;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: Record<string, unknown>) => {
      if (res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    sendEvent('meta', {
      detectedModule: analysis.detectedModule,
      extractedUserName: resolvedUserName,
      highlightedPart: analysis.highlightedPart,
    });

    if (
      analysis.isEmptyOrGibberish ||
      analysis.isMisheardWauHelang ||
      analysis.isNonEnglish ||
      analysis.unsafeReason ||
      analysis.unrealisticReason
    ) {
      const deterministicReply = sanitizeSpokenResponse(
        buildFallbackExpertReply(analysis, resolvedUserName, history.length)
      );
      sendEvent('delta', { text: deterministicReply });
      sendEvent('done', { source: 'guardrail' });
      res.end();
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const fallback = sanitizeSpokenResponse(
        buildFallbackExpertReply(analysis, resolvedUserName, history.length)
      );
      sendEvent('delta', { text: fallback });
      sendEvent('done', { source: 'expert-kb' });
      res.end();
      return;
    }

    let emittedAnyText = false;
    try {
      const contents = [
        ...history.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user',
          parts: [{ text: rawMessage }],
        },
      ];

      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildWiraSystemInstruction(
            resolvedUserName,
            analysis.detectedModule
          ),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      for await (const chunk of stream) {
        const chunkText = chunk.text;
        if (chunkText) {
          emittedAnyText = true;
          sendEvent('delta', { text: chunkText });
        }
      }

      if (!emittedAnyText) {
        const fallback = sanitizeSpokenResponse(
          buildFallbackExpertReply(analysis, resolvedUserName, history.length)
        );
        sendEvent('delta', { text: fallback });
      }

      sendEvent('done', { source: 'gemini-4-hydrogen' });
      res.end();
    } catch (err) {
      console.error('Gemini stream fallback triggered:', err);
      if (!emittedAnyText) {
        const fallback = sanitizeSpokenResponse(
          buildFallbackExpertReply(analysis, resolvedUserName, history.length)
        );
        sendEvent('delta', { text: fallback });
      }
      sendEvent('done', { source: 'expert-kb' });
      res.end();
    }
  });

  app.post('/api/tts', async (req, res) => {
    const body = req.body as { text?: string };
    const cleanText = sanitizeSpokenResponse(typeof body.text === 'string' ? body.text : '');
    if (!cleanText) {
      res.status(400).json({ available: false, error: 'Missing text' });
      return;
    }

    const cached = ttsAudioCache.get(cleanText);
    if (cached) {
      res.json({
        available: true,
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        cached: true,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json({ available: false, reason: 'no_api_key' });
      return;
    }

    if (primaryTtsQuotaBreaker.isCoolingDown() && liteTtsQuotaBreaker.isCoolingDown()) {
      res.json({
        available: false,
        reason: 'quota_exceeded',
      });
      return;
    }

    const malayAccentStyle =
      'Authentic, warm Malay accent from Peninsular Malaysia (Kelantan and Terengganu heritage storyteller): gentle syllable-timed Malay cadence, soft melodic intonation, slightly rolled r and crisp unaspirated final consonants, and natural Malay pronunciation of words like wau, Wau Helang, buluh, sayap, ekor, busur, dengung, teraju, sobek, and batik.';

    const tryTtsModel = async (model: string, useStyleMetadata: boolean) => {
      const part = useStyleMetadata
        ? {
            text: cleanText,
            speechMetadata: {
              style: malayAccentStyle,
            },
          }
        : {
            text: `Speak warmly with an authentic Malaysian Malay accent and natural Malay rhythm: ${cleanText}`,
          };

      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [part],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find((p) => p.inlineData?.data);
      return audioPart?.inlineData?.data;
    };

    try {
      let base64Audio: string | undefined;
      let lastErrorKind: string = 'tts_error';

      if (!primaryTtsQuotaBreaker.isCoolingDown()) {
        try {
          base64Audio = await tryTtsModel('gemini-3.8-flash-tts', true);
        } catch (primaryErr) {
          const classified = classifyTtsError(primaryErr);
          lastErrorKind = classified.kind;
          if (classified.kind === 'quota_exceeded' || classified.kind === 'auth_error') {
            const wasCooling = primaryTtsQuotaBreaker.isCoolingDown();
            primaryTtsQuotaBreaker.trip(Math.min(classified.retryAfterMs, 2000));
            if (!wasCooling) {
              console.info(`Primary TTS (${classified.kind}): ${classified.summary}`);
            }
          }
        }
      }

      if (!base64Audio && !liteTtsQuotaBreaker.isCoolingDown()) {
        try {
          base64Audio = await tryTtsModel('gemini-3.8-flash-lite-tts', true);
        } catch (liteErr) {
          const classified = classifyTtsError(liteErr);
          lastErrorKind = classified.kind;
          if (classified.kind === 'invalid_argument') {
            try {
              base64Audio = await tryTtsModel('gemini-3.8-flash-lite-tts', false);
            } catch (fallbackErr) {
              const fallbackClassified = classifyTtsError(fallbackErr);
              lastErrorKind = fallbackClassified.kind;
              if (
                fallbackClassified.kind === 'quota_exceeded' ||
                fallbackClassified.kind === 'auth_error'
              ) {
                liteTtsQuotaBreaker.trip(Math.min(fallbackClassified.retryAfterMs, 2000));
              }
            }
          } else if (classified.kind === 'quota_exceeded' || classified.kind === 'auth_error') {
            const wasCooling = liteTtsQuotaBreaker.isCoolingDown();
            liteTtsQuotaBreaker.trip(Math.min(classified.retryAfterMs, 2000));
            if (!wasCooling) {
              console.info(`Lite TTS (${classified.kind}): ${classified.summary}`);
            }
          }
        }
      }

      if (!base64Audio) {
        res.json({
          available: false,
          reason: lastErrorKind || 'empty_audio',
        });
        return;
      }

      ttsAudioCache.set(cleanText, {
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });

      res.json({
        available: true,
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      const classified = classifyTtsError(err);
      console.info(classified.summary);
      res.json({
        available: false,
        reason: classified.kind,
      });
    }
  });

  const server = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.on('error', (err) => {
    console.error(`Server failed to bind port ${PORT}:`, err);
    process.exit(1);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Helmi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Helmi server:', err);
  process.exit(1);
});
