import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Volume2, VolumeX, Bot, Sparkles, Terminal, Compass, 
  HelpCircle, AlertCircle, Info, Send, CornerDownLeft, Maximize2, Minimize2, Check, Play, Square, RefreshCcw
} from 'lucide-react';
import { AirportPreset, AirportComponent } from '../presets.ts';
import { safeApiFetch } from '../utils/apiClient.ts';

interface AiCopilotProps {
  activeDataset: AirportPreset;
  setActiveDataset: (p: AirportPreset) => void;
  selectedPresetId: string;
  setSelectedPresetId: (id: string) => void;
  heightMultiplier: number;
  setHeightMultiplier: (h: number) => void;
  showLabels: boolean;
  setShowLabels: (b: boolean) => void;
  showPaths: boolean;
  setShowPaths: (b: boolean) => void;
  showGrid: boolean;
  setShowGrid: (b: boolean) => void;
  lightingMode: 'morning' | 'sunset' | 'cyberpunk';
  setLightingMode: (m: 'morning' | 'sunset' | 'cyberpunk') => void;
  walkthroughActive: boolean;
  setWalkthroughActive: (b: boolean) => void;
  explodedOffset: number;
  setExplodedOffset: (n: number) => void;
  sectionCutPlane: number;
  setSectionCutPlane: (n: number) => void;
  showHeatmap: boolean;
  setShowHeatmap: (b: boolean) => void;
  showEvacRoutes: boolean;
  setShowEvacRoutes: (b: boolean) => void;
  activeFloorLevel: 'all' | 'ground' | 'upper';
  setActiveFloorLevel: (f: 'all' | 'ground' | 'upper') => void;
  xRayMode: boolean;
  setXRayMode: (b: boolean) => void;
  furnitureOptMode: boolean;
  setFurnitureOptMode: (b: boolean) => void;
  landingMode: boolean;
  setLandingMode: (b: boolean) => void;
  selectedComponentId: string | null;
  setSelectedComponentId: (id: string | null) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'systemName';
  text: string;
  timestamp: string;
  commandExecuted?: string;
  analysisComplete?: boolean;
  statusText?: string;
  primaryLocation?: string;
  copOccupancy?: number;
  predictedRisk?: string;
  efficiencyScoreDelta?: number;
  detailedmarkdown?: string;
  recommendation?: string;
  safetyAlerts?: string[];
  suggestedAction?: string;
}

export default function AiCopilot({
  activeDataset,
  setActiveDataset,
  selectedPresetId,
  setSelectedPresetId,
  heightMultiplier,
  setHeightMultiplier,
  showLabels,
  setShowLabels,
  showPaths,
  setShowPaths,
  showGrid,
  setShowGrid,
  lightingMode,
  setLightingMode,
  walkthroughActive,
  setWalkthroughActive,
  explodedOffset,
  setExplodedOffset,
  sectionCutPlane,
  setSectionCutPlane,
  showHeatmap,
  setShowHeatmap,
  showEvacRoutes,
  setShowEvacRoutes,
  activeFloorLevel,
  setActiveFloorLevel,
  xRayMode,
  setXRayMode,
  furnitureOptMode,
  setFurnitureOptMode,
  landingMode,
  setLandingMode,
  selectedComponentId,
  setSelectedComponentId
}: AiCopilotProps) {
  // Speech & Voice State
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechEnabled, setSpeechEnabled] = useState<boolean>(true);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);
  
  // Chat history & user manual prompt
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Archiverse AI Copilot Online. Standing by as your spatial digital twin assistant. Voice protocols active. You can speak commands, use manual control inputs, or query security and evacuation layouts.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }
  ]);
  
  // UI Display Toggles
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [activeCopilotTab, setActiveCopilotTab] = useState<'console' | 'commands'>('console');
  
  // Web Speech recognition & synthesis instances
  const recognitionRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Smart Auto-scroll logic: only scroll if user is near bottom or if they just sent a message
  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    
    // Check if scroll is near bottom (within 160px)
    const isAtBottom = (container.scrollHeight - container.scrollTop - container.clientHeight) < 160;
    const lastMsg = messages[messages.length - 1];
    const isUserMsg = lastMsg?.role === 'user';
    
    if (isAtBottom || isUserMsg) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Tech beep sound generator using Web Audio API to match the digital twin aesthetic
  const playSleekSound = (type: 'boot' | 'beep' | 'success' | 'alert') => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (type === 'boot') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1320, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } else if (type === 'beep') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(650, ctx.currentTime);
        gain.gain.setValueAtTime(0.03, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } else if (type === 'alert') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(180, ctx.currentTime + 0.25);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.26);
        osc.start();
        osc.stop(ctx.currentTime + 0.26);
      }
    } catch (e) {
      // AudioContext blocks gracefully if user gesture isn't yet captured
    }
  };

  // Initialize Speech Recognition once
  useEffect(() => {
    // Check compatibility
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        setRecognitionError(null);
        playSleekSound('beep');
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          handleIncomingText(transcript);
        }
      };

      rec.onerror = (event: any) => {
        console.error("Speech Recognition Error", event.error);
        if (event.error === 'not-allowed') {
          setRecognitionError("Microphone access denied by browser permissions.");
        } else if (event.error === 'no-speech') {
          // just ignore quiet sessions
        } else {
          setRecognitionError(`Recognition failed: ${event.error}`);
        }
        setIsListening(false);
      };

      rec.ononend = () => {
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    } else {
      setRecognitionError("Web Speech API recognition is not supported in this browser version. Terminal fallback enabled.");
    }

    playSleekSound('boot');

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Waveform rendering loop for the holographic visualizer orb
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localAngle = 0;
    const render = () => {
      localAngle += 0.08;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      // Draw audio spectrum lines
      const segmentsCount = 28;
      const segmentWidth = width / segmentsCount;

      ctx.save();
      for (let i = 0; i < segmentsCount; i++) {
        // Compute procedural frequency bars
        let waveHeight = 0;
        if (isSpeaking) {
          // Intense active speech frequency waves
          waveHeight = Math.sin(localAngle + (i * 0.45)) * 18 + Math.cos(localAngle * 1.5 + i) * 10;
          waveHeight = Math.abs(waveHeight) + 4;
        } else if (isListening) {
          // Ambient quiet listening waves
          waveHeight = Math.sin(localAngle + (i * 0.15)) * 6;
          waveHeight = Math.abs(waveHeight) + 1.5;
        } else {
          // Minimal resting pulse
          waveHeight = Math.sin(localAngle * 0.4 + (i * 0.1)) * 2.5 + 1.0;
        }

        const opacity = 0.2 + (waveHeight / 28) * 0.8;
        const color = isListening 
          ? `rgba(34, 211, 238, ${Math.min(1, opacity)})` // cyan
          : isSpeaking 
            ? `rgba(245, 158, 11, ${Math.min(1, opacity)})` // orange
            : `rgba(168, 85, 247, ${Math.min(1, opacity * 0.6)})`; // purple

        ctx.fillStyle = color;
        // Mirror-centered bars
        ctx.fillRect(i * segmentWidth, centerY - waveHeight, segmentWidth - 3, waveHeight * 2);

        // Render subtle bottom tech dots
        if (i % 4 === 0) {
          ctx.fillStyle = `rgba(148, 163, 184, 0.25)`;
          ctx.beginPath();
          ctx.arc(i * segmentWidth + 2, height - 3, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isSpeaking, isListening]);

  // Turn voice output ON or OFF
  const startSpeechSynthesis = (text: string) => {
    if (!speechEnabled) return;
    try {
      window.speechSynthesis.cancel(); // Stop current speech
      const cleanText = text.replace(/[*#`_\-\[\]]/g, ''); // strip markdown
      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      utterance.onstart = () => {
        setIsSpeaking(true);
      };
      
      utterance.onend = () => {
        setIsSpeaking(false);
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      // Set sleek sci-fi pace if supported
      utterance.rate = 1.05; // slightly faster, crisp voice
      utterance.pitch = 0.95; // slightly lower masculine/sleek holographic tone
      
      // Select best local high-fidelity english voice if present
      const voices = window.speechSynthesis.getVoices();
      const idealVoice = voices.find(v => 
        v.name.includes("Google US English") || 
        v.name.includes("Natural") || 
        v.name.includes("Daniel") || 
        v.name.includes("Samantha")
      );
      if (idealVoice) {
        utterance.voice = idealVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech Synthesis failed to trigger:", e);
      setIsSpeaking(false);
    }
  };

  // Toggle voice capture listener
  const toggleListening = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
    } else {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.warn("Could not start speech engine, calling fallback abort: ", e);
          recognitionRef.current.abort();
          setTimeout(() => {
            recognitionRef.current.start();
          }, 100);
        }
      } else {
        alert("Speech Recognition engine is disabled. Please type commands directly into the terminal below.");
      }
    }
  };

  // Core Natural Language Processor & Action Commander
  const executeSuggestedAction = (action: string) => {
    if (!action) return;
    const token = action.toUpperCase();

    if (token === "DEPLOY_EXPANDED_SEATING_MODULES" || token === "RE-ORIENT_SEATING_PITCH_MATRIX") {
      setFurnitureOptMode(true);
      setExplodedOffset(12);
    } else if (token === "SHRED_SECURITY_OVERFLOW_LANES") {
      setActiveFloorLevel('ground');
      const secComp = activeDataset.components.find(c => c.type === 'security');
      if (secComp) {
        setSelectedComponentId(secComp.id);
      }
    } else if (token === "SHOW_EVAC_ROUTES" || token === "ENGAGE_EMERGENCY_PROTOCOLS") {
      setShowEvacRoutes(true);
      setShowPaths(true);
      setLightingMode('cyberpunk');
    } else if (token === "CALIBRATE_GATE_ASSIGNMENTS") {
      setActiveFloorLevel('all');
      setShowPaths(true);
      setShowLabels(true);
    } else if (token === "OPTIMIZE_OPERATING_FREQUENCY") {
      setShowHeatmap(true);
    } else if (token === "CINEMATIC_ORBIT") {
      setLandingMode(true);
    } else if (token === "SPATIAL_WALKTHROUGH") {
      setWalkthroughActive(true);
      setLandingMode(false);
    }
  };

  const handleIncomingText = async (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    // 1. Add User query to chat log
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    playSleekSound('success');

    // 2. Parse command rules matchers (lowercase for comparison) for immediate UI response
    const norm = text.toLowerCase();
    let executedCommand = "None";

    if (norm.includes("show all gates") || norm.includes("show gates") || norm.includes("highest traffic")) {
      setActiveFloorLevel('all');
      setSelectedComponentId(null);
      setShowPaths(true);
      setShowLabels(true);
      executedCommand = "ACTIVE_FLOOR: ALL | HIGHLIGHT: GATES | SHOW_PATHS: ON";
    } 
    else if (norm.includes("show waiting areas") || norm.includes("show waiting") || norm.includes("seating")) {
      setActiveFloorLevel('ground');
      setShowPaths(true);
      setShowLabels(true);
      const waitComp = activeDataset.components.find(c => c.type === 'waiting' || c.type === 'lounge');
      if (waitComp) setSelectedComponentId(waitComp.id);
      executedCommand = "ACTIVE_FLOOR: GROUND | HIGHLIGHT_WAITING_AREAS";
    } 
    else if (norm.includes("show security") || norm.includes("security zones") || norm.includes("security check")) {
      setActiveFloorLevel('ground');
      const secComp = activeDataset.components.find(c => c.type === 'security');
      if (secComp) setSelectedComponentId(secComp.id);
      executedCommand = "ACTIVE_FLOOR: GROUND | ISOLATE: SECURITY_SYSTEM_ZONES";
    } 
    else if (norm.includes("show emergency") || norm.includes("evacuation routes") || norm.includes("emergency exits")) {
      setShowEvacRoutes(true);
      setShowPaths(true);
      setLightingMode('cyberpunk');
      executedCommand = "SHOW_EVAC_ROUTES: ENGAGED | LIGHTING: CYBERPUNK (HIGH CONTRAST)";
    } 
    else if (norm.includes("rotate airport") || norm.includes("rotate model") || norm.includes("enable spin")) {
      setLandingMode(true);
      executedCommand = "CINEMATIC_ORBIT: ENGAGED";
    } 
    else if (norm.includes("enable walkthrough") || norm.includes("stop simulation") || norm.includes("walkthrough mode")) {
      setWalkthroughActive(true);
      setLandingMode(false);
      executedCommand = "SPATIAL_WALKTHROUGH: ACTIVE";
    } 
    else if (norm.includes("enable heatmap") || norm.includes("show heatmap")) {
      setShowHeatmap(true);
      executedCommand = "SPATIAL_HEATMAP: ON";
    } 
    else if (norm.includes("show passenger flow") || norm.includes("passenger movement")) {
      setShowPaths(true);
      executedCommand = "PASSENGER_FLOW_PATHS: ACTIVE";
    }
    else if (norm.includes("opportunities") || norm.includes("problems") || norm.includes("show optimization")) {
      setFurnitureOptMode(true);
      setExplodedOffset(12);
      executedCommand = "FURNITURE_RECON_OVERLAY: ENGAGED";
    }
    else if (norm.includes("suggest furniture") || norm.includes("furniture placement")) {
      setFurnitureOptMode(true);
      executedCommand = "FURNITURE_SOLVER: RUNNING";
    } 
    else if (norm.includes("seating arrangement") || norm.includes("optimize seating")) {
      setFurnitureOptMode(true);
      executedCommand = "COMPUTE: RADIAL_SEATING";
    }

    // Call Aether AI Backend Query API
    try {
      const resJson = await safeApiFetch("/api/aether/query", {
        method: "POST",
        body: {
          query: text,
          activePreset: activeDataset
        }
      });

      if (resJson.success && resJson.data) {
        const aiData = resJson.data;

        // Auto-drive physical 3D layout based on suggested action
        if (aiData.suggestedAction) {
          executeSuggestedAction(aiData.suggestedAction);
          if (executedCommand === "None") {
            executedCommand = `AI_TRIGGER: ${aiData.suggestedAction}`;
          }
        }

        const copilotMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: aiData.statusText || aiData.recommendation || "Evaluation complete.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          commandExecuted: executedCommand !== "None" ? executedCommand : undefined,
          analysisComplete: aiData.analysisComplete,
          statusText: aiData.statusText,
          primaryLocation: aiData.primaryLocation,
          copOccupancy: aiData.copOccupancy,
          predictedRisk: aiData.predictedRisk,
          efficiencyScoreDelta: aiData.efficiencyScoreDelta,
          detailedmarkdown: aiData.detailedmarkdown,
          recommendation: aiData.recommendation,
          safetyAlerts: aiData.safetyAlerts,
          suggestedAction: aiData.suggestedAction
        };

        setMessages(prev => [...prev, copilotMsg]);
        playSleekSound('success');

        // Voice output synthesis (read short status and recommendation)
        const speechText = aiData.statusText 
          ? `${aiData.statusText}. Recommended action: ${aiData.recommendation || ''}`
          : (aiData.recommendation || "Diagnostic report generated successfully.");
        startSpeechSynthesis(speechText);
      } else {
        throw new Error("Invalid API response format");
      }
    } catch (e) {
      console.warn("Aether API Query failed, falling back to local procedural response:", e);
      
      // Fallback local voice context reply
      const fallbackMsg: ChatMessage = {
        id: `assistant-fallback-${Date.now()}`,
        role: 'assistant',
        text: `Diagnostic evaluation active. In current sub-terminal ${activeDataset.name}, there are no structural integrity warnings. Let me know if you would like me to slice terminal floors, trace evacuation models, or run density heatmaps.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        commandExecuted: executedCommand !== "None" ? executedCommand : undefined
      };
      setMessages(prev => [...prev, fallbackMsg]);
      playSleekSound('alert');
      startSpeechSynthesis(fallbackMsg.text);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleIncomingText(inputText);
    }
  };

  return (
    <div className={`pointer-events-auto bg-slate-950/95 border border-slate-900 rounded-3xl overflow-hidden transition-all duration-300 shadow-3xl flex flex-col ${
      isExpanded ? 'w-[420px] h-[580px]' : 'w-[420px] h-[78px]'
    }`}>
      {/* 1. HEADER WITH INTERACTIVE GLOWING NEURAL ORB */}
      <div className="flex items-center justify-between px-4 py-3 bg-black/40 border-b border-slate-900/80">
        <div className="flex items-center gap-3">
          {/* Pulsing Holographic AI Core */}
          <div className="relative w-10 h-10 flex items-center justify-center">
            {/* Spinning outward rings */}
            <div className={`absolute inset-0 rounded-full border border-dashed transition-all duration-300 ${
              isListening ? 'border-cyan-500 animate-spin-slow scale-110' : 
              isSpeaking ? 'border-amber-500 animate-pulse scale-105' : 'border-purple-500/40 animate-spin-slow'
            }`} />
            <div className={`absolute w-8 h-8 rounded-full border transition-all duration-300 ${
              isListening ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_12px_rgba(34,211,238,0.3)]' : 
              isSpeaking ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_12px_rgba(245,158,11,0.3)]' : 
              'border-purple-400/40 bg-purple-500/5'
            }`} />
            {/* Inner tiny plasma core */}
            <div className={`w-3.5 h-3.5 rounded-full transition-all duration-300 ${
              isListening ? 'bg-cyan-400 animate-ping' : 
              isSpeaking ? 'bg-amber-400 scale-125' : 'bg-purple-500'
            }`} />
          </div>
          <div className="text-left">
            <h3 className="font-display text-xs font-black text-slate-100 tracking-wider">ARCHIVERSE AI COPILOT</h3>
            <p className="text-[9px] font-mono font-bold text-slate-500 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${isListening ? 'bg-cyan-500 animate-pulse' : 'bg-green-500'}`} />
              <span>SPATIAL INTELLIGENCE OS 3.1</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Text-to-Speech Toggle */}
          <button 
            type="button"
            onClick={() => {
              setSpeechEnabled(!speechEnabled);
              playSleekSound('beep');
              if (speechEnabled) window.speechSynthesis.cancel();
            }}
            title={speechEnabled ? "Mute Voice Outputs" : "Unmute Voice Outputs"}
            className={`p-1.5 rounded-lg border outline-none transition-colors ${
              speechEnabled ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20' : 'bg-black/50 border-slate-900 text-slate-600 hover:text-slate-400'
            }`}
          >
            {speechEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {/* Minimize/Maximize panel toggle */}
          <button 
            type="button"
            onClick={() => {
              setIsExpanded(!isExpanded);
              playSleekSound('beep');
            }}
            className="p-1.5 rounded-lg bg-black/40 border border-slate-900 text-slate-400 hover:text-slate-200 outline-none"
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <>
          {/* 2. REAL-TIME HOLOGRAPHIC WAVEFORM SPECTRUM */}
          <div className="px-4 py-2 border-b border-slate-900/60 bg-black/20 flex items-center justify-between">
            <span className="text-[9px] font-mono text-slate-400 tracking-wide flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isListening ? 'bg-cyan-400' : 'bg-purple-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isListening ? 'bg-cyan-500' : 'bg-purple-500'}`}></span>
              </span>
              <span>{isListening ? "DECODING SPATIAL PHONEMES..." : isSpeaking ? "SYNTHESIZING DWELL INSIGHTS..." : "VOICE ACTIVITY PROD..."}</span>
            </span>
            <div className="w-40 h-8 rounded-lg overflow-hidden bg-black/60 border border-slate-900/80 px-2 flex items-center">
              <canvas ref={canvasRef} width={160} height={32} className="w-full h-[28px]" />
            </div>
          </div>

          {/* 3. TABS SELECTOR (CONSOLE vs COMMAND CHEATSHEET) */}
          <div className="flex border-b border-slate-900 bg-slate-950 text-xs font-mono">
            <button 
              type="button"
              onClick={() => setActiveCopilotTab('console')}
              className={`flex-1 py-2 text-center font-bold tracking-wider transition-colors border-b-2 outline-none ${
                activeCopilotTab === 'console' 
                  ? 'border-indigo-500 text-slate-100 bg-slate-900/40' 
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              SPATIAL CONSOLE
            </button>
            <button 
              type="button"
              onClick={() => setActiveCopilotTab('commands')}
              className={`flex-1 py-2 text-center font-bold tracking-wider transition-colors border-b-2 outline-none ${
                activeCopilotTab === 'commands' 
                  ? 'border-indigo-500 text-slate-100 bg-slate-900/40' 
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              COGNITIVE COMMANDS
            </button>
          </div>

          {/* 4. MAIN BODY CONTAINER */}
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-0 bg-slate-950/40">
            {activeCopilotTab === 'console' ? (
              // Chat conversation timeline
              <div className="flex-1 flex flex-col gap-3.5 pr-1 min-h-0">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-500">
                      {msg.role === 'assistant' ? (
                        <>
                          <Bot className="w-3 h-3 text-indigo-400" />
                          <span className="font-bold text-slate-300">ARCHIVERSE_OS</span>
                        </>
                      ) : (
                        <span className="font-bold text-slate-400">OPERATOR_VOICE</span>
                      )}
                      <span>•</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    <div className={`p-3 max-w-[92%] text-xs font-medium leading-relaxed rounded-2xl text-left ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 border border-indigo-400/20 text-slate-50 rounded-tr-none shadow-md' 
                        : 'bg-black/60 border border-slate-900 text-slate-200 rounded-tl-none shadow-sm'
                    }`}>
                      {/* Simple introductory / summary text */}
                      <p className="text-xs leading-relaxed text-slate-200">{msg.text}</p>

                      {/* Display beautiful Bento-style telemetry metrics card if present */}
                      {msg.primaryLocation && (
                        <div className="grid grid-cols-2 gap-1.5 mt-2.5 mb-2.5">
                          <div className="bg-slate-900/60 border border-slate-800/60 p-2 rounded-xl text-left">
                            <div className="text-[8px] uppercase tracking-wider text-slate-500 font-mono">Location Segment</div>
                            <div className="text-[11px] font-bold text-slate-200 mt-0.5 truncate font-sans">{msg.primaryLocation}</div>
                          </div>
                          <div className="bg-slate-900/60 border border-slate-800/60 p-2 rounded-xl text-left">
                            <div className="text-[8px] uppercase tracking-wider text-slate-500 font-mono">Occupancy Level</div>
                            <div className="text-[11px] font-bold text-cyan-400 mt-0.5 font-sans">{msg.copOccupancy}%</div>
                          </div>
                          <div className="bg-slate-900/60 border border-slate-800/60 p-2 rounded-xl text-left">
                            <div className="text-[8px] uppercase tracking-wider text-slate-500 font-mono">Calculated Risk</div>
                            <div className={`text-[11px] font-bold mt-0.5 font-sans ${
                              msg.predictedRisk?.toLowerCase() === 'critical' ? 'text-red-500' :
                              msg.predictedRisk?.toLowerCase() === 'high' ? 'text-amber-500' :
                              msg.predictedRisk?.toLowerCase() === 'medium' ? 'text-yellow-400' : 'text-emerald-400'
                            }`}>{msg.predictedRisk}</div>
                          </div>
                          <div className="bg-slate-900/60 border border-slate-800/60 p-2 rounded-xl text-left">
                            <div className="text-[8px] uppercase tracking-wider text-slate-500 font-mono">Efficiency Rating</div>
                            <div className="text-[11px] font-bold text-indigo-400 mt-0.5 font-sans">{msg.efficiencyScoreDelta}%</div>
                          </div>
                        </div>
                      )}

                      {/* Custom rendered detailed markdown diagnostics */}
                      {msg.detailedmarkdown && (
                        <div className="mt-2 text-left border-t border-slate-900/40 pt-2 text-slate-350">
                          {renderMarkdownContent(msg.detailedmarkdown)}
                        </div>
                      )}

                      {/* AI Spatial Recommendation */}
                      {msg.recommendation && (
                        <div className="mt-2.5 p-2 bg-indigo-950/20 border border-indigo-900/30 rounded-xl space-y-0.5 text-left">
                          <div className="text-[8px] uppercase tracking-wider text-indigo-400 font-mono font-bold flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Spatial Recommendation</span>
                          </div>
                          <p className="text-[10px] text-slate-200 leading-normal font-sans">
                            {msg.recommendation}
                          </p>
                        </div>
                      )}

                      {/* Safety Alerts Panel */}
                      {msg.safetyAlerts && msg.safetyAlerts.length > 0 && (
                        <div className="mt-2.5 p-2 bg-red-950/20 border border-red-900/30 rounded-xl space-y-1 text-left">
                          <div className="text-[8px] uppercase tracking-wider text-red-400 font-mono font-bold flex items-center gap-1">
                            <AlertCircle className="w-2.5 h-2.5" />
                            <span>Safety & Congestion Alerts</span>
                          </div>
                          <ul className="space-y-0.5 pl-1">
                            {msg.safetyAlerts.map((alert, index) => (
                              <li key={index} className="text-[9px] text-red-350 font-sans leading-normal list-disc list-inside">
                                {alert}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Display command telemetry executed in physical layout */}
                      {msg.commandExecuted && (
                        <div className="mt-2 text-[9px] font-mono bg-cyan-950/60 text-cyan-400 border border-cyan-500/20 px-2 py-1.5 rounded-lg flex items-center justify-between">
                          <span className="font-extrabold uppercase tracking-wide">⚙ SYSTEM CALLBACK EXECUTED:</span>
                          <span className="font-mono bg-slate-950/80 px-1.5 py-0.5 rounded text-slate-50">{msg.commandExecuted}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Thinking / Processing typing indicator */}
                {isLoading && (
                  <div className="flex flex-col gap-1 items-start animate-pulse">
                    <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-500">
                      <Bot className="w-3 h-3 text-indigo-400 animate-spin" />
                      <span className="font-bold text-slate-350">ARCHIVERSE_OS</span>
                      <span>•</span>
                      <span>THINKING...</span>
                    </div>
                    <div className="p-3 bg-black/40 border border-slate-900 text-slate-400 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-75" />
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-150" />
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-225" />
                      <span className="text-xs font-mono ml-1 text-slate-500">Analyzing terminal spatial twin...</span>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            ) : (
              // Commands Quick-Trigger / Instruction Manual Cheat Sheet
              <div className="flex-1 flex flex-col gap-3.5 text-left select-none">
                <p className="text-[10px] text-slate-400 leading-normal font-mono">
                  ARCHIVERSE AI matches standard natural language verbs to drive mechanical 3D parameters instantly. Tap any micro-node to execute physically:
                </p>

                {/* Spatial Control micro-nodes */}
                <div className="flex flex-col gap-2">
                  <span className="text-[9px] font-mono font-black text-indigo-400 tracking-wider">NAVIGATE SYSTEMS</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                    <button 
                      type="button" 
                      onClick={() => handleIncomingText("Show all gates")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Show all gates"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Show waiting areas")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Show waiting areas"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Show security zones")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Show security check"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Show emergency exits")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Show emergency exits"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Rotate airport model")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Rotate airport model"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Enable walkthrough mode")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Enable walkthrough"
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[9px] font-mono font-black text-amber-500 tracking-wider">ANALYZE TELEMETRY</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("What is the busiest area?")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-250 transition-all outline-none"
                    >
                      "What is busiest area?"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Which waiting area is overcrowded?")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-250 transition-all outline-none"
                    >
                      "Which area overcrowded?"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("What is the airport efficiency score?")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-250 transition-all outline-none"
                    >
                      "Get efficiency score"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Show optimization opportunities")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-250 transition-all outline-none"
                    >
                      "Show opportunities"
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[9px] font-mono font-black text-cyan-400 tracking-wider">GENERATE LAYOUTS</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Suggest furniture placement")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Suggest furniture"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Optimize seating arrangement")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Optimize seating"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Suggest additional counters")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Suggest counters"
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleIncomingText("Improve accessibility")}
                      className="p-2 rounded-lg bg-black/40 border border-slate-900 text-left hover:border-slate-700 hover:text-slate-200 transition-all outline-none"
                    >
                      "Audit accessibility"
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4.5 INTERACTIVE CHAT INPUT BLOCK */}
          <div className="p-3 bg-slate-950/90 border-t border-slate-900/60 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleListening}
              title={isListening ? "Mute Microphone" : "Unmute Microphone"}
              className={`p-2 rounded-xl border outline-none transition-all cursor-pointer ${
                isListening 
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.25)] animate-pulse' 
                  : 'bg-slate-900/50 border-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <div className="flex-1 relative flex items-center">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder={isListening ? "Listening..." : "Type command or twin query..."}
                disabled={isListening}
                className="w-full bg-black/60 text-slate-100 placeholder-slate-500 text-xs px-3.5 py-2.5 rounded-xl border border-slate-900 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all font-sans"
              />
              <span className="absolute right-3 text-[10px] font-mono text-slate-600 pointer-events-none hidden sm:inline">↵</span>
            </div>

            <button
              type="button"
              onClick={() => handleIncomingText(inputText)}
              disabled={!inputText.trim() || isListening}
              title="Send Command"
              className={`p-2.5 rounded-xl transition-all outline-none cursor-pointer ${
                inputText.trim() && !isListening
                  ? 'bg-indigo-600 border border-indigo-500 text-white hover:bg-indigo-500 hover:shadow-[0_0_10px_rgba(99,102,241,0.2)]'
                  : 'bg-slate-900/50 border-slate-900 text-slate-650 cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 5. SLIM DIGITAL TWIN STATUS INDICATOR */}
          <div className="p-3 bg-black/60 border-t border-slate-950 flex items-center justify-between text-[10px] font-mono select-none">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Terminal className="w-3.5 h-3.5 text-slate-600" />
              <span>SYSTEM: ONLINE</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
              <span className="text-[9px] text-cyan-400 uppercase tracking-widest font-extrabold">CAD INTEGRITY NOMINAL</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// 6. HELPER MARKDOWN PARSER FUNCTIONS
function renderMarkdownContent(text: string) {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-left font-sans mt-1 text-slate-300">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('###')) {
          return (
            <h4 key={idx} className="text-[11px] font-extrabold font-display text-slate-100 tracking-wide pt-2 border-b border-slate-900/40 pb-1 uppercase">
              {trimmed.replace(/^###\s*/, '')}
            </h4>
          );
        }
        if (trimmed.startsWith('####')) {
          return (
            <h5 key={idx} className="text-[10px] font-black text-indigo-400 pt-1 uppercase tracking-wide">
              {trimmed.replace(/^####\s*/, '')}
            </h5>
          );
        }
        if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
          const cleanLine = trimmed.replace(/^[-*]\s*/, '');
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1 text-[11px] leading-relaxed">
              <span className="text-indigo-400 mt-1 font-mono">•</span>
              <span className="flex-1 text-slate-300">{parseBoldText(cleanLine)}</span>
            </div>
          );
        }
        if (trimmed.match(/^\d+\./)) {
          const cleanLine = trimmed.replace(/^\d+\.\s*/, '');
          const num = trimmed.match(/^\d+/)?.[0] || "1";
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1 text-[11px] leading-relaxed">
              <span className="text-indigo-400 font-mono font-bold">{num}.</span>
              <span className="flex-1 text-slate-300">{parseBoldText(cleanLine)}</span>
            </div>
          );
        }
        if (trimmed === "") {
          return <div key={idx} className="h-0.5" />;
        }
        return (
          <p key={idx} className="text-[11px] text-slate-300 leading-relaxed">
            {parseBoldText(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

function parseBoldText(text: string) {
  const parts = text.split('**');
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return <strong key={i} className="font-extrabold text-slate-100">{part}</strong>;
    }
    return part;
  });
}
