import React, { useState } from 'react';
import { BookOpen, HelpCircle, FileText, Layout, Presentation, GitBranch, Shield, Cpu, Activity, Database, Key } from 'lucide-react';

export default function AcademicThesis() {
  const [activeTab, setActiveTab] = useState<'overview' | 'methods'>('overview');

  const sections = {
    problemStatement: {
      title: "1. Problem Statement",
      content: "Airport terminal designs are inherently complex, highly protected spatial arrangements of walls, security cordons, shopping avenues, waiting hubs, and customs control channels. While architectural master layouts are engineered as high-precision 2D CAD formats (DWG/DXF) or flat blueprints/scanned documents, these formats do not allow quick first-response emergency planning, live simulation of crowd surges, or spatial security risk audits. Converting 2D floor plans to detailed 3D layouts is historically an intensive, manual CAD-drafting process taking several days per terminal. Archiverse AI resolves this bottleneck by implementing automated semantic CNN segmentation on flat layout schematics and immediately reconstructing their geometric wall vectors and topological connectivity paths into interactive, spatial 3D environments in seconds."
    },
    objectives: {
      title: "2. Engineering Objectives & Bounds",
      bullets: [
        "Develop an automated 2D pre-processing pipeline (Binarization, Ridge Enhancement, Morphological Cleanup) to parse massive, high-resolution physical schematics.",
        "Synthesize a robust Deep Learning classifier (combining a ResNet Backbone and U-Net decoder) optimized for airport-specific structural assets (concrete perimeter, glass barriers, lounges, boarding piers, scanning corridors).",
        "Formulate a scalable CAD-to-Mesh reconstruction logic that extrudes bounding polygon edges into standardized, structurally complete 3D Mesh vertices.",
        "Engineer a Graph-Theoretic Path Planner overlay to assess real-time human throughput, gate queue models, and congestion hazards based on spatial connectivity matrices."
      ]
    },
    researchGap: {
      title: "3. Enterprise Technology Gap",
      content: "Standard architectural 2D-to-3D pipelines (such as automated residential floorplan parsers) are designed exclusively for simple residential structures—focusing on trivial elements like interior partition doors and kitchen counters. These systems break down completely when applied to large scale airport layouts. Residential networks have high partitioning density with small rooms, whereas airport systems contain massive, unpartitioned open expanses (Departure Halls, Duty-Free plazas) bounded by clear spatial security containment zones. Current ML networks do not recognize aviation-specific assets like boarding bridges (jetways), high-security scanning queues, or automated luggage carousel corridors. Our solution proposes a dedicated 'Spatial Connectivity & Functional Zone Clustering' modifier which maps global constraints of large scale terminals."
    },
    proposedSolution: {
      title: "4. Modular System Solution",
      content: "Archiverse AI introduces a hybrid, enterprise-grade deep learning and computer vision system. A dual-headed segmentation framework handles both low-level vector extraction (contour line tracking for walls) and high-level spatial AI entity labeling. An automated patch-tiling slider allows infinite floorplan sizes to be processed sequentially without exceeding VRAM bounds. The resulting polygon arrays feed dynamically into a procedural 3D modeler that executes mesh generation, light baking, and path connectivity graphs. A server-side LLM (Gemini 3.5) acts as an intelligent spatial auditor, reviewing parsed room layouts to flag non-compliant airport pathways, security locks, or passenger walk distance bottlenecks."
    },
    architecture: {
      title: "5. Production System Architecture",
      steps: [
        { name: "A. Input Module", desc: "Allows multi-format blueprint files (JPEG, PNG, CAD PDFs) containing standard airport schemas. Performs checkups on DPI, resolution, and format completeness." },
        { name: "B. Vector Preprocessing", desc: "Grayscale conversion, bilateral filtering for background noise elimination, adaptive thresholding to retain wall edges, and morphological closing to bridge sketchy blueprint lines." },
        { name: "C. U-Net Segmentation", desc: "A custom 25-layer deep U-Net model classifies pixels across five categories: structural wall, security scanner check, check-in desk, gate desk, and waiting hub." },
        { name: "D. 3D Solver Mesh Extruder", desc: "Coordinates polygon structures from segments. Constructs geometric boxes, sets ceiling height constraints, applies concrete/glass physical materials, and generates 3D models." }
      ]
    }
  };

  return (
    <div className="flex flex-col gap-6 p-1 bg-slate-950 text-slate-100 rounded-xl" id="academic-thesis-root">
      {/* Tab Navigation header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-850 pb-4">
        <div>
          <h2 className="text-xl font-sans font-bold tracking-tight text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-550" />
            <span>Architectural Research & Technical Specs</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Archiverse AI Core Systems Integration & Technical Specifications Dashboard — Enterprise Edition
          </p>
        </div>

        <div className="flex gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-md font-mono text-xs transition-all flex items-center gap-1.5 ${
              activeTab === 'overview' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Overview & Gap</span>
          </button>
          <button
            onClick={() => setActiveTab('methods')}
            className={`px-3 py-1.5 rounded-md font-mono text-xs transition-all flex items-center gap-1.5 ${
              activeTab === 'methods' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Model & Architecture</span>
          </button>
        </div>
      </div>

      {/* Tab Contents: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
          {/* Left Column: Problem & Objectives */}
          <div className="flex flex-col gap-6">
            <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-xl backdrop-blur-md">
              <h3 className="text-sm font-mono text-blue-400 font-bold uppercase tracking-wider mb-3">
                {sections.problemStatement.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                {sections.problemStatement.content}
              </p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-xl backdrop-blur-md">
              <h3 className="text-sm font-mono text-emerald-400 font-bold uppercase tracking-wider mb-3">
                {sections.objectives.title}
              </h3>
              <ul className="flex flex-col gap-2">
                {sections.objectives.bullets.map((bullet, idx) => (
                  <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 font-sans">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Research Gap & Solution */}
          <div className="flex flex-col gap-6">
            <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-xl backdrop-blur-md">
              <h3 className="text-sm font-mono text-purple-400 font-bold uppercase tracking-wider mb-3">
                {sections.researchGap.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                {sections.researchGap.content}
              </p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-xl backdrop-blur-md">
              <h3 className="text-sm font-mono text-cyan-400 font-bold uppercase tracking-wider mb-3">
                {sections.proposedSolution.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                {sections.proposedSolution.content}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab Contents: Methods & Architecture */}
      {activeTab === 'methods' && (
        <div className="flex flex-col gap-6 animate-fadeIn">
          {/* Workflow Steps Block */}
          <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-xl">
            <h3 className="text-sm font-mono text-yellow-400 font-bold uppercase tracking-wider mb-4 flex items-center gap-2">
              <GitBranch className="w-4 h-4" />
              <span>Full Pipeline Sub-Modules Overview</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {sections.architecture.steps.map((step, idx) => (
                <div key={idx} className="bg-slate-950/80 border border-slate-800/60 p-4 rounded-lg flex flex-col gap-2">
                  <span className="text-[10px] font-mono text-yellow-500 font-bold">{step.name}</span>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Deep Learning model layout parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl flex flex-col gap-4">
              <h3 className="text-sm font-mono text-red-400 font-bold uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                <span>Convolutional U-Net Classifier Specifications</span>
              </h3>
              
              <div className="flex flex-col gap-3 font-mono text-xs text-slate-300">
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Layer Count / depth:</span>
                  <span>25 layers (Down & Up stages)</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Backbone Encoder:</span>
                  <span>ResNet-50 / Pre-trained weights</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Loss Functions:</span>
                  <span>Focal Loss + Dice Coefficient Loss</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Optimizers:</span>
                  <span>AdamW with cyclic learning rates</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Class Classes Segmented:</span>
                  <span className="text-red-300">Walls, Check-ins, Gates, Seating, Scanners</span>
                </div>
              </div>

              {/* Text flowchart to look extremely research oriented */}
              <div className="bg-slate-950 p-3 rounded border border-slate-800 font-mono text-[10px] text-slate-400 leading-normal">
                <p className="text-blue-400 font-bold">Inference Segment Mapping Flow:</p>
                <p className="mt-1">Input (512x512x3) ──&gt; [Conv3x3] ──&gt; [Identity Block x3] ──&gt; MaxPool ──┐</p>
                <p className="pl-44 text-purple-400">│ (Bottleneck 64x64x512)</p>
                <p>Output (Mask 512x512x5) &lt;── [Softmax] &lt;── [UpConv x4] &lt;── [Concat Skip] &lt;──┘</p>
              </div>
            </div>

            {/* Database & API layout specifications */}
            <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl flex flex-col gap-4">
              <h3 className="text-sm font-mono text-blue-400 font-bold uppercase tracking-wider flex items-center gap-2">
                <Database className="w-4 h-4" />
                <span>MongoDB Storage Schemas & API specs</span>
              </h3>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-mono text-blue-300">MongoDB Airport Data JSON layout:</span>
                <pre className="bg-slate-950 text-emerald-400 p-3 rounded border border-slate-800/80 font-mono text-[10px] overflow-x-auto leading-relaxed">
{`{
  "_id": ObjectId("6e031a0b5a93..."),
  "name": "Delhi IGI T3 Hub",
  "dimensions": { "width": 120, "height": 70 },
  "coordinates": {
    "walls": [ { "id": "w1", "x1": -60, "y1": -35, "x2": 60, "type": "concrete" } ],
    "components": [ { "id": "c1", "type": "gate", "x": -50, "y": -18 } ]
  },
  "metrics": { "segmentationIoU": 0.94, "confidenceScore": 0.98 }
}`}
                </pre>
              </div>

              <div className="flex flex-col gap-1 text-xs text-slate-300 font-sans">
                <p className="text-slate-400 font-bold font-mono">REST API Interfaces:</p>
                <p className="font-mono text-[10px] text-blue-300 mt-1">API POST /api/reconstruct</p>
                <p className="text-xs text-slate-400 pl-4 font-sans leading-normal">Allows submitting floorplan images, custom sliders, and complex presets. Returns structural coordinates and model performance matrices.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
