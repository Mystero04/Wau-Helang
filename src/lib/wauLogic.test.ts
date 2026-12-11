import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OPENING_MESSAGE,
  GIBBERISH_REPLY,
  MISHEARD_HELANG_REPLY,
  NON_ENGLISH_REPLY,
  OFF_TOPIC_REPLY,
  analyzeUserInput,
  sanitizeSpokenResponse,
  extractCompleteSentences,
  buildFallbackExpertReply,
} from './wauLogic.ts';

test('opening message matches exact specification without emojis', () => {
  assert.equal(
    OPENING_MESSAGE,
    "Hello! I'm Helmi, your guide to the Wau Helang, the Malaysian eagle kite. May I know your name, and what brings you to the world of wau today?"
  );
});

test('handles gibberish and empty input cleanly', () => {
  const empty = analyzeUserInput('   ');
  assert.equal(empty.isEmptyOrGibberish, true);
  assert.equal(buildFallbackExpertReply(empty, null, 0), GIBBERISH_REPLY);

  const mash = analyzeUserInput('asdfghjkl');
  assert.equal(mash.isEmptyOrGibberish, true);
  assert.equal(buildFallbackExpertReply(mash, null, 0), GIBBERISH_REPLY);
});

test('detects misheard speech like Wow Helen and asks for confirmation', () => {
  const analysis = analyzeUserInput('Tell me about Wow Helen', 'heritage');
  assert.equal(analysis.isMisheardWauHelang, true);
  assert.equal(analysis.detectedModule, 'heritage');
  assert.equal(buildFallbackExpertReply(analysis, null, 1), MISHEARD_HELANG_REPLY);
});

test('normalizes Malay and English synonyms into module intent', () => {
  const flying = analyzeUserInput('My layang-layang keeps crashing when the breeze drops');
  assert.equal(flying.detectedModule, 'flying');

  const making = analyzeUserInput('How to craft a cheap buluh skeleton for a beginner?');
  assert.equal(making.detectedModule, 'making');

  const anatomyTail = analyzeUserInput('Tell me about the ekor on a wau');
  assert.equal(anatomyTail.detectedModule, 'anatomy');
  assert.equal(anatomyTail.highlightedPart, 'ekor');

  const anatomyBridle = analyzeUserInput('How does the teraju bridle work?');
  assert.equal(anatomyBridle.detectedModule, 'anatomy');
  assert.equal(anatomyBridle.highlightedPart, 'teraju');
});

test('detects unrealistic wind speeds, negative budgets, and unsafe flying advice', () => {
  const extremeWind = analyzeUserInput('Can I fly my wau in 500 km/h wind?');
  assert.ok(extremeWind.unrealisticReason);
  assert.match(buildFallbackExpertReply(extremeWind, 'Aiman', 2), /unrealistic/i);

  const negativeBudget = analyzeUserInput('My budget is -50 ringgit');
  assert.ok(negativeBudget.unrealisticReason);

  const powerLines = analyzeUserInput('Is it okay to fly near power lines?');
  assert.ok(powerLines.unsafeReason);
  assert.match(buildFallbackExpertReply(powerLines, 'Aiman', 2), /cannot recommend/i);
});

test('detects non-English queries and politely responds in English', () => {
  const malay = analyzeUserInput('Saya nak tahu sejarah wau helang boleh tolong?');
  assert.equal(malay.isNonEnglish, true);
  assert.equal(buildFallbackExpertReply(malay, null, 1), NON_ENGLISH_REPLY);
});

test('redirects off-topic questions politely', () => {
  const offTopic = analyzeUserInput('What is the weather on Mars and stock price of Apple?');
  assert.equal(offTopic.detectedModule, 'off_topic');
  assert.equal(buildFallbackExpertReply(offTopic, null, 1), OFF_TOPIC_REPLY);
});

test('extracts user name naturally and greets by name', () => {
  const analysis = analyzeUserInput('My name is Aiman and I love Kelantan heritage');
  assert.equal(analysis.extractedName, 'Aiman');
  assert.equal(analysis.detectedModule, 'heritage');
  const reply = buildFallbackExpertReply(analysis, 'Aiman', 1);
  assert.match(reply, /Aiman/);
});

test('sanitizeSpokenResponse strips emojis, markdown, bullets, and expands units', () => {
  const dirty = '🦅 **Great question!**\n- Fly in 15 km/h wind\n- Wingspan around 120 cm & cost RM 45.';
  const clean = sanitizeSpokenResponse(dirty);
  assert.equal(clean.includes('🦅'), false);
  assert.equal(clean.includes('**'), false);
  assert.equal(clean.includes('- '), false);
  assert.match(clean, /15 kilometres per hour/);
  assert.match(clean, /120 centimetres/);
  assert.match(clean, /45 ringgit/);
});

test('extractCompleteSentences yields completed sentences incrementally for TTS queueing', () => {
  const chunk1 = extractCompleteSentences('Nice to meet you, Amir! The wings use');
  assert.deepEqual(chunk1.sentences, ['Nice to meet you, Amir!']);
  assert.equal(chunk1.remainder.trim(), 'The wings use');

  const chunk2 = extractCompleteSentences(
    chunk1.remainder + ' lightweight paper, e.g. tissue paper. Which part next?'
  );
  assert.deepEqual(chunk2.sentences, [
    'The wings use lightweight paper, for example tissue paper.',
  ]);
  assert.equal(chunk2.remainder.trim(), 'Which part next?');
});
