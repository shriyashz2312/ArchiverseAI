import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_AIRPORT_TEMPLATES, AirportPreset } from '../src/presets.js';
import { alignAndValidateTemplatePreset } from '../src/utils/spatialReconstructionEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT, 'data', 'benchmark_results');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function runSpatialBenchmark() {
  console.log('[1/4] Loaded ' + ALL_AIRPORT_TEMPLATES.length + ' airport presets.');

  const presetCatalog = ALL_AIRPORT_TEMPLATES.map((p) => {
    const compTypes: Record<string, number> = {};
    for (const c of p.components) {
      compTypes[c.type] = (compTypes[c.type] || 0) + 1;
    }
    return {
      id: p.id,
      name: p.name,
      code: p.code,
      dimensions: p.dimensions,
      area_m2: p.dimensions.width * p.dimensions.height,
      wall_count: p.walls.length,
      component_count: p.components.length,
      node_count: p.nodes.length,
      edge_count: p.edges.length,
      component_breakdown: compTypes,
    };
  });

  // Verify canonical templates
  console.log('[2/4] Verifying canonical templates through alignAndValidateTemplatePreset...');
  const canonicalResults = ALL_AIRPORT_TEMPLATES.map((preset) => {
    const beforeCount = preset.components.length;
    const validated = alignAndValidateTemplatePreset(preset);
    const afterCount = validated.components.length;
    return {
      presetId: preset.id,
      name: preset.name,
      initialComponents: beforeCount,
      validatedComponents: afterCount,
      retainedRate: afterCount / beforeCount,
      isValidCanonical: beforeCount === afterCount,
    };
  });

  // Stress testing under geometric perturbation
  console.log('[3/4] Running geometric perturbation stress testing (5 sigma levels x 100 trials)...');
  const sigmaLevels = [1.0, 2.0, 3.0, 5.0, 8.0]; // in meters
  const trialsPerPreset = 100;
  const stressResults: Record<number, any> = {};

  for (const sigma of sigmaLevels) {
    let totalPerturbed = 0;
    let preValidationViolations = 0;
    let postValidationRetained = 0;
    let postValidationRemoved = 0;
    const timings: number[] = [];

    for (const preset of ALL_AIRPORT_TEMPLATES) {
      const halfW = (preset.dimensions?.width || 120) / 2;
      const halfH = (preset.dimensions?.height || 80) / 2;
      const margin = 2.0;
      const bMinX = -halfW + margin;
      const bMaxX = halfW - margin;
      const bMinY = -halfH + margin;
      const bMaxY = halfH - margin;

      for (let t = 0; t < trialsPerPreset; t++) {
        // Create perturbed preset
        const perturbed: AirportPreset = JSON.parse(JSON.stringify(preset));
        for (const comp of perturbed.components) {
          totalPerturbed++;
          // Box-Muller Gaussian jitter
          const u1 = Math.random();
          const u2 = Math.random();
          const z0 = Math.sqrt(-2.0 * Math.log(u1 || 1e-7)) * Math.cos(2.0 * Math.PI * u2);
          const z1 = Math.sqrt(-2.0 * Math.log(u1 || 1e-7)) * Math.sin(2.0 * Math.PI * u2);
          comp.x += z0 * sigma;
          comp.y += z1 * sigma;

          // Check if perturbed outside boundary
          const compHalfW = (comp.width || 4) / 2;
          const compHalfH = (comp.height || 4) / 2;
          const isOutside =
            comp.x - compHalfW < bMinX ||
            comp.x + compHalfW > bMaxX ||
            comp.y - compHalfH < bMinY ||
            comp.y + compHalfH > bMaxY;

          if (isOutside) {
            preValidationViolations++;
          }
        }

        const startT = process.hrtime.bigint();
        const validated = alignAndValidateTemplatePreset(perturbed);
        const endT = process.hrtime.bigint();
        timings.push(Number(endT - startT) / 1000); // microseconds

        postValidationRetained += validated.components.length;
        postValidationRemoved += perturbed.components.length - validated.components.length;
      }
    }

    const preViolationRate = preValidationViolations / totalPerturbed;
    const recoveryRate = postValidationRetained / totalPerturbed;
    const pruneRate = postValidationRemoved / totalPerturbed;
    const meanTimeUs = timings.reduce((a, b) => a + b, 0) / timings.length;

    stressResults[sigma] = {
      sigma_meters: sigma,
      total_tested_components: totalPerturbed,
      pre_validation_violations: preValidationViolations,
      pre_validation_violation_rate: preViolationRate,
      post_validation_retained: postValidationRetained,
      post_validation_recovery_rate: recoveryRate,
      post_validation_pruned: postValidationRemoved,
      post_validation_prune_rate: pruneRate,
      mean_latency_microseconds: meanTimeUs,
    };

    console.log(
      `  sigma=${sigma}m: Violations=${(preViolationRate * 100).toFixed(1)}%, ` +
      `Recovered=${(recoveryRate * 100).toFixed(1)}%, Pruned=${(pruneRate * 100).toFixed(1)}%, ` +
      `Latency=${meanTimeUs.toFixed(1)} us`
    );
  }

  const outputData = {
    canonical_catalog: presetCatalog,
    canonical_validation: canonicalResults,
    perturbation_stress_test: stressResults,
  };

  const outFile = path.join(OUTPUT_DIR, 'spatial_validation_benchmark.json');
  fs.writeFileSync(outFile, JSON.stringify(outputData, null, 2), 'utf-8');
  console.log('[4/4] Spatial validation benchmark saved to ' + outFile);
}

runSpatialBenchmark();
