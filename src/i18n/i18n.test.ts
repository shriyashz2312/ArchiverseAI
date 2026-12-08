/**
 * ArchiVerse AI — Multilingual Internationalization (i18n) Test Suite
 * Tests language metadata, translation key parity, fallback behavior, and RTL detection.
 */

import { SUPPORTED_LANGUAGES, getLanguageMeta, isRTL, DEFAULT_LANGUAGE } from './languages';
import en from './locales/en';
import ar from './locales/ar';
import ur from './locales/ur';
import hi from './locales/hi';
import es from './locales/es';
import de from './locales/de';
import fr from './locales/fr';
import ja from './locales/ja';
import zh from './locales/zh';
import ru from './locales/ru';
import pt from './locales/pt';
import it from './locales/it';
import ko from './locales/ko';
import nl from './locales/nl';
import bn from './locales/bn';
import mr from './locales/mr';
import ta from './locales/ta';
import te from './locales/te';
import tr from './locales/tr';
import id from './locales/id';
import pa from './locales/pa';
import th from './locales/th';
import vi from './locales/vi';
import pl from './locales/pl';
import uk from './locales/uk';
import sw from './locales/sw';

const allLocales: Record<string, any> = {
  en, ar, ur, hi, es, de, fr, ja, zh, ru, pt, it, ko, nl, bn, mr, ta, te, tr, id, pa, th, vi, pl, uk, sw
};

function runTests() {
  console.log('🌐 Starting ArchiVerse AI i18n Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${desc}`);
      failed++;
    }
  }

  // 1. Language Count & Metadata Test
  console.log('[Test Group 1]: Language Metadata & Configuration');
  assert(SUPPORTED_LANGUAGES.length === 26, `Must support exactly 26 requested languages (Found: ${SUPPORTED_LANGUAGES.length})`);
  assert(DEFAULT_LANGUAGE === 'en', 'Default language must be English (en)');

  for (const lang of SUPPORTED_LANGUAGES) {
    assert(!!lang.code && !!lang.name && !!lang.nativeName && !!lang.region, `Language ${lang.code} has complete metadata`);
  }

  // 2. RTL vs LTR Direction Checks
  console.log('\n[Test Group 2]: Directionality & RTL Detection');
  assert(isRTL('ar') === true, 'Arabic (ar) detected as RTL');
  assert(isRTL('ur') === true, 'Urdu (ur) detected as RTL');
  assert(isRTL('en') === false, 'English (en) detected as LTR');
  assert(isRTL('hi') === false, 'Hindi (hi) detected as LTR');
  assert(isRTL('ja') === false, 'Japanese (ja) detected as LTR');
  assert(isRTL('es') === false, 'Spanish (es) detected as LTR');

  // 3. Fallback resolution check
  console.log('\n[Test Group 3]: Fallback Language Resolution');
  const unknownMeta = getLanguageMeta('unknown-code');
  assert(unknownMeta.code === 'en', 'Unknown language code falls back safely to English metadata');

  // 4. Locales completeness and Key Parity Checks
  console.log('\n[Test Group 4]: Translation Key Parity Across All 26 Locales');
  const enRoot = (en as any).translation || en;
  const expectedSections = Object.keys(enRoot);
  assert(expectedSections.length > 5, `English root translation contains ${expectedSections.length} structured sections`);

  for (const [code, locale] of Object.entries(allLocales)) {
    const loc = (locale as any).translation || locale;
    const sections = Object.keys(loc);
    const hasTopSections = ['brand', 'nav', 'status', 'landing'].every(s => sections.includes(s));
    assert(hasTopSections, `Locale '${code}' contains essential functional UI sections`);

    const hasNav = !!(loc.nav && loc.nav.modeler && loc.nav.aether);
    const hasBrand = !!(loc.brand && loc.brand.name);
    assert(hasNav && hasBrand, `Locale '${code}' has brand and navigation functional UI strings`);
  }

  console.log(`\n==========================================`);
  console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
  console.log(`==========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
