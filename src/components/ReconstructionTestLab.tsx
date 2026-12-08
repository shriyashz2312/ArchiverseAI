/**
 * ReconstructionTestLab.tsx
 * Developer/testing feature for the ArchiVerse AI project.
 * Systematically tests the existing reconstruction pipeline across 10 blueprint classes.
 * Reuses existing /api/testlab/run -> /api/reconstruct pipeline.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  FlaskConical, Play, ListChecks, Download, X, ChevronDown, ChevronUp,
  CheckCircle2, XCircle, AlertTriangle, Loader2, BarChart2, RefreshCw,
  Info, Clock, Cpu, Shield
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TestResult {
  testId: string;
  actualClass: string;
  imageName: string;
  predictedClass: string | null;
  confidence: number | null;
  matchedTemplate: string | null;
  processingTimeMs: number | null;
  reconstructionStatus: string;
  wallCount: number | null;
  roomCount: number | null;
  componentCount: number | null;
  dbRecordId: number | null;
  pass: boolean;
  validationStatus: string;
}

interface DatasetInfo {
  [className: string]: string[];
}

const CLASSES = ['atlanta','doublepier','heathrow','indira','lshape','rectangle','simple_square','square','tshape','ushape'] as const;
type ClassName = typeof CLASSES[number];

// ─── Metric helpers (computed from real results only) ─────────────────────────

function computeMetrics(results: TestResult[]) {
  if (results.length === 0) return null;

  const total = results.length;
  const passed = results.filter(r => r.pass).length;
  const failed = total - passed;
  const accuracy = passed / total;

  const perClass: Record<string, { tp: number; fp: number; fn: number }> = {};
  for (const cls of CLASSES) perClass[cls] = { tp: 0, fp: 0, fn: 0 };

  for (const r of results) {
    const actual = r.actualClass;
    const predicted = (r.predictedClass ?? '').toLowerCase().trim();
    if (perClass[actual]) {
      if (r.pass) perClass[actual].tp++;
      else perClass[actual].fn++;
    }
    if (predicted && predicted !== actual && perClass[predicted]) {
      perClass[predicted].fp++;
    }
  }

  let macroP = 0, macroR = 0, macroF1 = 0, classCount = 0;
  for (const cls of CLASSES) {
    const { tp, fp, fn } = perClass[cls];
    if (tp + fp + fn === 0) continue;
    const p = tp + fp > 0 ? tp / (tp + fp) : 0;
    const r = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = p + r > 0 ? 2 * p * r / (p + r) : 0;
    macroP += p; macroR += r; macroF1 += f1; classCount++;
  }
  const nC = classCount || 1;

  // Confusion matrix
  const matrix: Record<string, Record<string, number>> = {};
  for (const a of CLASSES) {
    matrix[a] = {};
    for (const p of CLASSES) matrix[a][p] = 0;
  }
  for (const r of results) {
    const actual = r.actualClass;
    const predicted = (r.predictedClass ?? '').toLowerCase().trim();
    if (matrix[actual] && predicted && matrix[actual][predicted] !== undefined) {
      matrix[actual][predicted]++;
    }
  }

  const confResults = results.filter(r => r.confidence !== null);
  const avgConf = confResults.length > 0
    ? confResults.reduce((s, r) => s + (r.confidence ?? 0), 0) / confResults.length
    : null;

  const timeResults = results.filter(r => r.processingTimeMs !== null);
  const avgTime = timeResults.length > 0
    ? timeResults.reduce((s, r) => s + (r.processingTimeMs ?? 0), 0) / timeResults.length
    : null;

  return {
    total, passed, failed, accuracy,
    precision: macroP / nC,
    recall: macroR / nC,
    f1: macroF1 / nC,
    avgConf,
    avgTime,
    matrix,
    classes: CLASSES as unknown as string[],
  };
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className={`bg-black/40 border ${color} rounded-2xl p-5 flex flex-col gap-1 min-w-[120px]`}>
      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">{label}</span>
      <span className="text-2xl font-black font-mono text-white">{value}</span>
      {sub && <span className="text-[10px] text-slate-500 font-mono">{sub}</span>}
    </div>
  );
}

function PassBadge({ pass }: { pass: boolean }) {
  return pass
    ? (
      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
        <CheckCircle2 className="w-3 h-3" />PASS
      </span>
    )
    : (
      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-red-300 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded-full">
        <XCircle className="w-3 h-3" />FAIL
      </span>
    );
}

function ConfidenceBar({ confidence }: { confidence: number | null }) {
  if (confidence === null) return <span className="text-slate-500 text-xs font-mono">N/A</span>;
  const pct = Math.round(confidence * 100);
  const color = pct >= 70 ? 'bg-emerald-500' : pct >= 45 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-slate-300">{pct}%</span>
    </div>
  );
}

// ─── Detail Modal ──────────────────────────────────────────────────────────────

function DetailModal({ result, onClose }: { result: TestResult; onClose: () => void }) {
  const fields: [string, string | number][] = [
    ['Image', result.imageName],
    ['Actual Class', result.actualClass],
    ['Predicted Class', result.predictedClass ?? 'N/A'],
    ['Confidence', result.confidence !== null ? `${(result.confidence * 100).toFixed(1)}%` : 'N/A'],
    ['Matched Template', result.matchedTemplate ?? 'N/A'],
    ['Processing Time', result.processingTimeMs !== null ? `${result.processingTimeMs} ms` : 'N/A'],
    ['Reconstruction Status', result.reconstructionStatus],
    ['Validation Status', result.validationStatus],
    ['Walls', result.wallCount !== null ? result.wallCount : 'N/A'],
    ['Rooms', result.roomCount !== null ? result.roomCount : 'N/A'],
    ['Components', result.componentCount !== null ? result.componentCount : 'N/A'],
    ['DB Record ID', result.dbRecordId !== null ? result.dbRecordId : 'N/A'],
  ];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-[#07080f] border border-cyan-500/25 rounded-3xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <span className="text-sm font-mono font-black text-cyan-400 tracking-widest uppercase flex items-center gap-2">
            <Info className="w-4 h-4" /> Test Detail
          </span>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mb-4 flex justify-center">
          <PassBadge pass={result.pass} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {fields.map(([label, value]) => (
            <div key={label} className="bg-black/40 border border-slate-800 rounded-xl p-3">
              <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-0.5">{label}</div>
              <div className="text-xs font-mono text-slate-200 break-all">{String(value)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Confusion Matrix ─────────────────────────────────────────────────────────

function ConfusionMatrix({ matrix, classes }: { matrix: Record<string, Record<string, number>>; classes: string[] }) {
  const maxVal = Math.max(1, ...classes.flatMap(a => classes.map(p => matrix[a]?.[p] ?? 0)));

  return (
    <div className="overflow-x-auto">
      <table className="text-[9px] font-mono border-collapse min-w-full">
        <thead>
          <tr>
            <th className="text-slate-500 text-[8px] p-1 text-right pr-2 font-normal whitespace-nowrap">Act↓ Pred→</th>
            {classes.map(cls => (
              <th key={cls} className="text-cyan-400 p-1 text-center font-bold tracking-tight whitespace-nowrap" style={{ minWidth: 52 }}>
                {cls.substring(0, 7)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map(actual => (
            <tr key={actual}>
              <td className="text-cyan-400 pr-2 text-right font-bold whitespace-nowrap py-0.5">{actual.substring(0, 8)}</td>
              {classes.map(predicted => {
                const val = matrix[actual]?.[predicted] ?? 0;
                const isDiag = actual === predicted;
                const intensity = val > 0 ? Math.max(0.08, val / maxVal) : 0;
                const bg = isDiag && val > 0
                  ? `rgba(16,185,129,${intensity})`
                  : val > 0
                    ? `rgba(239,68,68,${intensity * 0.7})`
                    : 'transparent';
                return (
                  <td
                    key={predicted}
                    className={`text-center p-1 rounded ${isDiag && val > 0 ? 'font-bold text-emerald-300' : val > 0 ? 'text-red-300' : 'text-slate-700'}`}
                    style={{ background: bg, minWidth: 40 }}
                  >
                    {val || '·'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ReconstructionTestLab() {
  const [dataset, setDataset] = useState<DatasetInfo>({});
  const [loadingDataset, setLoadingDataset] = useState(false);
  const [datasetError, setDatasetError] = useState<string | null>(null);

  const [selectedClasses, setSelectedClasses] = useState<string[]>([...CLASSES]);
  const [imagesPerClass, setImagesPerClass] = useState(25);

  const [singleClass, setSingleClass] = useState<string>(CLASSES[0]);
  const [singleImage, setSingleImage] = useState<string>('');

  const [running, setRunning] = useState(false);
  const [runningMsg, setRunningMsg] = useState('');
  const [clearOnBatch, setClearOnBatch] = useState(true);
  const [batchProgress, setBatchProgress] = useState<{
    currentClass: string;
    currentImage: string;
    completed: number;
    total: number;
    classIndex: number;
    totalClasses: number;
  } | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const cancelRef = useRef({ cancelled: false });

  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);
  const [showMatrix, setShowMatrix] = useState(false);
  const [showBatchConfig, setShowBatchConfig] = useState(false);
  const testIdCounter = useRef(0);

  // Load dataset on mount
  const loadDataset = useCallback(async () => {
    setLoadingDataset(true);
    setDatasetError(null);
    try {
      const res = await fetch('/api/testlab/dataset?limit=250');
      const json = await res.json();
      if (json.success) {
        setDataset(json.data);
        const firstClass = CLASSES[0];
        if (json.data[firstClass]?.length > 0) setSingleImage(json.data[firstClass][0]);
      } else {
        setDatasetError(json.error || 'Failed to load dataset.');
      }
    } catch (e: any) {
      setDatasetError(e?.message || 'Network error loading dataset.');
    } finally {
      setLoadingDataset(false);
    }
  }, []);

  useEffect(() => { loadDataset(); }, [loadDataset]);

  useEffect(() => {
    const imgs = dataset[singleClass] ?? [];
    setSingleImage(imgs[0] ?? '');
  }, [singleClass, dataset]);

  // Core test runner
  const runSingleTest = useCallback(async (className: string, imageName: string): Promise<TestResult> => {
    try {
      const res = await fetch('/api/testlab/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ className, imageName }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Test run failed');
      const t = json.test;
      return {
        testId: `T${++testIdCounter.current}`,
        actualClass: t.actualClass,
        imageName: t.imageName,
        predictedClass: t.predictedClass ?? null,
        confidence: t.confidence ?? null,
        matchedTemplate: t.matchedTemplate ?? null,
        processingTimeMs: t.processingTimeMs ?? null,
        reconstructionStatus: t.reconstructionStatus,
        wallCount: t.wallCount ?? null,
        roomCount: t.roomCount ?? null,
        componentCount: t.componentCount ?? null,
        dbRecordId: t.dbRecordId ?? null,
        pass: t.pass,
        validationStatus: t.validationStatus,
      };
    } catch (e: any) {
      return {
        testId: `T${++testIdCounter.current}`,
        actualClass: className,
        imageName,
        predictedClass: null,
        confidence: null,
        matchedTemplate: null,
        processingTimeMs: null,
        reconstructionStatus: 'FAILED',
        wallCount: null,
        roomCount: null,
        componentCount: null,
        dbRecordId: null,
        pass: false,
        validationStatus: 'FAILED',
      };
    }
  }, []);

  const handleRunSingle = async () => {
    if (!singleClass || !singleImage) return;
    setRunning(true);
    cancelRef.current.cancelled = false;
    setRunningMsg(`Testing ${singleClass}/${singleImage}...`);
    const result = await runSingleTest(singleClass, singleImage);
    setResults(prev => [result, ...prev]);
    setRunning(false);
    setRunningMsg('');
  };

  const handleRunBatch = async () => {
    if (selectedClasses.length === 0) return;
    setRunning(true);
    cancelRef.current.cancelled = false;

    if (clearOnBatch) {
      setResults([]);
    }

    const totalBatchTests = selectedClasses.reduce(
      (sum, cls) => sum + Math.min(imagesPerClass, dataset[cls]?.length ?? 0), 0
    );

    let completed = 0;

    for (let cIdx = 0; cIdx < selectedClasses.length; cIdx++) {
      if (cancelRef.current.cancelled) break;
      const cls = selectedClasses[cIdx];
      const images = (dataset[cls] ?? []).slice(0, imagesPerClass);

      for (const img of images) {
        if (cancelRef.current.cancelled) break;

        setBatchProgress({
          currentClass: cls,
          currentImage: img,
          completed,
          total: totalBatchTests,
          classIndex: cIdx + 1,
          totalClasses: selectedClasses.length,
        });

        const result = await runSingleTest(cls, img);
        completed++;

        // Add result immediately so UI table, metrics, and confusion matrix update live
        setResults(prev => [result, ...prev]);

        setBatchProgress({
          currentClass: cls,
          currentImage: img,
          completed,
          total: totalBatchTests,
          classIndex: cIdx + 1,
          totalClasses: selectedClasses.length,
        });

        // Small delay to prevent overload
        await new Promise(r => setTimeout(r, 80));
      }
    }

    setRunning(false);
    setBatchProgress(null);
    setRunningMsg('');
  };

  const handleCancel = () => { cancelRef.current.cancelled = true; };

  const handleExportCSV = () => {
    if (results.length === 0) return;
    const headers = ['testId','imageName','actualClass','predictedClass','confidence','matchedTemplate','processingTimeMs','status','validationStatus'];
    const rows = results.map(r => [
      r.testId,
      r.imageName,
      r.actualClass,
      r.predictedClass ?? '',
      r.confidence !== null ? (r.confidence * 100).toFixed(1) + '%' : '',
      r.matchedTemplate ?? '',
      r.processingTimeMs ?? '',
      r.pass ? 'PASS' : 'FAIL',
      r.validationStatus,
    ]);
    const csv = [headers, ...rows].map(row => row.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `testlab_results_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const metrics = computeMetrics(results);

  const toggleClass = (cls: string) => {
    setSelectedClasses(prev =>
      prev.includes(cls) ? prev.filter(c => c !== cls) : [...prev, cls]
    );
  };

  const batchTotal = selectedClasses.reduce(
    (sum, cls) => sum + Math.min(imagesPerClass, dataset[cls]?.length ?? 0), 0
  );

  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto w-full">

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-fuchsia-600 to-cyan-600 rounded-xl shadow-lg shadow-fuchsia-500/20">
            <FlaskConical className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black font-mono tracking-widest text-white uppercase">
              Reconstruction Test Lab
            </h1>
            <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">
              Systematic ML pipeline evaluation · 10-class blueprint classification
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {results.length > 0 && (
            <>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-widest border border-cyan-500/30 text-cyan-300 bg-cyan-950/30 hover:bg-cyan-900/40 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button
                onClick={() => setResults([])}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-widest border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800/50 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* Dataset error */}
      {datasetError && (
        <div className="flex items-center gap-3 p-4 bg-red-950/20 border border-red-500/30 rounded-2xl text-xs font-mono text-red-300">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {datasetError}
        </div>
      )}

      {/* Metrics Dashboard */}
      {metrics ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400 uppercase tracking-widest flex-wrap">
            <BarChart2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Measured on current test set ({metrics.total} tests)</span>
            <span className="text-[9px] text-slate-600 ml-1">· Distinct from training/validation accuracy</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <StatCard label="Total Tests" value={String(metrics.total)} color="border-slate-700/80" />
            <StatCard label="Passed" value={String(metrics.passed)} color="border-emerald-500/30" />
            <StatCard label="Failed" value={String(metrics.failed)} color="border-red-500/30" />
            <StatCard label="Accuracy" value={`${(metrics.accuracy * 100).toFixed(1)}%`} color="border-cyan-500/30" />
            <StatCard label="Precision" value={`${(metrics.precision * 100).toFixed(1)}%`} sub="macro-avg" color="border-indigo-500/30" />
            <StatCard label="Recall" value={`${(metrics.recall * 100).toFixed(1)}%`} sub="macro-avg" color="border-fuchsia-500/30" />
            <StatCard label="F1 Score" value={`${(metrics.f1 * 100).toFixed(1)}%`} sub="macro-avg" color="border-amber-500/30" />
            <StatCard
              label="Avg Confidence"
              value={metrics.avgConf !== null ? `${(metrics.avgConf * 100).toFixed(1)}%` : 'N/A'}
              color="border-slate-700/80"
            />
            <StatCard
              label="Avg Time"
              value={metrics.avgTime !== null ? `${Math.round(metrics.avgTime)} ms` : 'N/A'}
              color="border-slate-700/80"
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {['Total Tests','Passed','Failed','Accuracy','Avg Confidence','Avg Time'].map(l => (
            <React.Fragment key={l}>
              <StatCard label={l} value="—" color="border-slate-800/60" />
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Controls row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Single Test card */}
        <div className="bg-[#07080f]/90 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Play className="w-3.5 h-3.5 text-cyan-400" /> Single Test
          </span>
          <div className="flex gap-2">
            <div className="flex flex-col gap-1 flex-1">
              <label className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Class</label>
              <select
                value={singleClass}
                onChange={e => {
                  const newCls = e.target.value;
                  setSingleClass(newCls);
                  const imgs = dataset[newCls] ?? [];
                  if (imgs.length > 0) setSingleImage(imgs[0]);
                }}
                className="bg-black/60 border border-slate-700 text-slate-200 text-xs font-mono rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500/50 cursor-pointer"
              >
                {CLASSES.map(cls => (
                  <option key={cls} value={cls}>
                    {cls} ({dataset[cls]?.length ?? 0} imgs)
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1 flex-1">
              <label className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">
                Image ({dataset[singleClass]?.length ?? 0} available)
              </label>
              <select
                value={singleImage}
                onChange={e => setSingleImage(e.target.value)}
                className="bg-black/60 border border-slate-700 text-slate-200 text-xs font-mono rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500/50 cursor-pointer"
              >
                {loadingDataset
                  ? <option>Loading...</option>
                  : (dataset[singleClass] ?? []).map(img => <option key={img} value={img}>{img}</option>)
                }
              </select>
            </div>
          </div>
          <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 truncate">
            <span className="text-slate-600">Target:</span>
            <span className="text-cyan-400 font-bold truncate">dataset/{singleClass}/{singleImage || '—'}</span>
          </div>
          <button
            onClick={handleRunSingle}
            disabled={running || !singleImage}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-fuchsia-600 rounded-xl text-xs font-mono font-bold uppercase tracking-widest text-white shadow-lg hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer"
          >
            {running && !batchProgress ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            Run Test
          </button>
        </div>

        {/* Batch Test card */}
        <div className="bg-[#07080f]/90 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
          <button
            onClick={() => setShowBatchConfig(v => !v)}
            className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-2 cursor-pointer hover:text-slate-200 transition-colors"
          >
            <ListChecks className="w-3.5 h-3.5 text-fuchsia-400" /> Batch Test Config
            {showBatchConfig ? <ChevronUp className="w-3.5 h-3.5 ml-auto" /> : <ChevronDown className="w-3.5 h-3.5 ml-auto" />}
          </button>

          {showBatchConfig && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Images per class (max 250)</label>
                <input
                  type="number" min={1} max={250} step={1}
                  value={imagesPerClass}
                  onChange={e => setImagesPerClass(Math.min(250, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="bg-black/60 border border-slate-700 text-slate-200 text-xs font-mono rounded-xl px-3 py-2 focus:outline-none focus:border-fuchsia-500/50"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Classes to test</label>
                <div className="flex flex-wrap gap-1.5">
                  {CLASSES.map(cls => (
                    <button
                      key={cls}
                      onClick={() => toggleClass(cls)}
                      className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase tracking-widest transition-all cursor-pointer border ${
                        selectedClasses.includes(cls)
                          ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40'
                          : 'text-slate-500 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 pt-1">
                <span>Total tests planned: <strong className="text-cyan-300">{batchTotal}</strong></span>
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-400 hover:text-slate-200">
                  <input
                    type="checkbox"
                    checked={clearOnBatch}
                    onChange={e => setClearOnBatch(e.target.checked)}
                    className="rounded bg-black/60 border-slate-700 text-fuchsia-500 focus:ring-0"
                  />
                  <span>Clear previous results on start</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleRunBatch}
              disabled={running || selectedClasses.length === 0}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-fuchsia-600 to-indigo-600 rounded-xl text-xs font-mono font-bold uppercase tracking-widest text-white shadow-lg hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer"
            >
              {running && batchProgress ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ListChecks className="w-3.5 h-3.5" />}
              Run Batch Test
            </button>
            {running && (
              <button
                onClick={handleCancel}
                className="px-3 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-widest text-red-300 border border-red-500/30 hover:bg-red-950/30 transition-all cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          {/* Running progress indicators */}
          {running && batchProgress && (
            <div className="flex flex-col gap-2 p-3 bg-fuchsia-950/20 border border-fuchsia-500/30 rounded-xl">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-fuchsia-300 font-bold flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin shrink-0 text-fuchsia-400" />
                  Class {batchProgress.classIndex}/{batchProgress.totalClasses}: {batchProgress.currentClass}
                </span>
                <span className="text-cyan-300 font-bold">
                  {batchProgress.completed} / {batchProgress.total} ({Math.round((batchProgress.completed / Math.max(1, batchProgress.total)) * 100)}%)
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 transition-all duration-200"
                  style={{ width: `${(batchProgress.completed / Math.max(1, batchProgress.total)) * 100}%` }}
                />
              </div>
              <div className="text-[9px] font-mono text-slate-400 truncate">
                Testing: <span className="text-slate-200">{batchProgress.currentImage}</span>
              </div>
            </div>
          )}

          {running && !batchProgress && runningMsg && (
            <div className="flex items-center gap-2 text-[10px] font-mono text-cyan-400 bg-cyan-950/20 border border-cyan-500/20 rounded-xl px-3 py-2">
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              <span className="truncate">{runningMsg}</span>
            </div>
          )}
        </div>
      </div>

      {/* Confusion Matrix */}
      {metrics && (
        <div className="bg-[#07080f]/90 border border-slate-800 rounded-2xl overflow-hidden">
          <button
            onClick={() => setShowMatrix(v => !v)}
            className="w-full flex items-center gap-2 px-5 py-4 text-[10px] font-mono text-slate-400 uppercase tracking-widest hover:text-slate-200 transition-colors cursor-pointer"
          >
            <BarChart2 className="w-3.5 h-3.5 text-indigo-400" />
            10×10 Confusion Matrix
            <span className="ml-auto text-slate-600 text-[9px] hidden sm:block">Actual (rows) × Predicted (cols)</span>
            {showMatrix ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {showMatrix && (
            <div className="px-5 pb-5">
              <ConfusionMatrix matrix={metrics.matrix} classes={metrics.classes} />
              <div className="flex gap-4 mt-3 text-[9px] font-mono text-slate-500">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500/40 inline-block" /> Correct</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500/30 inline-block" /> Incorrect</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-800 inline-block" /> 0</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Results Table */}
      <div className="bg-[#07080f]/90 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Test Results</span>
          {results.length > 0 && (
            <span className="ml-auto text-[9px] font-mono text-slate-600">{results.length} records · click row for details</span>
          )}
        </div>

        {results.length === 0 ? (
          <div className="px-5 py-12 text-center text-xs font-mono text-slate-600">
            No test results yet. Run a single test or batch test to populate this table.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800/60">
                  {['Test','Actual Class','Predicted Class','Confidence','Template','Time (ms)','Validation','Result'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[9px] text-slate-500 uppercase tracking-widest font-bold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map(r => (
                  <tr
                    key={r.testId}
                    className="border-b border-slate-800/30 hover:bg-slate-800/20 cursor-pointer transition-colors"
                    onClick={() => setSelectedResult(r)}
                  >
                    <td className="px-4 py-3 text-slate-400">{r.testId}</td>
                    <td className="px-4 py-3 text-cyan-300 font-bold">{r.actualClass}</td>
                    <td className={`px-4 py-3 font-bold ${r.pass ? 'text-emerald-300' : r.predictedClass ? 'text-red-300' : 'text-slate-500'}`}>
                      {r.predictedClass ?? 'N/A'}
                    </td>
                    <td className="px-4 py-3"><ConfidenceBar confidence={r.confidence} /></td>
                    <td className="px-4 py-3 text-slate-400 max-w-[100px] truncate">{r.matchedTemplate ?? 'N/A'}</td>
                    <td className="px-4 py-3 text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-600" />
                        {r.processingTimeMs !== null ? r.processingTimeMs : 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[9px] font-bold uppercase ${r.validationStatus === 'VALID' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {r.validationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3"><PassBadge pass={r.pass} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Safety notice */}
      <div className="flex items-start gap-2 text-[9px] font-mono text-slate-600 px-1">
        <Shield className="w-3 h-3 shrink-0 mt-0.5 text-slate-700" />
        <span>
          All metrics are measured exclusively on actual test results. Actual class is derived from the dataset
          folder label — not from model predictions. Test Lab reuses the existing /api/reconstruct pipeline without
          duplicating reconstruction logic. No results are fabricated.
        </span>
      </div>

      {/* Detail Modal */}
      {selectedResult && (
        <DetailModal result={selectedResult} onClose={() => setSelectedResult(null)} />
      )}
    </div>
  );
}
