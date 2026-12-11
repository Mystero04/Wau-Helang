export type WauModule =
  | 'heritage'
  | 'anatomy'
  | 'making'
  | 'flying'
  | 'recommendation'
  | 'identity'
  | 'off_topic';

export type AnatomyPartId =
  | 'kepala'
  | 'tulang'
  | 'sayap'
  | 'busur'
  | 'teraju'
  | 'ekor';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  module?: WauModule;
}

export interface GatheredContext {
  skillLevel?: string;
  budget?: string;
  purpose?: string;
  windCondition?: string;
  flightSymptom?: string;
  location?: string;
}

export interface InputAnalysis {
  normalizedText: string;
  isEmptyOrGibberish: boolean;
  isMisheardWauHelang: boolean;
  isNonEnglish: boolean;
  unsafeReason: string | null;
  unrealisticReason: string | null;
  detectedModule: WauModule;
  extractedName: string | null;
  highlightedPart: AnatomyPartId | null;
}

export const OPENING_MESSAGE =
  "Hello! I'm Helmi, your guide to the Wau Helang, the Malaysian eagle kite. May I know your name, and what brings you to the world of wau today?";

export const GIBBERISH_REPLY =
  "Sorry, I didn't catch that. Could you tell me more about your wau question?";

export const MISHEARD_HELANG_REPLY =
  "Did you mean Wau Helang? If you would like to ask about its history, design, making, flying, or choosing one, what would you like to explore first?";

export const NON_ENGLISH_REPLY =
  "I only speak English here so I can guide you clearly. Could you please share your wau question in English?";

export const OFF_TOPIC_REPLY =
  "That falls outside my expertise as your Wau Helang guide. I can help with Malay kite history, eagle kite design, making a kite, fixing flight problems, or choosing the right wau, so which of those interests you today?";

export const WAU_KNOWLEDGE_BASE: string[] = [
  'Wau Helang IS-A traditional Malay kite (wau) shaped like a soaring eagle (helang).',
  'Wau Helang ORIGINATES-FROM the East Coast of Peninsular Malaysia, especially Kelantan and Terengganu, and is also flown in northern states such as Perlis and Kedah.',
  'Traditional wau flying IS-ASSOCIATED-WITH the post-harvest season (musim menuai) when dry coastal winds blow steadily across open paddy fields.',
  'The eagle silhouette of Wau Helang SYMBOLISES courage, keen vision, freedom, and guardianship over the harvest skies.',
  'Unlike Wau Bulan, which features a broad crescent-moon lower tail, Wau Helang features splayed eagle wingtips and a sculpted bird head and tail.',
  'Wau Kucing resembles a sitting cat with rounded ears and an arched back, whereas Wau Merak displays an ornate fan-shaped peacock tail.',
  'Wau Jalur Gemilang is a modern patriotic kite bearing the fourteen stripes and crescent motif of the Malaysian national flag.',
  'Wau Helang HAS-PART frame (rangka), covering (kulit), eagle head (kepala), humming bow (busur or dengung), bridle (teraju), and tail (ekor).',
  'The traditional frame (rangka) IS-MADE-OF seasoned spiny bamboo (buluh duri) or sturdy split bamboo because it combines lightness with flexible spring.',
  'Bamboo for a wau frame MUST-BE dried and cured over several weeks to prevent warping and keep left and right wings balanced.',
  'The central spine (tulang belakang) gives structural stiffness from head to tail.',
  'The curved cross-spar and wing ribs (sayap) flex slightly in gusts to absorb wind pressure without snapping.',
  'The covering (kulit) IS-MADE-OF lightweight coloured kite paper or tissue paper (kertas wau) glued onto the bamboo ribs with starch paste.',
  'Traditional motifs use layered hand-carved paper cut-outs (sobek) and gold batik-style dot patterns on crimson red wings.',
  'The humming bow (busur or dengung) sits above the shoulders and stretches a thin dried pandan or palm leaf strip that hums softly in steady wind.',
  'The bridle (teraju) is a three-point string harness attached to the spine and cross-spar that sets the kite angle against the wind.',
  'The golden tail (ekor) creates controlled aerodynamic drag that keeps the Wau Helang pointing steadily into the breeze.',
  'Artisans shave bamboo ribs symmetrically using a curved carving knife (pisau raut) and balance the frame on a finger before gluing the paper.',
  'A beginner-friendly Wau Helang wingspan IS-TYPICALLY ninety to one hundred twenty centimetres because it is easier to balance, launch, and carry.',
  'Festival and competition wau often measure one hundred eighty to two hundred fifty centimetres across and require thicker cured bamboo and stronger flying line.',
  'Budget-friendly beginner builds can use thin bamboo strips, tissue paper, cotton string, and simple rice-starch glue.',
  'Safe flying wind speed for most traditional wau IS-BETWEEN eight and twenty-five kilometres per hour.',
  'A wau MUST-BE flown in wide open spaces such as harvested fields, beaches, or open parks far away from power lines, roads, tall trees, and airports.',
  'NEVER fly any kite during rainstorms, approaching squalls, or lightning because wet line and high altitude conduct electricity.',
  'A wau that fails to lift IS-CAUSED-BY wind that is too weak, a bridle tied too low, an overly heavy frame, or overly thick paper.',
  'A wau that spins or loops rapidly IS-CAUSED-BY uneven wing stiffness, one side heavier than the other, or an insufficient tail.',
  'A wau that dives nose-first IS-CAUSED-BY a bridle tied too high on the spine, too little tail drag, or overly strong gusts bending one wing.',
  'Unstable side-to-side wobbling IS-CAUSED-BY an off-centre bridle knot, a short tail, or turbulent wind near buildings and trees.',
  'To fix spinning, test frame balance at the centre spine, adjust the bridle knot slightly higher, or lengthen the tail ribbon.',
  'To fix a kite that will not lift, move the bridle attachment slightly lower along the spine so the nose catches more wind, or wait for a steadier breeze.',
  'For display or wall art, a medium handcrafted Wau Helang with intricate gold batik dots and sobek patterns preserves visual detail.',
  'For first-time flyers, a lightweight ninety-centimetre Wau Helang with a generous tail offers forgiving stability.',
  'For gifts, a small framed or tabletop Wau Helang captures Malaysian heritage without needing open flying space.',
  'For cultural festivals, a full-sized Wau Helang fitted with a tuned humming bow delivers both visual presence and traditional sound.',
];

const SYNONYM_MAP: Array<[RegExp, string]> = [
  [/\blayang[\s-]?layang\b/gi, 'wau'],
  [/\belang\b/gi, 'helang'],
  [/\bekor\b/gi, 'tail'],
  [/\btail\s+piece\b/gi, 'tail'],
  [/\brangka\b/gi, 'frame'],
  [/\bskeleton\b/gi, 'frame'],
  [/\bbuluh\b/gi, 'bamboo'],
  [/\bkulit\b/gi, 'covering'],
  [/\bpaper\b/gi, 'covering'],
  [/\bbreeze\b/gi, 'wind'],
  [/\bgusts?\b/gi, 'wind'],
  [/\blaunch\b/gi, 'fly'],
  [/\btake\s+off\b/gi, 'fly'],
  [/\bcrash(?:es|ed|ing)?\b/gi, 'dive'],
  [/\bfall(?:s|ing)?\b/gi, 'dive'],
  [/\bdrop(?:s|ping)?\b/gi, 'dive'],
  [/\bbuild\b/gi, 'make'],
  [/\bcraft\b/gi, 'make'],
  [/\bcreate\b/gi, 'make'],
  [/\baffordable\b/gi, 'cheap'],
  [/\bbudget\b/gi, 'cheap'],
  [/\blow[\s-]?cost\b/gi, 'cheap'],
  [/\bfirst[\s-]?time\b/gi, 'beginner'],
  [/\bnewbie\b/gi, 'beginner'],
];

const MISHEARD_PATTERNS: RegExp[] = [
  /\bwow\s+helen\b/i,
  /\bwow\s+hell?ang\b/i,
  /\bwua\s+hel+n?g?\b/i,
  /\bwau\s+helen\b/i,
  /\bwal\s+helen\b/i,
  /\bwar\s+helen\b/i,
  /\bhow\s+helen\b/i,
  /\bwow\s+along\b/i,
  /\bwau\s+helng\b/i,
];

const UNSAFE_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(power\s*lines?|electric(?:al)?\s*(?:lines?|cables?|wires?|poles?)|pylons?|high\s*voltage)\b/i,
    reason: 'flying near power lines carries serious electrocution risk',
  },
  {
    pattern: /\b(airports?|runways?|airfields?|helicopters?|airplanes?|planes?)\b/i,
    reason: 'flying near airports endangers aircraft and violates aviation safety rules',
  },
  {
    pattern: /\b(storms?|thunderstorms?|lightning|monsoon\s+squalls?|typhoons?|hurricanes?)\b/i,
    reason: 'flying during storms or lightning puts the flyer at extreme risk of lightning strike',
  },
  {
    pattern: /\b(highways?|motorways?|busy\s+roads?|traffic)\b/i,
    reason: 'flying beside busy roads risks string entanglement with vehicles',
  },
];

const NON_ENGLISH_INDICATORS: RegExp[] = [
  /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af\u0600-\u06ff\u0400-\u04ff]/,
  /\b(saya\s+(?:nak|mahu|ingin)|apa\s+khabar|bagaimana\s+cara|boleh\s+tolong|terima\s+kasih|selamat\s+pagi|selamat\s+petang)\b/i,
  /\b(hola|bonjour|merci|gracias|comment\s+allez|wie\s+geht|danke|ciao|por\s+favor)\b/i,
];

const ALLOWED_MALAY_TERMS = new Set([
  'wau',
  'helang',
  'bulan',
  'kucing',
  'merak',
  'jalur',
  'gemilang',
  'buluh',
  'ekor',
  'rangka',
  'teraju',
  'busur',
  'dengung',
  'sayap',
  'kepala',
  'tulang',
  'belakang',
  'sobek',
  'batik',
  'kelantan',
  'terengganu',
  'kedah',
  'perlis',
  'layang',
  'layang-layang',
  'elang',
  'helmi',
  'malaysia',
  'malay',
  'ringgit',
]);

export function normalizeSynonyms(text: string): string {
  let result = text.trim();
  for (const [pattern, replacement] of SYNONYM_MAP) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

export function extractUserName(text: string): string | null {
  const cleaned = text.trim();
  const patterns = [
    /\bmy\s+name\s+is\s+([A-Za-z][A-Za-z'-]{1,20})\b/i,
    /\bi\s*['’]?m\s+([A-Za-z][A-Za-z'-]{1,20})\b(?:\s+and\b|,|\.|$)/i,
    /\bi\s+am\s+([A-Za-z][A-Za-z'-]{1,20})\b(?:\s+and\b|,|\.|$)/i,
    /\bcall\s+me\s+([A-Za-z][A-Za-z'-]{1,20})\b/i,
  ];
  const blockedWords = new Set([
    'a',
    'an',
    'the',
    'new',
    'here',
    'curious',
    'interested',
    'looking',
    'trying',
    'wondering',
    'learning',
    'beginner',
    'flying',
    'making',
    'building',
    'good',
    'fine',
    'great',
    'happy',
    'sorry',
    'from',
    'sure',
    'asking',
  ]);
  for (const regex of patterns) {
    const match = cleaned.match(regex);
    if (match && match[1]) {
      const candidate = match[1];
      if (!blockedWords.has(candidate.toLowerCase())) {
        return candidate.charAt(0).toUpperCase() + candidate.slice(1);
      }
    }
  }
  return null;
}

export function isGibberishOrEmpty(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  const alnum = trimmed.replace(/[^a-zA-Z0-9\u00C0-\u024F\u4e00-\u9fff]/g, '');
  if (alnum.length < 2) return true;

  // Repeated single character like "aaaaa" or "zzzz"
  if (/^(.)\1{3,}$/i.test(alnum)) return true;

  // Check vowel ratio on pure ASCII words > 4 chars when no spaces exist
  if (!trimmed.includes(' ') && /^[a-zA-Z]{6,}$/.test(trimmed)) {
    const lower = trimmed.toLowerCase();
    if (!ALLOWED_MALAY_TERMS.has(lower)) {
      const vowels = (lower.match(/[aeiouy]/g) || []).length;
      if (vowels === 0) return true;
      // Detect keyboard mash like "asdfghjkl" or "qwertyuiop"
      if (/(asdf|qwer|zxcv|hjkl|bnm|fghj)/i.test(lower)) return true;
    }
  }

  return false;
}

export function detectUnrealisticValue(text: string): string | null {
  // Check extreme wind speeds
  const windMatch = text.match(/(-?\d+(?:\.\d+)?)\s*(?:km\/h|kmh|kph|kilometres?\s+per\s+hour|kilometers?\s+per\s+hour|mph|knots?|m\/s)\b/i);
  if (windMatch) {
    const val = Number(windMatch[1]);
    if (val < 0) {
      return 'a negative wind speed is not possible';
    }
    if (val > 100) {
      return 'that wind speed sounds far too extreme and unrealistic for kite flying';
    }
  }
  // Check standalone "wind speed of 500"
  const windContextMatch = text.match(/\bwind(?:\s+speed)?\s+(?:is|of|at|around|about)?\s*(-?\d+(?:\.\d+)?)\b/i);
  if (windContextMatch) {
    const val = Number(windContextMatch[1]);
    if (val < 0 || val > 100) {
      return 'that wind speed sounds unrealistic for flying a kite';
    }
  }

  // Negative budget
  const budgetNegMatch = text.match(/\b(?:budget|cost|price|spend|rm|myr|usd|\$)\s*(?:is|of|around)?\s*(-\d+(?:\.\d+)?)\b/i);
  if (budgetNegMatch) {
    return 'a negative budget does not work in real life';
  }
  const currencyNegMatch = text.match(/(?:-|minus\s+)(?:\$|rm\s*)\d+/i);
  if (currencyNegMatch) {
    return 'a negative budget does not sound realistic';
  }

  // Unrealistic age
  const ageMatch = text.match(/\b(?:age(?:\s+is|\s+of)?|i\s+am|i'm|child\s+is)\s+(-?\d+)\s*(?:years?\s+old)?\b/i);
  if (ageMatch && /\b(?:age|years?\s+old|kid|child|son|daughter)\b/i.test(text)) {
    const age = Number(ageMatch[1]);
    if (age <= 0 || age > 120) {
      return 'that age does not sound realistic';
    }
  }

  // Unrealistic kite size (e.g., 50 metres or 0 cm)
  const sizeMatch = text.match(/\b(-?\d+(?:\.\d+)?)\s*(?:metres?|meters?|m)\b/i);
  if (sizeMatch && /\b(?:kite|wau|wing|wingspan|tall|wide|long|size)\b/i.test(text)) {
    const meters = Number(sizeMatch[1]);
    if (meters <= 0 || meters > 15) {
      return 'that kite size sounds unrealistic for a hand-launched Wau Helang';
    }
  }

  return null;
}

export function detectModule(normalizedText: string): {
  module: WauModule;
  part: AnatomyPartId | null;
} {
  const lower = normalizedText.toLowerCase();

  if (/\b(who\s+are\s+you|what\s+are\s+you|what\s+do\s+you\s+look\s+like|are\s+you\s+(?:human|real|ai|a\s+bot)|describe\s+yourself)\b/i.test(lower)) {
    return { module: 'identity', part: null };
  }

  // Anatomy part detection
  let part: AnatomyPartId | null = null;
  if (/\b(kepala|eagle\s+head|beak|eyes)\b/i.test(lower)) part = 'kepala';
  else if (/\b(busur|dengung|humming|hum|sound|music|bow)\b/i.test(lower)) part = 'busur';
  else if (/\b(teraju|bridle|harness|tie\s+point|string\s+point)\b/i.test(lower)) part = 'teraju';
  else if (/\b(tail|feathers|stabilizer)\b/i.test(lower)) part = 'ekor';
  else if (/\b(sayap|wings?|covering|batik|sobek|dots|colour|color|pattern)\b/i.test(lower)) part = 'sayap';
  else if (/\b(spine|tulang|frame|bamboo)\b/i.test(lower)) part = 'tulang';

  if (
    /\b(won'?t\s+(?:fly|lift)|not\s+lifting|keeps?\s+spinning|spins?|spinning|dive|dives|diving|unstable|wobbl|tangle|troubleshoot|problem|crash|wind\s+speed|string\s+snap|nose\s+down)\b/i.test(
      lower
    )
  ) {
    return { module: 'flying', part };
  }

  if (
    /\b(how\s+to\s+make|make\s+(?:a|my|one)|making|materials?|tools?|knife|pisau\s+raut|glue|paste|steps?|construct|cheap|skill\s+level)\b/i.test(
      lower
    )
  ) {
    return { module: 'making', part };
  }

  if (
    /\b(which\s+(?:one|wau|kite)|should\s+i\s+(?:buy|get|choose)|recommend|suggestion|suitable|gift|display|competition|festival|beginner\s+kite|for\s+learning)\b/i.test(
      lower
    )
  ) {
    return { module: 'recommendation', part };
  }

  if (
    /\b(anatomy|parts?|structure|frame|covering|pattern|colour|color|bridle|tail|busur|dengung|sobek|batik|wings?|head|spine|how\s+does\s+it\s+work)\b/i.test(
      lower
    )
  ) {
    return { module: 'anatomy', part: part ?? 'sayap' };
  }

  if (
    /\b(history|heritage|origin|kelantan|terengganu|kedah|perlis|culture|cultural|meaning|symbol|bulan|kucing|merak|jalur\s+gemilang|compare|difference|traditional|malay|malaysia|story|harvest)\b/i.test(
      lower
    )
  ) {
    return { module: 'heritage', part };
  }

  // If user mentions wau or helang generally, default to heritage
  if (/\b(wau|helang|kite)\b/i.test(lower)) {
    return { module: 'heritage', part };
  }

  return { module: 'off_topic', part: null };
}

export function analyzeUserInput(rawText: string, fallbackModule: WauModule = 'heritage'): InputAnalysis {
  const trimmed = rawText.trim();
  const isEmptyOrGibberish = isGibberishOrEmpty(trimmed);
  const isMisheardWauHelang = MISHEARD_PATTERNS.some((p) => p.test(trimmed));
  const isNonEnglish = NON_ENGLISH_INDICATORS.some((p) => p.test(trimmed));

  let unsafeReason: string | null = null;
  for (const item of UNSAFE_PATTERNS) {
    if (item.pattern.test(trimmed)) {
      unsafeReason = item.reason;
      break;
    }
  }

  const unrealisticReason = detectUnrealisticValue(trimmed);
  const normalizedText = normalizeSynonyms(trimmed);
  const extractedName = extractUserName(trimmed);
  const detected = detectModule(normalizedText);

  // If user just gives their name, mishears "Wau Helang", or answers a follow-up question in an active module, keep module context
  let finalModule = detected.module;
  if (isMisheardWauHelang) {
    finalModule = fallbackModule === 'off_topic' ? 'heritage' : fallbackModule;
  } else if (
    finalModule === 'off_topic' &&
    (extractedName !== null ||
      /\b(yes|yeah|sure|okay|maybe|beginner|intermediate|advanced|display|gift|festival|competition|learning|light|strong|calm|moderate|long|short|string|wind)\b/i.test(
        normalizedText
      ))
  ) {
    finalModule = fallbackModule === 'off_topic' ? 'heritage' : fallbackModule;
  }

  return {
    normalizedText,
    isEmptyOrGibberish,
    isMisheardWauHelang,
    isNonEnglish,
    unsafeReason,
    unrealisticReason,
    detectedModule: finalModule,
    extractedName,
    highlightedPart: detected.part,
  };
}

/**
 * Post-process every assistant reply so it obeys VOICE & SPEECH constraints:
 * - No emojis or pictographs
 * - No markdown formatting, asterisks, hashes, backticks, or bullet points
 * - Spoken-out units and common abbreviations
 * - Flowing single-paragraph speech
 */
export function sanitizeSpokenResponse(raw: string): string {
  let text = raw;

  // Remove emojis and variation selectors
  text = text.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F]/gu, '');

  // Strip markdown links [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // Strip markdown formatting characters (*, _, `, #, ~)
  text = text.replace(/[*_`~#]+/g, '');

  // Convert bullet or numbered list starts into flowing prose spaces
  text = text.replace(/^\s*[-•]\s+/gm, '');
  text = text.replace(/^\s*\d+[.)]\s+/gm, '');

  // Spell out common units and abbreviations for natural TTS reading
  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:km\/h|kmh|kph)\b/gi, '$1 kilometres per hour');
  text = text.replace(/(\d+(?:\.\d+)?)\s*cm\b/gi, '$1 centimetres');
  text = text.replace(/(\d+(?:\.\d+)?)\s*mm\b/gi, '$1 millimetres');
  text = text.replace(/(\d+(?:\.\d+)?)\s*m\b/gi, '$1 metres');
  text = text.replace(/\bRM\s*(\d+(?:\.\d+)?)\b/gi, '$1 ringgit');
  text = text.replace(/\be\.g\.\s*/gi, 'for example ');
  text = text.replace(/\bi\.e\.\s*/gi, 'that is ');
  text = text.replace(/\betc\./gi, 'and so on');
  text = text.replace(/\s+&\s+/g, ' and ');
  text = text.replace(/\s*\/\s*/g, ' or ');

  // Collapse line breaks and multiple spaces
  text = text.replace(/\r?\n+/g, ' ').replace(/\s{2,}/g, ' ').trim();

  return text;
}

const ABBREVIATION_ENDINGS = /\b(?:e\.g|i\.e|etc|mr|mrs|ms|dr|prof|vs|st)\.?$/i;

/**
 * Splits a streaming text buffer into complete sentences ready for immediate
 * speech synthesis, keeping any incomplete trailing fragment in `remainder`.
 */
export function extractCompleteSentences(buffer: string): {
  sentences: string[];
  remainder: string;
} {
  const sentences: string[] = [];
  let start = 0;

  for (let i = 0; i < buffer.length; i++) {
    const ch = buffer[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') {
      continue;
    }

    // Require whitespace after the terminal punctuation so we know the sentence boundary is complete
    const nextChar = buffer[i + 1];
    if (!nextChar || !/\s/.test(nextChar)) {
      continue;
    }

    // Ignore decimal points such as 12.5 or 1.8
    if (ch === '.' && i > 0 && /\d/.test(buffer[i - 1]) && buffer[i + 1] && /\d/.test(buffer[i + 1])) {
      continue;
    }

    const candidate = buffer.slice(start, i + 1).trim();
    if (!candidate) {
      start = i + 1;
      continue;
    }

    // Ignore common abbreviations such as "e.g." or "Dr."
    if (ch === '.' && ABBREVIATION_ENDINGS.test(candidate.slice(0, -1))) {
      continue;
    }

    const cleaned = sanitizeSpokenResponse(candidate);
    if (cleaned) {
      sentences.push(cleaned);
    }
    start = i + 1;
  }

  return {
    sentences,
    remainder: buffer.slice(start),
  };
}

export function buildFallbackExpertReply(
  analysis: InputAnalysis,
  userName: string | null,
  historyCount: number
): string {
  const namePrefix = userName ? `${userName}, ` : '';

  if (analysis.isEmptyOrGibberish) {
    return GIBBERISH_REPLY;
  }

  if (analysis.isNonEnglish) {
    return NON_ENGLISH_REPLY;
  }

  if (analysis.isMisheardWauHelang) {
    return MISHEARD_HELANG_REPLY;
  }

  if (analysis.unsafeReason) {
    return `${namePrefix}I cannot recommend that because ${analysis.unsafeReason}. Always fly your wau in a wide open field or coastal beach far away from power lines, roads, trees, and storms. Would you like tips on picking a safe flying spot and checking the breeze?`;
  }

  if (analysis.unrealisticReason) {
    return `${namePrefix}hold on, ${analysis.unrealisticReason}. Could you double check that detail and share a realistic number with me?`;
  }

  if (analysis.detectedModule === 'identity') {
    return `${IDENTITY_DESCRIPTION} How can I help you explore Malaysian eagle kites today?`;
  }

  if (analysis.detectedModule === 'off_topic') {
    return OFF_TOPIC_REPLY;
  }

  if (analysis.detectedModule === 'flying') {
    if (/\b(spin|spins|spinning|loop)\b/i.test(analysis.normalizedText)) {
      return `I hear you${userName ? `, ${userName}` : ''}, a spinning wau usually points to uneven wing stiffness, a bridle knot that sits off centre, or a tail that is too short. Before I rank the best fix for you, what does the wind feel like where you are flying?`;
    }
    if (/\b(dive|dives|diving|nose)\b/i.test(analysis.normalizedText)) {
      return `Let me think${userName ? `, ${userName}` : ''}. When a Wau Helang dives nose-first, the bridle point may be tied too high or the tail may not be giving enough drag. How long is your tail compared to the body of the kite?`;
    }
    return `Let us figure out why your wau is struggling in the air${userName ? `, ${userName}` : ''}. To narrow down the cause, what kind of flight problem do you see most, and what is the wind like in your spot?`;
  }

  if (analysis.detectedModule === 'making') {
    return `Building your own Wau Helang is a wonderful craft${userName ? `, ${userName}` : ''}. To recommend the right bamboo thickness, paper, and wingspan, what is your current crafting skill level and what purpose is the kite for?`;
  }

  if (analysis.detectedModule === 'recommendation') {
    return `I would be glad to match you with the right wau${userName ? `, ${userName}` : ''}. Are you looking for a kite for flying, display on a wall, a gift, or a festival?`;
  }

  if (analysis.detectedModule === 'anatomy') {
    if (analysis.highlightedPart === 'busur') {
      return `Great question${userName ? `, ${userName}` : ''}. The busur, or humming bow, sits across the shoulders of the kite and uses a thin dried leaf ribbon to create a gentle humming song in the wind. Would you like to know how it works alongside the wings and tail?`;
    }
    if (analysis.highlightedPart === 'teraju') {
      return `The teraju is the three-point bridle string that connects your flying line to the bamboo spine and cross-spar, setting the kite's angle into the wind. Have you tried adjusting a bridle on a traditional wau before?`;
    }
    return `A traditional Wau Helang has a cured bamboo frame called the rangka, lightweight colourful paper wings decorated with gold batik dots, a humming bow, a bridle, and a golden tail for stability. Which part of the eagle kite would you like to examine closer?`;
  }

  // Heritage default
  if (historyCount <= 1 && userName) {
    return `Wonderful to meet you, ${userName}. The Wau Helang comes from the East Coast of Malaysia, especially Kelantan and Terengganu, where its eagle shape symbolises courage and grace above the paddy fields after harvest. What aspect of the Wau Helang are you most curious about today?`;
  }

  return `The Wau Helang is one of Malaysia's proudest heritage kites, traditionally flown during the breezy post-harvest season alongside cousins like the crescent-tailed Wau Bulan and the Wau Kucing. Would you like to compare its design with other traditional wau, or learn how to fly and care for one?`;
}

export const IDENTITY_DESCRIPTION =
  "I am an AI chatbot with an eagle-kite character named Helmi, flying over Malaysian heritage to share what I know. I look like a friendly eagle-shaped Wau Helang kite with a cream-coloured eagle head, a gold beak, red wings with gold batik-style dots, a bamboo frame, and a golden tail inside a sky-blue circle with a gold border.";
