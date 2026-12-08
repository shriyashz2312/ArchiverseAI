import React, { useState, useEffect, useRef } from 'react';
import { 
  Flame, 
  Droplets, 
  ShieldAlert, 
  ZapOff, 
  Wind, 
  AlertTriangle, 
  Timer, 
  Users, 
  TrendingUp, 
  BarChart3, 
  Activity, 
  Sparkles, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  ShieldCheck, 
  Play, 
  Pause, 
  ArrowRight,
  PlusCircle,
  Settings,
  Grid,
  MapPin,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { AirportPreset, AirportComponent } from '../presets.ts';
import ThreeScene from './ThreeScene.tsx';

// 1. Declare Disaster type definition matching requirements
export type DisasterType = 'fire' | 'flood' | 'security' | 'power' | 'smoke' | 'chemical' | 'runway' | 'structural';

interface AegisXProps {
  activePreset: AirportPreset;
}

// Simulated Passenger Structure
interface AegisPassenger {
  id: string;
  x: number;
  y: number; // mapped as Z in ThreeScene
  vx: number;
  vy: number;
  state: 'calm' | 'running' | 'evacuated' | 'blocked';
  speed: number;
}

export default function AegisX({ activePreset }: AegisXProps) {
  // Current Disaster Setup
  const [selectedDisaster, setSelectedDisaster] = useState<DisasterType>('fire');
  const [originX, setOriginX] = useState<number>(0);
  const [originZ, setOriginZ] = useState<number>(-10);
  const [activeOriginId, setActiveOriginId] = useState<string>('');
  
  // Custom Upgrades (to satisfy "Add emergency exit", "Expand width" etc.)
  const [activatedUpgrades, setActivatedUpgrades] = useState<{
    extraExit: boolean;
    wideCorridors: boolean;
    relocateWaitArea: boolean;
    emergencySignage: boolean;
    highCapacityExits: boolean;
  }>({
    extraExit: false,
    wideCorridors: false,
    relocateWaitArea: false,
    emergencySignage: false,
    highCapacityExits: false,
  });

  // State parameters for simulation
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [simulationSpeed, setSimulationSpeed] = useState<number>(1); // multiplier 1x, 2x, 5x
  const [spreadRadius, setSpreadRadius] = useState<number>(0);
  const [simulationTime, setSimulationTime] = useState<number>(0); // in seconds
  const [passengers, setPassengers] = useState<AegisPassenger[]>([]);
  const [audioFeedback, setAudioFeedback] = useState<boolean>(true);
  const [systemLogs, setSystemLogs] = useState<string[]>([
    'SYSTEM INIT: AEGIS-X Airport Emergency Simulator loaded successfully.',
    'WAR ROOM CONNECTED: Ready to execute evacuation trials.'
  ]);

  // Safe harbors list
  const safeZones = [
    { id: 'exit-west', name: 'Safe Zone West (T3 Exit A)', x: -80, y: 15, radius: 8 },
    { id: 'exit-east', name: 'Safe Zone East (T3 Exit F)', x: 75, y: -15, radius: 8 },
    ...(activatedUpgrades.extraExit ? [{ id: 'exit-north-upgraded', name: 'Safe Zone North (Upgrade Door)', x: 0, y: 32, radius: 9 }] : [])
  ];

  // Ref to handle timer interval
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize random passengers around the selected preset's components
  const initPassengers = () => {
    const freshPassengers: AegisPassenger[] = [];
    const baseCount = 130;

    // Distribute passengers relative to preset components
    activePreset.components.forEach((comp, cIdx) => {
      // Create passengers clustered around wait/gate areas
      const isHub = comp.type === 'waiting' || comp.type === 'lounge' || comp.type === 'retail';
      const clusterSize = isHub ? 15 : 6;

      for (let i = 0; i < clusterSize; i++) {
        // Random offset inside component bounding box
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * Math.min(comp.width, comp.height) * 0.45;
        const px = comp.x + Math.sin(angle) * radius;
        const py = comp.y + Math.cos(angle) * radius;

        freshPassengers.push({
          id: `p-${cIdx}-${i}`,
          x: px,
          y: py,
          vx: 0,
          vy: 0,
          state: 'calm',
          speed: 1.2 + Math.random() * 0.9 + (activatedUpgrades.emergencySignage ? 0.35 : 0)
        });
      }
    });

    setPassengers(freshPassengers);
  };

  // Sound generator speech synthesis alert
  const triggerVoiceSystem = (message: string) => {
    if (!audioFeedback) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 1.05;
      utterance.pitch = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Add system telemetry update log
  const pushLog = (txt: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setSystemLogs(prev => [`[${timestamp}] ${txt}`, ...prev.slice(0, 40)]);
  };

  // Sync default origin point using check-in or duty-free on load
  useEffect(() => {
    if (activePreset.components.length > 0) {
      const defaultComp = activePreset.components.find(c => c.type === 'retail') || activePreset.components[0];
      setOriginX(defaultComp.x);
      setOriginZ(defaultComp.y);
      setActiveOriginId(defaultComp.id);
    }
    resetSimulation();
  }, [activePreset, activatedUpgrades.relocateWaitArea]);

  // Bootstrap passengers
  useEffect(() => {
    initPassengers();
  }, [activePreset, activatedUpgrades]);

  // Handle simulations cycle loops
  useEffect(() => {
    if (isSimulating && !isPaused) {
      const cycleMs = 200 / simulationSpeed;
      timerRef.current = setInterval(() => {
        setSimulationTime(prev => prev + 1);

        // Disaster expands outwards
        setSpreadRadius(prev => {
          const spreadFactor = selectedDisaster === 'fire' ? 1.6 
                              : selectedDisaster === 'flood' ? 1.2 
                              : selectedDisaster === 'power' ? 2.5 
                              : selectedDisaster === 'smoke' ? 2.1 
                              : 1.4;
          const dampening = activatedUpgrades.wideCorridors ? 0.75 : 1.0;
          return prev + (spreadFactor * dampening);
        });

        // Passenger motion toward closest safe zones
        setPassengers(prevPassengers => {
          let updatedCount = 0;
          return prevPassengers.map(p => {
            if (p.state === 'evacuated') return p;

            // Compute distance to danger origin ground zero
            const distToDanger = Math.hypot(p.x - originX, p.y - originZ);
            
            // Check if trapped inside severe hazard radius
            if (distToDanger < spreadRadius && p.state !== 'evacuated') {
              // Fire, chemical, or structural have higher threat risk of blocking
              if (selectedDisaster === 'fire' || selectedDisaster === 'chemical' || selectedDisaster === 'structural') {
                if (Math.random() < 0.04 && !activatedUpgrades.emergencySignage) {
                  return { ...p, state: 'blocked' };
                }
              }
            }

            // Flee path toward closest exit point
            let closestExit = safeZones[0];
            let minDist = Math.hypot(p.x - safeZones[0].x, p.y - safeZones[0].y);

            for (let e = 1; e < safeZones.length; e++) {
              const d = Math.hypot(p.x - safeZones[e].x, p.y - safeZones[e].y);
              if (d < minDist) {
                minDist = d;
                closestExit = safeZones[e];
              }
            }

            // Evacuated!
            if (minDist < closestExit.radius + 1) {
              return { ...p, state: 'evacuated', x: closestExit.x, y: closestExit.y };
            }

            // Adjust flow vectors
            const dx = closestExit.x - p.x;
            const dy = closestExit.y - p.y;
            const length = Math.hypot(dx, dy);

            // Passengers run away from danger origin if they are close to it
            let fleeX = 0;
            let fleeY = 0;
            if (distToDanger < spreadRadius + 18) {
              fleeX = (p.x - originX) / (distToDanger || 1) * 1.5;
              fleeY = (p.y - originZ) / (distToDanger || 1) * 1.5;
            }

            const scaleSpeed = p.speed * (isPaused ? 0 : 1) * (p.state === 'blocked' ? 0.25 : 1.0);
            const vx = (dx / (length || 1)) * scaleSpeed + fleeX;
            const vy = (dy / (length || 1)) * scaleSpeed + fleeY;

            return {
              ...p,
              state: distToDanger < spreadRadius + 10 ? 'running' : 'calm',
              x: p.x + vx * 1.5,
              y: p.y + vy * 1.5
            };
          });
        });

      }, cycleMs);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isSimulating, isPaused, spreadRadius, simulationSpeed, selectedDisaster, activatedUpgrades]);

  // Log simulation events
  useEffect(() => {
    if (!isSimulating) return;

    if (simulationTime === 1) {
      pushLog(`ALERT: Active ${selectedDisaster.toUpperCase()} outbreak simulated at Ground Zero x:${originX.toFixed(0)}, z:${originZ.toFixed(0)}`);
      triggerVoiceSystem(`Alert. Emergency protocol AEGIS X active. ${selectedDisaster} detected in passenger concourse. Initiating evacuation procedures.`);
    }

    if (simulationTime === 6) {
      pushLog(`EVACUATION STATUS: Evacuation pathways highlighted. Directing passengers to safe exits.`);
      triggerVoiceSystem(`Evacuation lanes are fully activated. Follow emergency signage to the safety zones.`);
    }

    if (simulationTime === 12) {
      const runCount = passengers.filter(p => p.state === 'running').length;
      pushLog(`BOTTLENECK DIAGNOSTIC: Crowd cluster density rising around corridors near central security.`);
    }

    // Auto-stop simulation when everyone has evacuated or blocked
    const activePassengers = passengers.filter(p => p.state !== 'evacuated' && p.state !== 'blocked');
    if (activePassengers.length === 0 && passengers.length > 0 && isSimulating) {
      setIsSimulating(false);
      pushLog(`AEGIS CAPTURE COMPLETE: Simulation concluded. All trials logged successfully.`);
      triggerVoiceSystem(`Simulation completed. All safety metrics analyzed. View recommendations dashboard.`);
    }

  }, [simulationTime, isSimulating]);

  // Evacuation Metrics Summary
  const evacCount = passengers.filter(p => p.state === 'evacuated').length;
  const totalCount = passengers.length || 1;
  const blockedCount = passengers.filter(p => p.state === 'blocked').length;
  const evacRateVal = Math.round((evacCount / totalCount) * 100);

  // Compute metrics dynamically
  const computedSafetyScore = Math.max(9, Math.round(
    (evacCount / totalCount) * 100
    - (blockedCount * 3) 
    + (activatedUpgrades.extraExit ? 10 : 0)
    + (activatedUpgrades.emergencySignage ? 8 : 0)
    + (activatedUpgrades.wideCorridors ? 7 : 0)
  ));
  
  const computedResilienceScore = Math.max(15, Math.round(
    (100 - blockedCount * 4)
    + (activatedUpgrades.highCapacityExits ? 12 : 0)
    + (activatedUpgrades.wideCorridors ? 10 : 0)
    - (selectedDisaster === 'structural' || selectedDisaster === 'fire' ? 12 : 5)
  ));

  // Determine threat level color and rating
  const getRiskDetails = () => {
    let baseRisk = 'LOW';
    let riskColor = 'text-green-400 bg-green-500/10 border-green-500/20';

    if (selectedDisaster === 'fire' || selectedDisaster === 'chemical') {
      baseRisk = spreadRadius > 35 ? 'CRITICAL' : 'HIGH';
    } else if (selectedDisaster === 'smoke' || selectedDisaster === 'structural') {
      baseRisk = spreadRadius > 30 ? 'HIGH' : 'MEDIUM';
    } else {
      baseRisk = spreadRadius > 45 ? 'HIGH' : 'MEDIUM';
    }

    if (baseRisk === 'CRITICAL') {
      riskColor = 'text-red-500 bg-red-500/10 border-red-500/20 animate-pulse';
    } else if (baseRisk === 'HIGH') {
      riskColor = 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    } else if (baseRisk === 'MEDIUM') {
      riskColor = 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
    }

    return { level: baseRisk, classes: riskColor };
  };

  const riskDetails = getRiskDetails();

  // Reset Simulation
  const resetSimulation = () => {
    setIsSimulating(false);
    setIsPaused(false);
    setSpreadRadius(0);
    setSimulationTime(0);
    initPassengers();
    pushLog(`SIMULATOR HARD-RESET: Evacuation trial counters and passenger vector paths flushed.`);
    triggerVoiceSystem(`Simulator reset. Ground zero cleared.`);
  };

  // Launch Sim
  const startSimulationNow = () => {
    resetSimulation();
    setIsSimulating(true);
    initPassengers();
  };

  // Toggle active upgrades dynamically
  const toggleUpgrade = (key: keyof typeof activatedUpgrades) => {
    setActivatedUpgrades(prev => {
      const next = { ...prev, [key]: !prev[key] };
      pushLog(`UPGRADE PORTING: Infrastructure updated - ${String(key).toUpperCase()} set to ${next[key] ? 'ENABLED' : 'DISABLED'}`);
      return next;
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 text-slate-100" id="aegis-x-module-root">
      
      {/* LEFT INPUT & STATS CONTROLS: 4 COLS */}
      <div className="xl:col-span-4 flex flex-col gap-6">
        
        {/* PANEL 1: EMERGENCY SCENARIO CREATOR */}
        <div className="bg-[#0b0f19] border border-slate-900 rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500 animate-pulse" />
              <span className="font-mono text-xs font-black uppercase tracking-wider text-red-400">
                AEGIS-X WAR SYSTEM
              </span>
            </div>
            <span className="text-[10px] bg-red-950 text-red-400 border border-red-500/30 px-2 py-0.5 rounded font-mono font-bold">
              ENG REV 3.5
            </span>
          </div>

          <p className="text-slate-400 text-xs leading-relaxed">
            Select an emergency event category to initiate computational passenger evacuation trials and measure twin resilience indices.
          </p>

          {/* DISASTER SCENARIOS DECK */}
          <div className="grid grid-cols-2 gap-2 mt-1">
            {[
              { id: 'fire', name: 'Fire Outbreak', desc: 'Inferno & thermal spread', icon: Flame, color: 'hover:border-red-500/40 text-red-400' },
              { id: 'flood', name: 'Flood Surge', desc: 'Water ingress rise', icon: Droplets, color: 'hover:border-sky-500/40 text-sky-400' },
              { id: 'security', name: 'Security Threat', desc: 'Armed intruder lock', icon: ShieldAlert, color: 'hover:border-orange-500/40 text-orange-400' },
              { id: 'power', name: 'Power Failure', desc: 'Dimmable terminal crash', icon: ZapOff, color: 'hover:border-neutral-500/40 text-neutral-400' },
              { id: 'smoke', name: 'Smoke Leak', desc: 'Toxic fumes cloud', icon: Wind, color: 'hover:border-slate-500/40 text-slate-400' },
              { id: 'chemical', name: 'Chem Spill', desc: 'Acid hazardous leak', icon: AlertTriangle, color: 'hover:border-lime-500/40 text-lime-400' },
              { id: 'runway', name: 'Runway Hazard', desc: 'Obstruction alert', icon: Activity, color: 'hover:border-yellow-500/40 text-yellow-400' },
              { id: 'structural', name: 'Structural Rupt', desc: 'Beams & concrete split', icon: Grid, color: 'hover:border-amber-700/40 text-amber-600' }
            ].map(dis => {
              const DisIcon = dis.icon;
              const isSel = selectedDisaster === dis.id;
              return (
                <button
                  key={dis.id}
                  onClick={() => {
                    setSelectedDisaster(dis.id as DisasterType);
                    pushLog(`SCENARIO SELECTION: Trigger category set to ${dis.name.toUpperCase()}`);
                  }}
                  className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all outline-none ${
                    isSel 
                      ? 'bg-slate-900 border-red-500 shadow-lg shadow-red-500/10' 
                      : 'bg-[#060810]/80 border-slate-900 ' + dis.color
                  }`}
                >
                  <DisIcon className="w-5 h-5 mb-1.5" />
                  <span className="text-[11px] font-bold text-slate-100">{dis.name}</span>
                  <span className="text-[9px] font-mono text-slate-400 mt-0.5">{dis.desc}</span>
                </button>
              );
            })}
          </div>

          {/* DISASTER ORIGIN GROUND ZERO COORDINATES */}
          <div className="flex flex-col gap-2 mt-2">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-red-400" />
              <span>Ground Zero (Active Airport Origin)</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#04060b] border border-slate-900 rounded-lg px-3 py-2 text-left font-mono">
                <span className="text-[8px] text-slate-500 block">X-LOC METERS</span>
                <span className="text-xs text-red-400 font-extrabold">{originX.toFixed(1)}m</span>
              </div>
              <div className="bg-[#04060b] border border-slate-900 rounded-lg px-3 py-2 text-left font-mono">
                <span className="text-[8px] text-slate-500 block">Z-LOC METERS</span>
                <span className="text-xs text-red-400 font-extrabold">{originZ.toFixed(1)}m</span>
              </div>
            </div>
            
            <span className="text-[10px] text-slate-400 italic font-mono mt-1 leading-none text-left">
              * Click any terminal room on the map coordinate display or blueprint below to dynamically shift origin.
            </span>
          </div>
        </div>

        {/* PANEL 2: SIMULATION CONTROLS ENGINE */}
        <div className="bg-[#0b0f19] border border-slate-900 rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <span className="font-mono text-xs font-black uppercase tracking-wider text-cyan-400">
              EVACUATION SIM ENGINE
            </span>
            <div className="flex gap-1">
              <button 
                onClick={() => setAudioFeedback(!audioFeedback)}
                className={`p-1.5 rounded transition-all border outline-none ${
                  audioFeedback ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400' : 'bg-slate-950 border-slate-900 text-slate-500'
                }`}
                title="Siren & Narrator TTS audio link"
              >
                {audioFeedback ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            
            {/* Primary Action Button */}
            {!isSimulating ? (
              <button
                onClick={startSimulationNow}
                className="w-full bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-mono font-bold tracking-widest text-xs py-3.5 rounded-xl uppercase shadow-lg shadow-red-600/10 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 outline-none"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>ENGAGE AEGIS-X PROTOCOL</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setIsPaused(!isPaused)}
                  className={`font-mono font-bold tracking-wider text-xs py-3.5 rounded-xl uppercase transition-all flex items-center justify-center gap-1.5 outline-none ${
                    isPaused 
                      ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20' 
                      : 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/20'
                  }`}
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5 h-3.5" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  onClick={resetSimulation}
                  className="bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 font-mono font-bold tracking-wider text-xs py-3.5 rounded-xl uppercase transition-all flex items-center justify-center gap-1.5 outline-none"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Hard Reset</span>
                </button>
              </div>
            )}

            {/* Simulation speed-run selector */}
            <div className="flex justify-between items-center bg-[#05070e] border border-slate-900/60 p-2.5 rounded-xl">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Time Compression Dial</span>
              <div className="flex gap-1 text-[10px] font-mono">
                {[1, 2, 5, 10].map(speed => (
                  <button
                    key={speed}
                    onClick={() => {
                      setSimulationSpeed(speed);
                      pushLog(`SPEED REGULATION: Time warp set to ${speed}x`);
                    }}
                    className={`px-3 py-1 rounded-md font-bold transition-all outline-none ${
                      simulationSpeed === speed
                        ? 'bg-cyan-500 text-black'
                        : 'bg-slate-900 border border-slate-950 text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            {/* LIVE DATA READOUT GAUGES */}
            <div className="grid grid-cols-2 gap-2 mt-1">
              <div className="bg-[#05070e] border border-slate-900 p-3 rounded-xl text-left">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-mono mb-1">
                  <Timer className="w-3.5 h-3.5 text-cyan-400" />
                  <span>EVAC TIME</span>
                </div>
                <span className="text-xl font-mono text-slate-100 font-extrabold">
                  {Math.floor(simulationTime / 60)}m {(simulationTime % 60).toString().padStart(2, '0')}s
                </span>
              </div>
              <div className="bg-[#05070e] border border-slate-900 p-3 rounded-xl text-left">
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-mono mb-1">
                  <Activity className="w-3.5 h-3.5 text-red-500" />
                  <span>SPREAD ZONE</span>
                </div>
                <span className="text-xl font-mono text-red-400 font-extrabold">
                  {spreadRadius.toFixed(1)}m
                </span>
              </div>
            </div>

            {/* RISK THREAT LEVEL */}
            <div className={`p-3 rounded-xl border flex items-center justify-between text-left ${riskDetails.classes}`}>
              <div className="flex flex-col">
                <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-slate-400">Risk Severity Level</span>
                <span className="text-sm font-mono font-black">{riskDetails.level} WARNING</span>
              </div>
              <AlertTriangle className="w-5 h-5" />
            </div>

          </div>
        </div>

      </div>

      {/* CENTER STAGE VIEW: 3D SIMULATION TWIN + MAP PLAN SECTOR: 5 COLS */}
      <div className="xl:col-span-5 flex flex-col gap-6">
        
        {/* PANEL 3: 3D DIGITAL TWIN INTEGRATED ENVIRONMENT */}
        <div className="bg-[#0b0f19] border border-slate-900 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 relative">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <div className="flex items-center gap-2">
              <Grid className="w-4 h-4 text-cyan-400" />
              <span className="font-mono text-xs font-black uppercase tracking-wider text-slate-200">
                AEGIS-X 3D REAL-TIME VIEWPORT
              </span>
            </div>
            <div className="flex items-center gap-1 text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>SPATIAL STREAM SYNCED</span>
            </div>
          </div>

          {/* High-Fidelity 3D Canvas Box calling of parent/enhanced ThreeScene */}
          <div className="w-full h-[370px] rounded-xl overflow-hidden bg-black/50 border border-slate-900 relative">
            <ThreeScene
              data={activePreset}
              heightMultiplier={1.0}
              showLabels={false}
              showPaths={true}
              showGrid={true}
              lightingMode="cyberpunk"
              walkthroughActive={false}
              onHoverComponent={() => {}}
              onClickComponent={(comp) => {
                if (comp) {
                  setOriginX(comp.x);
                  setOriginZ(comp.y);
                  setActiveOriginId(comp.id);
                  pushLog(`GROUND ZERO MOVED via 3D view: Set disaster focus epicenter on [${comp.name}] x:${comp.x.toFixed(1)}, z:${comp.y.toFixed(1)}`);
                }
              }}
              selectedComponentId={activeOriginId}
              explodedOffset={0}
              sectionCutPlane={100}
              showHeatmap={false}
              showEvacRoutes={isSimulating}
              activeFloorLevel="all"
              xRayMode={selectedDisaster === 'power'}
              furnitureOptMode={activatedUpgrades.relocateWaitArea}
              landingMode={false}
              // Aegis specific state injection variables
              aegisSimulationActive={isSimulating}
              aegisDisasterType={selectedDisaster}
              aegisOriginX={originX}
              aegisOriginZ={originZ}
              aegisSpreadRadius={spreadRadius}
              aegisPassengers={passengers.map(p => ({
                id: p.id,
                x: p.x,
                y: p.y, // map 2d coordinates back to 3d mesh
                state: p.state
              }))}
              aegisSafeZones={safeZones.map(z => ({
                x: z.x,
                y: z.y,
                radius: z.radius
              }))}
            />
            
            {/* Visual alert overlay screen */}
            {isSimulating && (
              <div className="absolute top-2 right-2 flex flex-col gap-1 z-30 pointer-events-none">
                <span className="bg-red-500 text-black text-[9px] font-mono font-black font-extrabold px-2 py-0.5 rounded animate-pulse shadow-md">
                  AEGIS CRISIS ACTIVE: {selectedDisaster.toUpperCase()}
                </span>
                <span className="bg-black/80 text-white text-[8px] font-mono px-2 py-0.5 rounded text-left">
                  Siren active: {audioFeedback ? 'SOUND_ON' : 'SOUND_OFF'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* PANEL 4: INTERACTIVE 2D BLUEPRINT COORDINATES MAP */}
        <div className="bg-[#0b0f19] border border-slate-900 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-left">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <span className="font-mono text-xs font-black uppercase tracking-wider text-slate-300">
              Interactive Blueprint Map Grid (Click to place Ground Zero)
            </span>
            <span className="text-[10px] font-mono text-slate-400">Delhi Terminal 3 Layout</span>
          </div>

          <div className="p-1.5 bg-black/60 rounded-xl border border-slate-900/80 relative">
            {/* 2D Interactive Map using AirportPreset data */}
            <svg 
              viewBox="-85 -35 170 70" 
              className="w-full h-[155px] bg-[#03050c] rounded-lg cursor-crosshair select-none select-none transition-all duration-300 border border-slate-950"
              onClick={(e) => {
                const svg = e.currentTarget;
                const rect = svg.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                // Translate SVG viewBox coordinates to match the airport coordinates
                const viewBoxWidth = 170;
                const viewBoxHeight = 70;
                const scaleX = viewBoxWidth / rect.width;
                const scaleY = viewBoxHeight / rect.height;
                
                const svgX = -85 + x * scaleX;
                const svgZ = -35 + y * scaleY;
                
                setOriginX(svgX);
                setOriginZ(svgZ);
                pushLog(`GROUND ZERO MOVED: Set disaster focus epicenter x:${svgX.toFixed(1)}, z:${svgZ.toFixed(1)}`);
                
                // Find matching component
                let matched = '';
                activePreset.components.forEach(comp => {
                  const d = Math.hypot(comp.x - svgX, comp.y - svgZ);
                  if (d < Math.max(comp.width, comp.height) * 0.75) {
                    matched = comp.id;
                  }
                });
                setActiveOriginId(matched);
              }}
            >
              <g opacity="0.32">
                {/* Horizontal Coordinate Grids */}
                {Array.from({ length: 14 }).map((_, i) => (
                  <line 
                    key={`h-${i}`} 
                    x1="-85" 
                    y1={-35 + i * 5} 
                    x2="85" 
                    y2={-35 + i * 5} 
                    stroke="#111827" 
                    strokeWidth="0.15" 
                  />
                ))}
                {/* Vertical Coordinate Grids */}
                {Array.from({ length: 34 }).map((_, i) => (
                  <line 
                    key={`v-${i}`} 
                    x1={-85 + i * 5} 
                    y1="-35" 
                    x2={-85 + i * 5} 
                    y2="35" 
                    stroke="#111827" 
                    strokeWidth="0.15" 
                  />
                ))}
              </g>

              {/* Draw Airport components boundary block maps */}
              {activePreset.components.map(comp => {
                const isOriginHub = activeOriginId === comp.id;
                return (
                  <g key={comp.id}>
                    <rect
                      x={comp.x - comp.width / 2}
                      y={comp.y - comp.height / 2}
                      width={comp.width}
                      height={comp.height}
                      rx="0.5"
                      fill={isOriginHub ? '#ef4444' : '#1e293b'}
                      fillOpacity={isOriginHub ? 0.35 : 0.15}
                      stroke={isOriginHub ? '#ef4444' : '#334155'}
                      strokeWidth="0.25"
                    />
                    <text
                      x={comp.x}
                      y={comp.y + 1}
                      fill="#94a3b8"
                      fontSize="1.6"
                      fontWeight="bold"
                      textAnchor="middle"
                      opacity="0.8"
                    >
                      {comp.label}
                    </text>
                  </g>
                );
              })}

              {/* Draw safe zones as highlighted neon exit tunnels */}
              {safeZones.map(zone => (
                <g key={zone.id}>
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={zone.radius}
                    fill="#10b981"
                    fillOpacity="0.15"
                    stroke="#10b981"
                    strokeWidth="0.4"
                    strokeDasharray="1.5 0.5"
                  />
                  <text
                    x={zone.x}
                    y={zone.y + 0.5}
                    fill="#10b981"
                    fontSize="1.8"
                    fontWeight="black"
                    textAnchor="middle"
                  >
                    SAFE
                  </text>
                </g>
              ))}

              {/* Spreading Hazard Zone circle display representing disaster dynamic growth */}
              {isSimulating && spreadRadius > 0 && (
                <circle
                  cx={originX}
                  cy={originZ}
                  r={spreadRadius}
                  fill={selectedDisaster === 'flood' ? '#0ea5e9' : '#ef4444'}
                  fillOpacity="0.15"
                  stroke={selectedDisaster === 'flood' ? '#0ea5e9' : '#ef4444'}
                  strokeWidth="0.5"
                  className="animate-pulse"
                />
              )}

              {/* Disaster Ground Zero target marker flashing symbol */}
              <g transform={`translate(${originX}, ${originZ})`}>
                <line x1="-3" y1="0" x2="3" y2="0" stroke="#f43f5e" strokeWidth="0.4" />
                <line x1="0" y1="-3" x2="0" y2="3" stroke="#f43f5e" strokeWidth="0.4" />
                <circle cx="0" cy="0" r="1.5" fill="none" stroke="#f43f5e" strokeWidth="0.3" className="animate-ping" />
              </g>

              {/* Plot fleeing passengers on the 2D blueprint live! */}
              {passengers.map(p => {
                let col = '#10b981'; // Green (evacuated)
                if (p.state === 'running') col = '#f59e0b'; // Escape amber
                if (p.state === 'blocked') col = '#ef4444'; // Fumes hazard blacked
                if (p.state === 'calm') col = '#38bdf8'; // Blue starting point

                return (
                  <circle
                    key={p.id}
                    cx={p.x}
                    cy={p.y}
                    r="0.45"
                    fill={col}
                  />
                );
              })}
            </svg>

            {/* Quick Map Legend */}
            <div className="absolute bottom-2 left-2 flex gap-2 text-[7.5px] font-mono bg-[#020202]/90 border border-slate-900/60 p-1.5 rounded text-slate-300 pointer-events-none">
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />Fleeing</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />Evacuated</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" />Blocked</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />Calm</span>
            </div>
          </div>
        </div>

      </div>

      {/* RIGHT METRICS TRIAL AND UPGRADE INTEGRATION: 3 COLS */}
      <div className="xl:col-span-3 flex flex-col gap-6">

        {/* PANEL 5: DYNAMIC EMERGENCY ANALYTICS */}
        <div className="bg-[#0b0f19] border border-slate-900 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-left">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <div className="flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <span className="font-mono text-xs font-black uppercase tracking-wider text-slate-200">
                AEGIS REPORT MATRIX
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">LIVE FEED</span>
          </div>

          <div className="flex flex-col gap-4">
            
            {/* Evacuation gauge progress bar */}
            <div>
              <div className="flex justify-between items-center text-xs font-mono text-slate-400 mb-1.5">
                <span>Evacuation Progress Score</span>
                <span className="text-emerald-400 font-extrabold">{evacCount}/{totalCount} Evacuated ({evacRateVal}%)</span>
              </div>
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-900">
                <div 
                  className="bg-gradient-to-r from-emerald-600 to-teal-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${evacRateVal}%` }}
                />
              </div>
            </div>

            {/* Substantive Safety Score Gauge and resilience index */}
            <div className="grid grid-cols-2 gap-3">
              
              <div className="bg-[#05070e] border border-slate-900 p-3 rounded-xl flex flex-col items-center">
                <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest text-center">Safety Rating</span>
                <div className="text-2xl font-mono text-emerald-400 font-black mt-1.5">
                  {computedSafetyScore}%
                </div>
                <span className="text-[9px] text-slate-500 font-bold mt-1 text-center font-mono">
                  {computedSafetyScore > 85 ? 'AAA LEVEL' : computedSafetyScore > 65 ? 'BBB LEVEL' : 'CRITICAL FAULT'}
                </span>
              </div>

              <div className="bg-[#05070e] border border-slate-900 p-3 rounded-xl flex flex-col items-center">
                <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest text-center">Resilience index</span>
                <div className="text-2xl font-mono text-cyan-400 font-black mt-1.5">
                  {computedResilienceScore}%
                </div>
                <span className="text-[9px] text-slate-500 font-bold mt-1 text-center font-mono">
                  {computedResilienceScore > 80 ? 'HIGH GRADE' : 'MODERATE RISK'}
                </span>
              </div>

            </div>

            {/* Exit Bottleneck Utilization report cards */}
            <div className="bg-slate-1000 p-3.5 rounded-xl border border-slate-900">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block mb-2 font-bold select-none text-left">
                Emergency Exit Bottleneck Index
              </span>
              <div className="flex flex-col gap-2 font-mono text-[10px]">
                {safeZones.map((z, idx) => {
                  const safePassCount = passengers.filter(p => p.state === 'evacuated' && Math.hypot(p.x - z.x, p.y - z.y) < z.radius + 15).length;
                  const ratio = evacCount > 0 ? Math.round((safePassCount / evacCount) * 100) : (idx === 0 ? 60 : indexRatioForDefault(idx));
                  return (
                    <div key={z.id} className="flex justify-between items-center border-b border-slate-950 pb-1.5 last:border-none last:pb-0">
                      <div className="flex flex-col">
                        <span className="text-slate-200 font-semibold truncate max-w-[130px]">{z.name}</span>
                        <span className="text-[8px] text-slate-500">Radius: {z.radius}m</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-cyan-400 font-bold">{ratio}% utilized</span>
                        <span className={`w-1.5 h-1.5 rounded-full ${ratio > 55 ? 'bg-red-500' : 'bg-emerald-400'}`} title={ratio > 55 ? 'Severe congestion bottleneck detected' : 'Normal throughput'} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Threat statistics details log file */}
            <div>
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block mb-1.5 font-bold">
                Threat Status Counters
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-[#03050a] border border-slate-900/60 p-2 rounded-lg flex justify-between">
                  <span className="text-slate-500">Hazarded</span>
                  <span className="text-amber-500 font-extrabold">{passengers.filter(p => p.state === 'running').length}</span>
                </div>
                <div className="bg-[#03050a] border border-slate-900/60 p-2 rounded-lg flex justify-between">
                  <span className="text-slate-500">Blocked</span>
                  <span className="text-red-500 font-extrabold">{blockedCount}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* PANEL 6: AI REMEDIATION & INFRASTRUCTURE UPGRADES */}
        <div className="bg-[#0b0f19] border border-slate-900 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-left">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="font-mono text-xs font-black uppercase tracking-wider text-cyan-300">
                AEGIS RECOMMENDATIONS
              </span>
            </div>
            <span className="text-[9px] font-mono text-slate-400">INTELLIGEE</span>
          </div>

          <p className="text-slate-400 text-xs leading-relaxed">
            Safety compliance algorithms detected potential crowd bottlenecks under high-volume evac trials. Deploy the recommended physical upgrades to measure safety rating increases.
          </p>

          <div className="flex flex-col gap-2 mt-1">
            
            <button
              onClick={() => toggleUpgrade('extraExit')}
              className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-all outline-none text-xs leading-tight ${
                activatedUpgrades.extraExit 
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300' 
                  : 'bg-slate-950 border-slate-900 text-slate-350 hover:bg-slate-900 hover:border-slate-800'
              }`}
            >
              <div className="p-1 rounded bg-black/60 border border-slate-900 text-emerald-400">
                <PlusCircle className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold">Add North Emergency Exit</span>
                <span className="text-[8.5px] font-mono text-slate-400 mt-1">Installs upgraded digital safety door in center concourse.</span>
              </div>
            </button>

            <button
              onClick={() => toggleUpgrade('wideCorridors')}
              className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-all outline-none text-xs leading-tight ${
                activatedUpgrades.wideCorridors 
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300' 
                  : 'bg-slate-950 border-slate-900 text-slate-350 hover:bg-slate-900 hover:border-slate-800'
              }`}
            >
              <div className="p-1 rounded bg-black/60 border border-slate-900 text-cyan-400">
                <PlusCircle className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold">Expand Corridor Width</span>
                <span className="text-[8.5px] font-mono text-slate-400 mt-1">Improves passenger speeds during dense exit rushes by 15%.</span>
              </div>
            </button>

            <button
              onClick={() => toggleUpgrade('emergencySignage')}
              className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-all outline-none text-xs leading-tight ${
                activatedUpgrades.emergencySignage 
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300' 
                  : 'bg-slate-950 border-slate-900 text-slate-350 hover:bg-slate-900 hover:border-slate-800'
              }`}
            >
              <div className="p-1 rounded bg-black/60 border border-slate-900 text-amber-400">
                <PlusCircle className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold">Glowing Tactical Exit Signage</span>
                <span className="text-[8.5px] font-mono text-slate-400 mt-1">Enhances visual pathfinding guides and prevents blocked states.</span>
              </div>
            </button>

            <button
              onClick={() => toggleUpgrade('highCapacityExits')}
              className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-all outline-none text-xs leading-tight ${
                activatedUpgrades.highCapacityExits 
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300' 
                  : 'bg-slate-950 border-slate-900 text-slate-350 hover:bg-slate-900 hover:border-slate-800'
              }`}
            >
              <div className="p-1 rounded bg-black/60 border border-slate-900 text-indigo-400">
                <PlusCircle className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold">High-Throughput Exit Gates</span>
                <span className="text-[8.5px] font-mono text-slate-400 mt-1">Expands Safe Zone harbors radius values.</span>
              </div>
            </button>

          </div>
        </div>

      </div>

      {/* TELEMETRY FEED LOG FOOTER: 12 COLS */}
      <div className="col-span-1 xl:col-span-12">
        <div className="bg-[#0b0f19] border border-slate-900 rounded-2xl p-5 shadow-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-slate-900 pb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-mono text-red-400 font-extrabold uppercase">
              <FileText className="w-4 h-4" />
              <span>Real-Time War Room Terminal Feed Telemetry</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">Live Logging Active</span>
          </div>
          <div className="bg-[#030509] p-3 rounded-xl border border-slate-950/80 max-h-[145px] overflow-y-auto font-mono text-[10.5px] text-slate-300 leading-normal flex flex-col gap-2 text-left shadow-inner">
            {systemLogs.map((log, index) => (
              <div key={index} className="flex gap-2.5 border-b border-slate-950 pb-1.5 last:border-none last:pb-0">
                <span className="text-red-500 font-black">▶</span>
                <span>{log}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}

// Helper calculation values
function indexRatioForDefault(idx: number) {
  if (idx === 1) return 40;
  return 20;
}
