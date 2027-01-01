import assert from 'node:assert/strict';
import { AfkDirector, AFK_EVENTS } from '../live/afk.mjs';
import { safe, reply } from '../live/fox.mjs';

let fakeNow = Date.parse('2027-01-01T02:30:00Z');
const afk = new AfkDirector({ safe, now: () => fakeNow });

// Pre-seed a realistic chat context before AFK starts
afk.recordComment('Valeria', 'Me encanta cómo pintas estrellas con azul cobalto');
afk.recordComment('Mateo', '¿Hoy tomas café o chocolate?');

const log = [];
const recent5Check = [];
let silentCount = 0;
let spokenCount = 0;
let groqCalls = 0;
const origAsk = afk.ask;
afk.ask = async (...args) => {
 groqCalls++;
 return origAsk(...args);
};

// Simulate 10 minutes (600s) of AFK with variable 15-40s intervals and deliberate silences
let elapsed = 0;
let step = 0;
let simulatedChoiceAnswered = false;

while (elapsed < 600) {
 const pause = 15 + ((step * 17 + 7) % 26); // deterministic variable 15..40s
 assert.ok(pause >= 15 && pause <= 40, `pause out of 15-40s range: ${pause}`);
 elapsed += pause;
 fakeNow += pause * 1000;
 step++;
 if (elapsed > 600) break;

 // ~28% silent turns (quiet breathing/looking without speaking)
 const silent = step % 4 === 2;
 if (silent) {
  silentCount++;
  log.push({ t: elapsed, pause, kind: 'silencio', text: '(silencio / gesto visual en taller)' });
  continue;
 }

 const item = await afk.next({ activity: 'retocando estrellas en el lienzo', world: { mood: 'esperanzado', fianza: 93, portraits: 4 } });
 assert.equal(item.source, 'groq', `Expected groq source on step ${step}, got fallback: ${item.texto}`);
 spokenCount++;
 log.push({
  t: elapsed,
  pause,
  kind: item.tipo,
  evento: item.evento || '-',
  invitaChat: item.invitaChat,
  source: item.source,
  text: item.texto
 });

 if (item.evento) {
  assert.ok(AFK_EVENTS.includes(item.evento), `unexpected event: ${item.evento}`);
  assert.ok(!recent5Check.slice(-5).includes(item.evento), `event repeated within last 5: ${item.evento}`);
  recent5Check.push(item.evento);
 }

 // If an interactive AFK event invited the chat to decide, test replying once
 if (item.invitaChat && !simulatedChoiceAnswered && item.evento) {
  simulatedChoiceAnswered = true;
  elapsed += 6;
  fakeNow += 6000;
  const userReply = item.evento === 'carta' ? '¡Sí, ábrela ya Fox!' : '¡Sí, dale Fox!';
  afk.recordComment('Valeria', userReply);
  const decision = afk.matchChatDecision(userReply);
  assert.ok(decision, 'Expected matchChatDecision to detect decision');
  const answer = await reply(
   { type: 'greeting', userId: 'u-valeria', name: 'Valeria', comment: userReply, afkDecision: decision, cmd: decision.action },
   new Map(),
   { scene: 'taller', mood: 'esperanzado', fianza: 93, portraits: 4, witnesses: ['@Valeria'] }
  );
  afk.recordPhrase(answer);
  log.push({
   t: elapsed,
   pause: 6,
   kind: `respuesta_decision(${decision.evento}->${decision.action})`,
   evento: decision.action,
   invitaChat: false,
   source: 'chat',
   text: answer
  });
 }
}

assert.ok(spokenCount >= 10, `Expected at least 10 spoken AFK items in 10 min, got ${spokenCount}`);
assert.ok(silentCount >= 3, `Expected deliberate silences, got ${silentCount}`);
assert.ok(groqCalls <= Math.ceil(spokenCount / 10) + 1, `Expected batching of 10, groqCalls=${groqCalls} for ${spokenCount} items`);
assert.ok(afk.recentPhrases.length <= 30 && afk.recentPhrases.length >= Math.min(spokenCount, 12));

console.log(`=== SIMULACION 10 MINUTOS (${elapsed}s) · llamadas Groq: ${groqCalls} · habladas: ${spokenCount} · silencios: ${silentCount} · frases en memoria: ${afk.recentPhrases.length} ===`);
for (const entry of log) {
 console.log(`[${String(entry.t).padStart(3, ' ')}s | +${entry.pause}s] (${entry.kind}${entry.evento && entry.evento !== '-' ? ' / ' + entry.evento : ''}) [${entry.source}] ${entry.text}`);
}
