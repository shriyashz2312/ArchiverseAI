/**
 * ArchiVerse AI — Direct in-memory Express route handler test
 */
import express from 'express';
import { AIRPORT_PRESETS } from '../src/presets.ts';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../src/i18n/languages.ts';
import {
  classifyQueryIntent,
  generateAetherLocalizedResponse,
  AirportTelemetryContext
} from '../src/server/aetherIntelligenceEngine.ts';

const app = express();
app.use(express.json());

// Exact route definition
app.post('/api/aether/query', (req, res) => {
  try {
    const { query, activePreset, language, languageName } = req.body;

    if (!query) {
      return res.status(400).json({ success: false, error: 'Missing query parameter.' });
    }

    const rawLang = String(language || 'en').trim();
    const langCode = rawLang.toLowerCase().split('-')[0];
    const isSupported = SUPPORTED_LANGUAGES.some(l => l.code === langCode);

    if (!isSupported && langCode !== 'en') {
      return res.status(400).json({
        success: false,
        error: `Language "${language}" is not supported. Supported languages include: ${SUPPORTED_LANGUAGES.map(l => `${l.name} (${l.code})`).join(', ')}.`
      });
    }

    const langMeta = getLanguageMeta(langCode);
    const targetLangName = languageName || langMeta.name;

    const components = activePreset?.components || [];
    const busyGates = components.filter((c: any) => c.type === 'gate' && c.status === 'busy');
    const allGates = components.filter((c: any) => c.type === 'gate');
    const waitingLanes = components.filter((c: any) => c.type === 'waiting' || c.type === 'lounge');
    const securityLanes = components.filter((c: any) => c.type === 'security');
    const checkinLanes = components.filter((c: any) => c.type === 'checkin');
    const baggageLanes = components.filter((c: any) => c.type === 'baggage');

    const presetDetails: AirportTelemetryContext = {
      name: activePreset?.name || 'Generic Digital Twin Terminal',
      code: activePreset?.code || 'GEN-T1',
      dimensions: activePreset?.dimensions || { width: 100, height: 60 },
      wallCount: activePreset?.walls?.length || 0,
      gates: allGates.map((g: any) => ({ label: g.label, status: g.status, type: g.gateType })),
      checkins: checkinLanes.map((k: any) => ({ label: k.label, status: k.status })),
      seatingAreas: waitingLanes.map((s: any) => ({ label: s.label, status: s.status, x: s.x, y: s.y })),
      securityLanes: securityLanes.map((s: any) => ({ label: s.label, status: s.status })),
      baggageCount: baggageLanes.length,
      busyGates: busyGates.map((g: any) => ({ label: g.label, status: g.status })),
      totalComponentsCount: components.length
    };

    const intent = classifyQueryIntent(query);
    const localizedResult = generateAetherLocalizedResponse(intent, presetDetails, langCode);

    return res.json({
      success: true,
      source: 'AETHER CAD Heuristic Planner (Localized)',
      data: localizedResult
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Internal error' });
  }
});

function invokeRoute(body: any): Promise<{ status: number; body: any }> {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req: any = {
      body,
      url: '/api/aether/query',
      method: 'POST',
      headers: { 'content-type': 'application/json' }
    };
    const res: any = {
      status(code: number) {
        statusCode = code;
        return res;
      },
      json(data: any) {
        resolve({ status: statusCode, body: data });
      }
    };

    app(req, res);
  });
}

async function run() {
  console.log('🧪 Running In-Memory Route Invocation Tests...\n');
  let passed = 0;
  let failed = 0;

  function assert(cond: boolean, desc: string) {
    if (cond) {
      console.log(`  ✓ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${desc}`);
      failed++;
    }
  }

  const preset = AIRPORT_PRESETS[0];

  // 1. German
  console.log('[TEST 1]: German query');
  const res1 = await invokeRoute({
    query: 'Where is the most crowded zone?',
    activePreset: preset,
    language: 'de',
    languageName: 'German'
  });
  assert(res1.status === 200 && res1.body.success === true, 'German HTTP 200 OK');
  assert(res1.body.data.predictedRisk === 'Hoch', 'German predictedRisk is Hoch');
  assert(res1.body.data.statusText.includes('Überlastungsspitze'), 'German statusText localized');
  assert(res1.body.data.detailedmarkdown.includes('# Kritischer Überlastungs'), 'German markdown title localized');

  // 2. Hindi
  console.log('\n[TEST 2]: Hindi query');
  const res2 = await invokeRoute({
    query: 'Suggest layout changes to improve passenger flow.',
    activePreset: preset,
    language: 'hi',
    languageName: 'Hindi'
  });
  assert(res2.status === 200 && res2.body.success === true, 'Hindi HTTP 200 OK');
  assert(res2.body.data.predictedRisk === 'मध्यम', 'Hindi predictedRisk is मध्यम');
  assert(res2.body.data.statusText.includes('यात्री प्रवाह'), 'Hindi statusText localized');
  assert(res2.body.data.detailedmarkdown.includes('# यात्री प्रवाह'), 'Hindi markdown title localized');

  // 3. French
  console.log('\n[TEST 3]: French query');
  const res3 = await invokeRoute({
    query: 'Where is baggage claim?',
    activePreset: preset,
    language: 'fr',
    languageName: 'French'
  });
  assert(res3.status === 200 && res3.body.success === true, 'French HTTP 200 OK');
  assert(res3.body.data.predictedRisk === 'Faible', 'French predictedRisk is Faible');
  assert(res3.body.data.statusText.includes('bagages'), 'French statusText localized');
  assert(res3.body.data.detailedmarkdown.includes('# Localisation et Navigation'), 'French markdown title localized');

  // 4. English
  console.log('\n[TEST 4]: English query');
  const res4 = await invokeRoute({
    query: 'Explain the airport layout.',
    activePreset: preset,
    language: 'en',
    languageName: 'English'
  });
  assert(res4.status === 200 && res4.body.success === true, 'English HTTP 200 OK');
  assert(res4.body.data.predictedRisk === 'Low', 'English predictedRisk is Low');
  assert(res4.body.data.statusText.includes('Airport Layout'), 'English statusText localized');
  assert(res4.body.data.detailedmarkdown.includes('# Airport Layout Architecture'), 'English markdown title localized');

  // 5. Unsupported language
  console.log('\n[TEST 5]: Unsupported language');
  const res5 = await invokeRoute({
    query: 'Where is gate 1?',
    activePreset: preset,
    language: 'unsupported_alien_lang',
    languageName: 'Alien'
  });
  assert(res5.status === 400 && res5.body.success === false, 'Returns 400 for unsupported language');
  assert(res5.body.error.includes('is not supported'), 'Transparent unsupported language error');

  console.log('\n======================================================');
  console.log(`Route Test Results: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  if (failed > 0) process.exit(1);
}

run();

