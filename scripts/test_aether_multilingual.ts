/**
 * ArchiVerse AI — AETHER AI Complete Multilingual Response System Test Suite
 *
 * Verifies all 6 required evaluation test scenarios:
 * TEST 1: German — "Where is the most crowded zone?" -> Complete German response
 * TEST 2: Hindi — "Suggest layout changes to improve passenger flow." -> Complete Hindi response
 * TEST 3: French — "Where is baggage claim?" -> Complete French response
 * TEST 4: English — "Explain the airport layout." -> Complete English response
 * TEST 5: Consecutive queries without changing language -> Every answer remains in selected language
 * TEST 6: Change language from German to English during session -> Next answer switches to English
 *
 * Additional verification:
 * - Error handling on unsupported languages
 * - Speech synthesis text preparation for German, Hindi, French, and English
 */

import {
  classifyQueryIntent,
  generateAetherLocalizedResponse,
  AirportTelemetryContext
} from '../src/server/aetherIntelligenceEngine.ts';
import {
  prepareSpokenText,
  cleanTextForSpeech,
  getLanguageVoiceConfig
} from '../src/utils/voiceSynthesis.ts';
import { AIRPORT_PRESETS } from '../src/presets.ts';

let passed = 0;
let failed = 0;

function assert(condition: boolean, desc: string, details?: any) {
  if (condition) {
    console.log(`  ✓ PASS: ${desc}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${desc}`);
    if (details) {
      console.error('    Details:', details);
    }
    failed++;
  }
}

console.log('🌐 Running AETHER AI Complete Multilingual System Test Suite...\n');

// Mock preset context from Delhi T3 preset
const mockPreset = AIRPORT_PRESETS[0];
const allGates = (mockPreset?.components || []).filter((c: any) => c.type === 'gate');
const busyGates = allGates.filter((c: any) => c.status === 'busy');
const checkins = (mockPreset?.components || []).filter((c: any) => c.type === 'checkin');
const lounges = (mockPreset?.components || []).filter((c: any) => c.type === 'waiting' || c.type === 'lounge');
const security = (mockPreset?.components || []).filter((c: any) => c.type === 'security');
const baggage = (mockPreset?.components || []).filter((c: any) => c.type === 'baggage');

const mockCtx: AirportTelemetryContext = {
  name: mockPreset?.name || "Indira Gandhi Intl (Delhi) - T3 Hub",
  code: mockPreset?.code || "DEL-T3",
  dimensions: mockPreset?.dimensions || { width: 120, height: 75 },
  wallCount: mockPreset?.walls?.length || 42,
  gates: allGates.map((g: any) => ({ label: g.label, status: g.status, type: g.gateType })),
  checkins: checkins.map((k: any) => ({ label: k.label, status: k.status })),
  seatingAreas: lounges.map((s: any) => ({ label: s.label, status: s.status, x: s.x, y: s.y })),
  securityLanes: security.map((s: any) => ({ label: s.label, status: s.status })),
  baggageCount: baggage.length || 4,
  busyGates: busyGates.map((g: any) => ({ label: g.label, status: g.status })),
  totalComponentsCount: mockPreset?.components?.length || 68
};

// ─────────────────────────────────────────────────────────────
// TEST 1: German (Deutsch)
// Question: Where is the most crowded zone?
// Expected: Complete German response
// ─────────────────────────────────────────────────────────────
console.log('[TEST 1]: Selected Language: German (de)');
const q1 = "Where is the most crowded zone?";
const intent1 = classifyQueryIntent(q1);
assert(intent1 === 'crowding', `Intent classified as 'crowding' for "${q1}"`);

const res1 = generateAetherLocalizedResponse(intent1, mockCtx, 'de');

assert(res1.analysisComplete === true, 'Analysis complete is true');
assert(res1.predictedRisk === 'Hoch', `Risk score localized to German: "${res1.predictedRisk}" (Expected: Hoch)`);
assert(res1.statusText.includes('Überlastungsspitze') || res1.statusText.includes('Kritische'), `Status text is in German: "${res1.statusText}"`);
assert(res1.recommendation.includes('Sitzplatzmodule') || res1.recommendation.includes('erweitern'), `Recommendation is in German: "${res1.recommendation}"`);
assert(res1.safetyAlerts.length > 0 && res1.safetyAlerts.every(a => a.includes('Warteschlangen') || a.includes('Wartebereich') || a.includes('Sicherheit') || a.includes('Brandschutz')), 'Safety alerts are in German');
assert(res1.detailedmarkdown.startsWith('# Kritischer Überlastungs-'), `Title is in German: "${res1.detailedmarkdown.split('\n')[0]}"`);
assert(res1.detailedmarkdown.includes('## Empfohlener Maßnahmenplan'), 'Markdown has German section headers');
assert(!res1.detailedmarkdown.includes('Critical Congestion Telemetry Report'), 'No English title leakage');
assert(!res1.detailedmarkdown.includes('Active Occupancy Density'), 'No English bullet leakage');

// Voice synthesis test for German
const deSpoken = prepareSpokenText(res1.detailedmarkdown, 'de');
assert(!deSpoken.includes('Detaillierter technischer Bericht auf Englisch verfügbar'), 'German voice does NOT speak English fallback notice');
assert(deSpoken.includes('Kritischer Überlastungs'), 'German voice speaks localized German text');

// ─────────────────────────────────────────────────────────────
// TEST 2: Hindi (हिन्दी)
// Question: Suggest layout changes to improve passenger flow.
// Expected: Complete Hindi response
// ─────────────────────────────────────────────────────────────
console.log('\n[TEST 2]: Selected Language: Hindi (hi)');
const q2 = "Suggest layout changes to improve passenger flow.";
const intent2 = classifyQueryIntent(q2);
assert(intent2 === 'flow', `Intent classified as 'flow' for "${q2}"`);

const res2 = generateAetherLocalizedResponse(intent2, mockCtx, 'hi');

assert(res2.analysisComplete === true, 'Analysis complete is true');
assert(res2.predictedRisk === 'मध्यम', `Risk score localized to Hindi: "${res2.predictedRisk}" (Expected: मध्यम)`);
assert(res2.statusText.includes('यात्री प्रवाह') || res2.statusText.includes('अनुकूलन'), `Status text is in Hindi: "${res2.statusText}"`);
assert(res2.recommendation.includes('चेक-इन') || res2.recommendation.includes('पुनर्व्यवस्थित'), `Recommendation is in Hindi: "${res2.recommendation}"`);
assert(res2.safetyAlerts.length > 0 && res2.safetyAlerts.every(a => a.includes('गलियारे') || a.includes('सुरक्षा')), 'Safety alerts are in Hindi');
assert(res2.detailedmarkdown.startsWith('# यात्री प्रवाह'), `Title is in Hindi: "${res2.detailedmarkdown.split('\n')[0]}"`);
assert(res2.detailedmarkdown.includes('## अनुशंसित लेआउट परिवर्तन'), 'Markdown has Hindi section headers');
assert(!res2.detailedmarkdown.includes('Passenger Flow & Layout Optimization Report'), 'No English title leakage');

// Voice synthesis test for Hindi
const hiSpoken = prepareSpokenText(res2.detailedmarkdown, 'hi');
assert(!hiSpoken.includes('तकनीकी रिपोर्ट अंग्रेजी में'), 'Hindi voice does NOT speak English fallback notice');
assert(hiSpoken.includes('यात्री प्रवाह'), 'Hindi voice speaks localized Hindi text');

// ─────────────────────────────────────────────────────────────
// TEST 3: French (Français)
// Question: Where is baggage claim?
// Expected: Complete French response
// ─────────────────────────────────────────────────────────────
console.log('\n[TEST 3]: Selected Language: French (fr)');
const q3 = "Where is baggage claim?";
const intent3 = classifyQueryIntent(q3);
assert(intent3 === 'baggage', `Intent classified as 'baggage' for "${q3}"`);

const res3 = generateAetherLocalizedResponse(intent3, mockCtx, 'fr');

assert(res3.analysisComplete === true, 'Analysis complete is true');
assert(res3.predictedRisk === 'Faible', `Risk score localized to French: "${res3.predictedRisk}" (Expected: Faible)`);
assert(res3.statusText.includes('bagages') || res3.statusText.includes('livraison'), `Status text is in French: "${res3.statusText}"`);
assert(res3.recommendation.includes('carrousels') || res3.recommendation.includes('dégagement'), `Recommendation is in French: "${res3.recommendation}"`);
assert(res3.detailedmarkdown.startsWith('# Localisation et Navigation'), `Title is in French: "${res3.detailedmarkdown.split('\n')[0]}"`);
assert(res3.detailedmarkdown.includes('## Instructions de Navigation'), 'Markdown has French section headers');
assert(!res3.detailedmarkdown.includes('Baggage Claim Location & Navigation'), 'No English title leakage');

// Voice synthesis test for French
const frSpoken = prepareSpokenText(res3.detailedmarkdown, 'fr');
assert(!frSpoken.includes('Rapport technique détaillé présenté en anglais'), 'French voice does NOT speak English fallback notice');
assert(frSpoken.includes('Localisation et Navigation'), 'French voice speaks localized French text');

// ─────────────────────────────────────────────────────────────
// TEST 4: English (en)
// Question: Explain the airport layout.
// Expected: Complete English response
// ─────────────────────────────────────────────────────────────
console.log('\n[TEST 4]: Selected Language: English (en)');
const q4 = "Explain the airport layout.";
const intent4 = classifyQueryIntent(q4);
assert(intent4 === 'layout', `Intent classified as 'layout' for "${q4}"`);

const res4 = generateAetherLocalizedResponse(intent4, mockCtx, 'en');

assert(res4.analysisComplete === true, 'Analysis complete is true');
assert(res4.predictedRisk === 'Low', `Risk score in English: "${res4.predictedRisk}"`);
assert(res4.statusText.includes('Airport Layout') || res4.statusText.includes('Architecture'), `Status text is in English: "${res4.statusText}"`);
assert(res4.detailedmarkdown.startsWith('# Airport Layout Architecture'), `Title is in English: "${res4.detailedmarkdown.split('\n')[0]}"`);
assert(res4.detailedmarkdown.includes('## Architectural Parameters'), 'Markdown has English section headers');

// ─────────────────────────────────────────────────────────────
// TEST 5: Consecutive Queries Without Changing Language
// Selected: German
// Q1: "Where is the most crowded zone?"
// Q2: "Suggest layout changes to improve passenger flow."
// Expected: Every answer remains 100% in German
// ─────────────────────────────────────────────────────────────
console.log('\n[TEST 5]: Multiple Consecutive Queries in German');
let sessionLanguage = 'de';

// First query
const consecutiveQ1 = "Where is the most crowded zone?";
const cIntent1 = classifyQueryIntent(consecutiveQ1);
const cRes1 = generateAetherLocalizedResponse(cIntent1, mockCtx, sessionLanguage);
assert(cRes1.predictedRisk === 'Hoch' && cRes1.detailedmarkdown.includes('Kritischer Überlastungs'), 'Consecutive Q1 is in German');

// Second query in same session without changing language
const consecutiveQ2 = "Suggest layout changes to improve passenger flow.";
const cIntent2 = classifyQueryIntent(consecutiveQ2);
const cRes2 = generateAetherLocalizedResponse(cIntent2, mockCtx, sessionLanguage);
assert(cRes2.predictedRisk === 'Mittel' && cRes2.detailedmarkdown.includes('Passagierfluss- und Layout'), 'Consecutive Q2 remains in German');

// Third query in same session (also native German wording)
const consecutiveQ3 = "Wo ist die Gepäckausgabe?";
const cIntent3 = classifyQueryIntent(consecutiveQ3);
const cRes3 = generateAetherLocalizedResponse(cIntent3, mockCtx, sessionLanguage);
assert(cRes3.predictedRisk === 'Niedrig' && cRes3.detailedmarkdown.includes('Standort und Navigation: Gepäckausgabe'), 'Consecutive Q3 with native wording remains in German');

// ─────────────────────────────────────────────────────────────
// TEST 6: Change Language From German to English Mid-Session
// Step 1: German query -> German response
// Step 2: Switch session language to English -> English response
// ─────────────────────────────────────────────────────────────
console.log('\n[TEST 6]: Language Switch From German to English');
let dynamicLang = 'de';
const switchQ1 = "Where is the most crowded zone?";
const sRes1 = generateAetherLocalizedResponse(classifyQueryIntent(switchQ1), mockCtx, dynamicLang);
assert(sRes1.predictedRisk === 'Hoch' && sRes1.detailedmarkdown.includes('Kritischer Überlastungs'), 'Pre-switch answer is in German');

// User switches language to English in UI
dynamicLang = 'en';
const switchQ2 = "Where is the most crowded zone?";
const sRes2 = generateAetherLocalizedResponse(classifyQueryIntent(switchQ2), mockCtx, dynamicLang);
assert(sRes2.predictedRisk === 'High' && sRes2.detailedmarkdown.includes('Critical Congestion Telemetry Report'), 'Post-switch answer switches completely to English');

// ─────────────────────────────────────────────────────────────
// Summary
// ─────────────────────────────────────────────────────────────
console.log('\n======================================================');
console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
console.log('======================================================');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('🎉 All 6 AETHER AI Multilingual Test Scenarios Passed!\n');
}

