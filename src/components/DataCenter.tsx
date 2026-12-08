import React, { useState, useEffect, useCallback } from 'react';
import {
  Database, RefreshCw, Trash2, ChevronRight, Eye, X,
  CheckCircle2, XCircle, Clock, Cpu, BarChart3,
  ArrowUpRight, Server, HardDrive, Layers
} from 'lucide-react';
import { safeApiFetch } from '../utils/apiClient.ts';

// ─── Types ─────────────────────────────────────────────────────────────────

interface ReconstructionRecord {
  id: number;
  session_id: string;
  blueprint_name: string | null;
  blueprint_ref: string | null;
  predicted_class: string | null;
  confidence: number | null;
  matched_template: string | null;
  reconstruction_status: 'SUCCESS' | 'FAILED' | 'PENDING';
  processing_time_ms: number | null;
  wall_count: number | null;
  room_count: number | null;
  component_count: number | null;
  gate_count: number | null;
  checkin_count: number | null;
  security_count: number | null;
  baggage_count: number | null;
  elevator_count: number | null;
  stair_count: number | null;
  source: string | null;
  created_at: string;
}

interface DatabaseStats {
  total: number;
  successful: number;
  failed: number;
  avgProcessingMs: number | null;
  avgConfidence: number | null;
  layoutDistribution: { predicted_class: string; count: number }[];
}

interface DataCenterProps {
  /** Called when user clicks "View 3D Model" for a record */
  onViewReconstruction?: (sessionId: string) => void;
}

// ─── Small helpers ──────────────────────────────────────────────────────────

function fmt(ms: number | null) {
  if (ms == null) return 'N/A';
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`;
}

function confPct(c: number | null) {
  if (c == null) return 'N/A';
  // stored as decimal 0-1 or already percent
  const pct = c <= 1 ? c * 100 : c;
  return `${pct.toFixed(1)}%`;
}

function recId(id: number) {
  return `REC-${String(id).padStart(3, '0')}`;
}

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false
    });
  } catch {
    return iso;
  }
}

// ─── Status badge ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  if (status === 'SUCCESS') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
        <CheckCircle2 className="w-2.5 h-2.5" /> SUCCESS
      </span>
    );
  }
  if (status === 'FAILED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-black uppercase tracking-widest bg-red-500/15 text-red-300 border border-red-500/30">
        <XCircle className="w-2.5 h-2.5" /> FAILED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-black uppercase tracking-widest bg-yellow-500/15 text-yellow-300 border border-yellow-500/30">
      <Clock className="w-2.5 h-2.5" /> PENDING
    </span>
  );
}

// ─── Stat card ──────────────────────────────────────────────────────────────

function StatCard({ label, value, color, icon: Icon }: {
  label: string; value: string | number; color: string; icon: React.ElementType
}) {
  return (
    <div className={`relative bg-black/60 border ${color} rounded-2xl p-5 flex flex-col gap-2 backdrop-blur-md overflow-hidden`}>
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full blur-3xl opacity-10 bg-cyan-400 pointer-events-none" />
      <div className="flex items-center gap-2 text-slate-400">
        <Icon className="w-4 h-4" />
        <span className="text-[10px] font-mono uppercase tracking-widest font-bold">{label}</span>
      </div>
      <div className="text-3xl font-black font-mono text-white tabular-nums">{value}</div>
    </div>
  );
}

// ─── Detail panel ───────────────────────────────────────────────────────────

function RecordDetail({ record, onClose, onViewModel }: {
  record: ReconstructionRecord;
  onClose: () => void;
  onViewModel?: (sessionId: string) => void;
}) {
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-800/60 last:border-0">
      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 flex-shrink-0 pt-0.5">{label}</span>
      <span className="text-xs font-mono text-slate-200 text-right break-all">{value}</span>
    </div>
  );

  const spatial = [
    ['Walls', record.wall_count],
    ['Rooms', record.room_count],
    ['Gates', record.gate_count],
    ['Check-in', record.checkin_count],
    ['Security', record.security_count],
    ['Baggage', record.baggage_count],
    ['Elevators', record.elevator_count],
    ['Stairs', record.stair_count],
    ['Total Components', record.component_count],
  ] as [string, number | null][];

  const hasSpatial = spatial.some(([, v]) => v != null);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}>
      <div
        className="relative bg-[#07080f] border border-cyan-500/20 rounded-3xl shadow-[0_0_60px_rgba(6,182,212,0.15)] w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-[#07080f] border-b border-cyan-500/15 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
              <Database className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <p className="text-xs font-mono text-cyan-400 font-black uppercase tracking-widest">Reconstruction Record</p>
              <p className="text-[10px] font-mono text-slate-500">{recId(record.id)}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-1">
          {/* Core record info */}
          <div className="bg-slate-950/60 rounded-2xl border border-slate-800/50 p-4">
            {row('Session ID', <span className="text-cyan-300">{record.session_id}</span>)}
            {row('Blueprint', record.blueprint_name ?? <span className="text-slate-600">N/A</span>)}
            {row('Predicted Layout', record.predicted_class ?? <span className="text-slate-600">N/A</span>)}
            {row('Confidence', confPct(record.confidence))}
            {row('Matched 3D Template', record.matched_template ?? <span className="text-slate-600">N/A</span>)}
            {row('Processing Time', fmt(record.processing_time_ms))}
            {row('Status', <StatusBadge status={record.reconstruction_status} />)}
            {row('Source', record.source ?? <span className="text-slate-600">N/A</span>)}
            {row('Created At', fmtDate(record.created_at))}
          </div>

          {/* Spatial breakdown */}
          <div className="pt-2">
            <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold mb-3 mt-1 flex items-center gap-2">
              <Layers className="w-3 h-3" /> Spatial Information
            </p>
            {hasSpatial ? (
              <div className="grid grid-cols-3 gap-2">
                {spatial.map(([label, val]) => (
                  <div key={label} className="bg-slate-950/60 rounded-xl border border-slate-800/50 p-3 text-center">
                    <div className="text-xl font-black font-mono text-white">{val ?? '—'}</div>
                    <div className="text-[9px] font-mono uppercase tracking-widest text-slate-500 mt-0.5">{label}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600 font-mono italic">No spatial metadata stored for this record.</p>
            )}
          </div>

          {/* Blueprint thumbnail */}
          {record.blueprint_ref && (
            <div className="pt-2">
              <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold mb-2 flex items-center gap-2">
                <Eye className="w-3 h-3" /> Blueprint Reference
              </p>
              <div className="bg-slate-950/60 rounded-xl border border-slate-800/50 p-3">
                <p className="text-[10px] font-mono text-slate-400 break-all">{record.blueprint_ref}</p>
              </div>
            </div>
          )}

          {/* View 3D model button */}
          {record.reconstruction_status === 'SUCCESS' && onViewModel && (
            <div className="pt-3">
              <button
                onClick={() => { onViewModel(record.session_id); onClose(); }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono font-black text-xs uppercase tracking-widest hover:bg-cyan-500/20 hover:border-cyan-400/50 transition-all cursor-pointer shadow-[0_0_20px_rgba(6,182,212,0.08)]"
              >
                <ArrowUpRight className="w-4 h-4" />
                VIEW 3D MODEL
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main DataCenter component ──────────────────────────────────────────────

export default function DataCenter({ onViewReconstruction }: DataCenterProps) {
  const [records, setRecords] = useState<ReconstructionRecord[]>([]);
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<ReconstructionRecord | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // ── Fetch data ────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recsRes, statsRes] = await Promise.all([
        safeApiFetch<{ success: boolean; data: ReconstructionRecord[] }>('/api/database/records'),
        safeApiFetch<{ success: boolean; data: DatabaseStats }>('/api/database/stats'),
      ]);
      setRecords(recsRes.data ?? []);
      setStats(statsRes.data ?? null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load database records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData, refreshKey]);

  // ── Delete record ─────────────────────────────────────────────────────────

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this reconstruction record? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await safeApiFetch(`/api/database/records/${id}`, { method: 'DELETE' });
      setRecords(r => r.filter(x => x.id !== id));
      if (selectedRecord?.id === id) setSelectedRecord(null);
      setRefreshKey(k => k + 1); // refresh stats
    } catch (err: any) {
      alert(`Delete failed: ${err?.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  // ── Layout distribution bar ───────────────────────────────────────────────

  const maxDist = stats ? Math.max(...(stats.layoutDistribution.map(d => d.count)), 1) : 1;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 text-left animate-fadeIn">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            <HardDrive className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-lg font-black font-mono uppercase tracking-widest text-white">
              DATA CENTER
            </h2>
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
              ARCHIVERSE AI — RECONSTRUCTION RECORDS DATABASE
            </p>
          </div>
        </div>
        <button
          onClick={() => setRefreshKey(k => k + 1)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-cyan-500/30 bg-cyan-500/5 text-cyan-300 font-mono font-bold text-xs uppercase tracking-widest hover:bg-cyan-500/15 transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* ── Error banner ───────────────────────────────────────────────── */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-950/30 border border-red-500/30 text-red-300 text-xs font-mono">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Stat cards ─────────────────────────────────────────────────── */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Total Reconstructions"
            value={stats.total}
            color="border-cyan-500/20"
            icon={Database}
          />
          <StatCard
            label="Successful"
            value={stats.successful}
            color="border-emerald-500/20"
            icon={CheckCircle2}
          />
          <StatCard
            label="Failed"
            value={stats.failed}
            color="border-red-500/20"
            icon={XCircle}
          />
          <StatCard
            label="Avg. Processing"
            value={stats.avgProcessingMs != null ? fmt(Math.round(stats.avgProcessingMs)) : 'N/A'}
            color="border-slate-700/40"
            icon={Clock}
          />
        </div>
      )}

      {/* ── Secondary stats ─────────────────────────────────────────────── */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* Avg confidence */}
          <div className="bg-black/60 border border-slate-700/40 rounded-2xl p-5 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-3">
              <Cpu className="w-4 h-4 text-indigo-400" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold">Avg. ML Confidence</span>
            </div>
            <div className="text-3xl font-black font-mono text-white">
              {stats.avgConfidence != null ? confPct(stats.avgConfidence) : 'N/A'}
            </div>
          </div>

          {/* Layout distribution */}
          <div className="bg-black/60 border border-slate-700/40 rounded-2xl p-5 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold">Layout Distribution</span>
            </div>
            {stats.layoutDistribution.length === 0 ? (
              <p className="text-xs text-slate-600 font-mono italic">No data yet.</p>
            ) : (
              <div className="space-y-2">
                {stats.layoutDistribution.map(d => (
                  <div key={d.predicted_class} className="flex items-center gap-3">
                    <span className="text-[10px] font-mono text-slate-400 w-28 truncate flex-shrink-0">{d.predicted_class}</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full transition-all duration-700"
                        style={{ width: `${(d.count / maxDist) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-300 font-bold w-4 text-right">{d.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Data Flow Pipeline visual ────────────────────────────────────── */}
      <div className="bg-black/60 border border-slate-800/50 rounded-2xl p-5 backdrop-blur-md">
        <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold mb-4 flex items-center gap-2">
          <Server className="w-3 h-3" /> Data Flow Pipeline
        </p>
        <div className="flex flex-wrap items-center gap-0">
          {[
            { label: 'Blueprint Upload', color: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/5' },
            { label: 'ML Classification', color: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/5' },
            { label: 'Template Matching', color: 'text-violet-400 border-violet-500/30 bg-violet-500/5' },
            { label: '3D Reconstruction', color: 'text-fuchsia-400 border-fuchsia-500/30 bg-fuchsia-500/5' },
            { label: 'Database Record', color: 'text-amber-400 border-amber-500/30 bg-amber-500/5' },
            { label: '3D Model Viewer', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5' },
          ].map((step, i, arr) => (
            <React.Fragment key={step.label}>
              <div className={`px-3 py-1.5 rounded-lg border text-[9px] font-mono font-black uppercase tracking-widest ${step.color}`}>
                {step.label}
              </div>
              {i < arr.length - 1 && (
                <ChevronRight className="w-3.5 h-3.5 text-slate-700 mx-0.5 flex-shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* ── Records table ──────────────────────────────────────────────── */}
      <div className="bg-black/60 border border-slate-800/50 rounded-2xl backdrop-blur-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/60 flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            Reconstruction Records
          </span>
          <span className="text-[10px] font-mono text-slate-600">{records.length} record{records.length !== 1 ? 's' : ''}</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3 text-slate-500">
            <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
            <span className="text-xs font-mono">Loading records...</span>
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/5 border border-cyan-500/15 flex items-center justify-center mb-2">
              <Database className="w-8 h-8 text-slate-700" />
            </div>
            <p className="text-sm font-mono text-slate-400 font-bold">No reconstruction records yet.</p>
            <p className="text-xs font-mono text-slate-600">Upload a blueprint to create the first record.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-800/60 text-[10px] uppercase tracking-widest text-slate-600">
                  <th className="px-5 py-3 font-bold">ID</th>
                  <th className="px-5 py-3 font-bold">Blueprint</th>
                  <th className="px-5 py-3 font-bold">Predicted Layout</th>
                  <th className="px-5 py-3 font-bold">Confidence</th>
                  <th className="px-5 py-3 font-bold">Template</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold">Time</th>
                  <th className="px-5 py-3 font-bold">Date</th>
                  <th className="px-5 py-3 font-bold"></th>
                </tr>
              </thead>
              <tbody>
                {records.map(rec => (
                  <tr
                    key={rec.id}
                    className="border-b border-slate-900/60 hover:bg-cyan-500/3 transition-colors group cursor-pointer"
                    onClick={() => setSelectedRecord(rec)}
                  >
                    <td className="px-5 py-3.5 text-cyan-400 font-black">{recId(rec.id)}</td>
                    <td className="px-5 py-3.5 text-slate-300 max-w-[140px] truncate" title={rec.blueprint_name ?? ''}>
                      {rec.blueprint_name ?? <span className="text-slate-600 italic">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-200">
                      {rec.predicted_class ?? <span className="text-slate-600 italic">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-indigo-300 font-bold">{confPct(rec.confidence)}</td>
                    <td className="px-5 py-3.5 text-slate-400 max-w-[120px] truncate" title={rec.matched_template ?? ''}>
                      {rec.matched_template ?? <span className="text-slate-600 italic">—</span>}
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={rec.reconstruction_status} /></td>
                    <td className="px-5 py-3.5 text-slate-400">{fmt(rec.processing_time_ms)}</td>
                    <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">{fmtDate(rec.created_at)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedRecord(rec)}
                          className="p-1.5 rounded-lg border border-cyan-500/25 bg-cyan-500/5 text-cyan-400 hover:bg-cyan-500/15 transition-all cursor-pointer"
                          title="View details"
                        >
                          <Eye className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDelete(rec.id)}
                          disabled={deletingId === rec.id}
                          className="p-1.5 rounded-lg border border-red-500/25 bg-red-500/5 text-red-400 hover:bg-red-500/15 transition-all cursor-pointer disabled:opacity-40"
                          title="Delete record"
                        >
                          {deletingId === rec.id
                            ? <RefreshCw className="w-3 h-3 animate-spin" />
                            : <Trash2 className="w-3 h-3" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Detail modal ───────────────────────────────────────────────── */}
      {selectedRecord && (
        <RecordDetail
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onViewModel={onViewReconstruction}
        />
      )}
    </div>
  );
}
