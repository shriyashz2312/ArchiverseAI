import React, { useState, useEffect, useRef } from 'react';
import { Sliders, CheckSquare, RefreshCw, Layers, ShieldAlert, Cpu } from 'lucide-react';
import { AirportPreset } from '../presets.ts';

interface PreprocessingPipelineProps {
  selectedPreset: AirportPreset;
  binarizationThreshold: number;
  setBinarizationThreshold: (val: number) => void;
  kernelSize: number;
  setKernelSize: (val: number) => void;
  blurRadius: number;
  setBlurRadius: (val: number) => void;
  patchOverlap: number;
  setPatchOverlap: (val: number) => void;
}

export default function PreprocessingPipeline({
  selectedPreset,
  binarizationThreshold,
  setBinarizationThreshold,
  kernelSize,
  setKernelSize,
  blurRadius,
  setBlurRadius,
  patchOverlap,
  setPatchOverlap
}: PreprocessingPipelineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeStage, setActiveStage] = useState<'raw' | 'gray' | 'edge' | 'binary' | 'morph' | 'tile'>('raw');
  const [computing, setComputing] = useState(false);
  const [zoomFactor, setZoomFactor] = useState(1);
  const [inspectedTile, setInspectedTile] = useState<{ r: number; c: number } | null>(null);

  // Trigger simulated computation pulse on slider changes
  useEffect(() => {
    setComputing(true);
    const timer = setTimeout(() => setComputing(false), 350);
    return () => clearTimeout(timer);
  }, [binarizationThreshold, kernelSize, blurRadius, patchOverlap]);

  // Render simulated CV filtering directly onto HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set high-DPI canvas clear boundary
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const w = canvas.width;
    const h = canvas.height;

    // Draw background grid representation
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, w, h);

    if (activeStage === 'raw' || activeStage === 'tile') {
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
      ctx.lineWidth = 1;
      const gridSize = 20;
      for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }

    // Translate coordinate matrix to center for preset scaling
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(2.2 * zoomFactor, 2.2 * zoomFactor);

    // Apply color modifications depending on stage
    let strokeColor = '#38bdf8'; // sky blue raw
    let fillColor = 'rgba(56, 189, 248, 0.08)';
    let wallThickness = 1.5;

    if (activeStage === 'gray') {
      strokeColor = '#64748b'; // dull gray slate
      fillColor = 'rgba(100, 116, 139, 0.06)';
      ctx.filter = `blur(${blurRadius / 2}px)`; // actual canvas CSS filtering
    } else if (activeStage === 'edge') {
      strokeColor = '#06b6d4'; // neon cyan
      fillColor = 'transparent';
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = binarizationThreshold > 60 ? 4 : 1;
    } else if (activeStage === 'binary') {
      strokeColor = binarizationThreshold > 60 ? '#ffffff' : '#475569';
      fillColor = binarizationThreshold > 60 ? 'rgba(255, 255, 255, 0.1)' : 'transparent';
      wallThickness = binarizationThreshold > 60 ? 3 : 1;
    } else if (activeStage === 'morph') {
      strokeColor = '#10b981'; // emerald green cleanup
      fillColor = 'rgba(16, 185, 129, 0.12)';
      wallThickness = kernelSize > 4 ? 4 : 2;
    }

    // Render outer boundary wall lines
    ctx.beginPath();
    selectedPreset.walls.forEach(wall => {
      // Scale coordinates back down for canvas dimensions
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
    });
    ctx.lineWidth = wallThickness;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    // Render floor plans components (hubs, gates)
    selectedPreset.components.forEach(comp => {
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      
      // Draw a rect representation representing CAD component boundary box
      ctx.beginPath();
      ctx.rect(comp.x - comp.width / 2, comp.y - comp.height / 2, comp.width, comp.height);
      ctx.fill();
      ctx.stroke();

      // Add component tiny labels
      if (activeStage === 'raw' || activeStage === 'tile') {
        ctx.fillStyle = '#64748b';
        ctx.font = '3.5px monospace';
        ctx.fillText(comp.label, comp.x - comp.width / 2, comp.y - comp.height / 2 - 1.5);
      }
    });

    ctx.restore();

    // 6. TILING/PATCHING STAGE OVERLAY
    if (activeStage === 'tile') {
      // Draw 512x512 tile outlines across complete canvas viewport
      const rows = 4;
      const cols = 6;
      const stepX = w / cols;
      const stepY = h / rows;

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)'; // Amber tiles
      ctx.lineWidth = 1.5;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * stepX;
          const y = r * stepY;

          // Draw tile cell boundary
          ctx.beginPath();
          ctx.rect(x + 2, y + 2, stepX - 4, stepY - 4);
          ctx.stroke();

          // Highlight matching inspected tile
          if (inspectedTile && inspectedTile.r === r && inspectedTile.c === c) {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
            ctx.fillRect(x + 2, y + 2, stepX - 4, stepY - 4);

            ctx.fillStyle = '#f59e0b';
            ctx.font = '10px monospace';
            ctx.fillText(`PATCH_${r}_${c} ACTIVE`, x + 8, y + 18);
            ctx.fillText(`IoU: 0.92`, x + 8, y + 30);
          } else {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
            ctx.font = '8px monospace';
            ctx.fillText(`P_${r}_${c}`, x + 10, y + 16);
          }
        }
      }
    }

  }, [selectedPreset, activeStage, binarizationThreshold, kernelSize, blurRadius, zoomFactor, inspectedTile]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-950 text-slate-100 rounded-xl" id="preprocessing-pipeline-root">
      {/* Parameters Panel Left */}
      <div className="flex flex-col gap-5 bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-md">
        <div>
          <h3 className="text-sm font-mono text-white font-bold flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <span>Classical Pre-processing Controls</span>
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Tune low-level computer vision layers to eliminate blueprint noise before neural segment input.
          </p>
        </div>

        {/* Sliders bundle */}
        <div className="flex flex-col gap-4 border-t border-slate-800 pt-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-slate-400">Guassian Blur Radius (Denoise):</span>
              <span className="text-cyan-400">{blurRadius}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="10"
              step="1"
              value={blurRadius}
              onChange={(e) => setBlurRadius(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-slate-400">Adaptive Binarization Threshold:</span>
              <span className="text-cyan-400">{binarizationThreshold} ADU</span>
            </div>
            <input
              type="range"
              min="10"
              max="150"
              step="5"
              value={binarizationThreshold}
              onChange={(e) => setBinarizationThreshold(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-slate-400">Morphology Kernel Dimension:</span>
              <span className="text-cyan-400">{kernelSize}x{kernelSize} matrix</span>
            </div>
            <input
              type="range"
              min="1"
              max="9"
              step="2"
              value={kernelSize}
              onChange={(e) => setKernelSize(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-slate-400">Tiling Overlap Scale:</span>
              <span className="text-cyan-400">{patchOverlap}% overlapping</span>
            </div>
            <input
              type="range"
              min="10"
              max="50"
              step="5"
              value={patchOverlap}
              onChange={(e) => setPatchOverlap(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>
        </div>

        {/* Live processing feedback specs */}
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-850/80 flex flex-col gap-2">
          <span className="text-[10px] font-mono text-slate-400 uppercase font-bold tracking-wider">Inference Status Engine</span>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-500">Processing State:</span>
            {computing ? (
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" /> RUNNING FILTERS
              </span>
            ) : (
              <span className="text-emerald-400 font-bold">● COLD PIPELINE OK</span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-500">Active Pipeline Operator:</span>
            <span className="text-cyan-300 font-semibold">{activeStage.toUpperCase()} FILTER</span>
          </div>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-500">Tensors Transferred:</span>
            <span className="text-indigo-400">512x512 Float32 GPU</span>
          </div>
        </div>
      </div>

      {/* Main Canvas + Stage Selector Center & Right */}
      <div className="lg:col-span-2 flex flex-col gap-4">
        {/* Stage Selector pipeline beads */}
        <div className="flex flex-wrap gap-2 p-1.5 bg-slate-900 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveStage('raw')}
            className={`flex-1 px-2 py-2 rounded-lg font-mono text-[10px] text-center transition-all ${
              activeStage === 'raw' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Raw CAD
          </button>
          <button
            onClick={() => setActiveStage('gray')}
            className={`flex-1 px-2 py-2 rounded-lg font-mono text-[10px] text-center transition-all ${
              activeStage === 'gray' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            2. Bilateral
          </button>
          <button
            onClick={() => setActiveStage('edge')}
            className={`flex-1 px-2 py-2 rounded-lg font-mono text-[10px] text-center transition-all ${
              activeStage === 'edge' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            3. Adaptive
          </button>
          <button
            onClick={() => setActiveStage('binary')}
            className={`flex-1 px-2 py-2 rounded-lg font-mono text-[10px] text-center transition-all ${
              activeStage === 'binary' ? 'bg-slate-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            4. Binarized
          </button>
          <button
            onClick={() => setActiveStage('morph')}
            className={`flex-1 px-2 py-2 rounded-lg font-mono text-[10px] text-center transition-all ${
              activeStage === 'morph' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            5. Dilation
          </button>
          <button
            onClick={() => setActiveStage('tile')}
            className={`flex-1 px-2 py-2 rounded-lg font-mono text-[10px] text-center transition-all ${
              activeStage === 'tile' ? 'bg-amber-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            6. Patch Grid
          </button>
        </div>

        {/* Live interactive visualizer canvas */}
        <div className="relative flex-1 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden min-h-[340px] flex items-center justify-center group/viewer">
          <canvas
            ref={canvasRef}
            width={640}
            height={340}
            className="w-full h-full max-h-[340px]"
            onClick={(e) => {
              if (activeStage !== 'tile') return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              const c = Math.floor((x / rect.width) * 6);
              const r = Math.floor((y / rect.height) * 4);
              setInspectedTile({ r, c });
            }}
          />

          {/* Interactive Zoom Tools floating */}
          <div className="absolute top-4 right-4 flex gap-1 z-10">
            <button
              onClick={() => setZoomFactor(prev => Math.min(prev + 0.2, 2.5))}
              className="p-1 px-2.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white"
            >
              Zoom +
            </button>
            <button
              onClick={() => setZoomFactor(prev => Math.max(prev - 0.2, 0.6))}
              className="p-1 px-2.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white"
            >
              Zoom -
            </button>
            <button
              onClick={() => { setZoomFactor(1); setInspectedTile(null); }}
              className="p-1 px-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white"
            >
              Reset
            </button>
          </div>

          {/* Informative stage banners */}
          <div className="absolute left-4 bottom-4 bg-slate-900/90 border border-slate-850 px-3 py-1.5 rounded-lg text-xs pointer-events-none text-slate-300 max-w-sm">
            {activeStage === 'raw' && "1. Raw Airport CAD blueprint schematic. Contains full text metadata, and spatial references."}
            {activeStage === 'gray' && "2. Grayscaled rendering and Bilateral Filtering. Reduces blueprint speckling without washing out crisp line arrays."}
            {activeStage === 'edge' && "3. Canny Contour enhancement mapping. Tracks pixels of changing luminances to outline structural doors, windows and barriers."}
            {activeStage === 'binary' && "4. Adaptive pixel masking. Truncates all gray metadata to feed absolute high-contrast binary pixel arrays into ML encoders."}
            {activeStage === 'morph' && "5. Morphological Dilations. Bridges broken blueprints lines automatically to prevent gaps in procedural 3D wall extrusions."}
            {activeStage === 'tile' && "6. Overlapping 512x512 Patch segmentation. Click any individual sub-grid cell unit to audit segmented weights."}
          </div>

          {/* Guide for patching interactive mode */}
          {activeStage === 'tile' && !inspectedTile && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-slate-950/90 border border-amber-500/30 text-amber-300 px-4 py-2 rounded-lg font-mono text-xs shadow-lg text-center select-none pointer-events-none animate-pulse">
              CLICK ANY TILE UNIT TO RUN INDIVIDUAL NEURAL PATCH ANALYSIS
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
