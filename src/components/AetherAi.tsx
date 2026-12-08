import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Brain, Terminal, Mic, MicOff, Volume2, VolumeX, Send, Sparkles, 
  RefreshCw, TrendingUp, Gauge, ShieldAlert, Cpu, Maximize2, 
  HelpCircle, Trash2, Clock, MapPin, Activity, CheckCircle2,
  Lock, AlertTriangle, Layers, Shuffle, Flame, Eye, ExternalLink,
  X, ChevronLeft, ChevronRight, Copy, FileText
} from 'lucide-react';
import { AirportPreset } from '../presets';
import { safeApiFetch } from '../utils/apiClient';
import { useTranslation } from 'react-i18next';
import { VoiceSelector } from './VoiceSelector';
import { LanguageSelector } from './LanguageSelector';
import { getLanguageMeta } from '../i18n/languages';
import {
  cleanVoiceName,
  getVoiceBaseLanguage,
  deduplicateVoices,
  prepareSpokenText,
  getLanguageVoiceConfig,
  cleanTextForSpeech,
} from '../utils/voiceSynthesis';

interface AetherAiProps {
  activePreset: AirportPreset | null;
}

interface Message {
  id: string;
  sender: 'user' | 'aether';
  text: string;
  timestamp: string;
  analysis?: {
    statusText: string;
    primaryLocation: string;
    copOccupancy: number;
    predictedRisk: string;
    efficiencyScoreDelta: number;
    detailedmarkdown: string;
    recommendation: string;
    safetyAlerts: string[];
    suggestedAction: string;
  };
}

const FormattedMarkdown = ({ text }: { text: string }) => {
  if (!text) return null;
  return (
    <div className="text-[11.5px] text-slate-300 font-sans leading-relaxed select-text space-y-3 prose prose-invert max-w-none">
      {text.split('\n').map((line, lineIdx) => {
        const trimmed = line.trim();
        if (line.startsWith('# ')) {
          return <h1 key={lineIdx} className="text-sm font-black font-sans text-cyan-400 border-b border-cyan-500/10 pb-2 mt-4 uppercase tracking-wider">{line.replace('# ', '').trim()}</h1>;
        } else if (line.startsWith('## ')) {
          return <h2 key={lineIdx} className="text-xs font-black font-sans text-white uppercase tracking-wider mt-3">{line.replace('## ', '').trim()}</h2>;
        } else if (line.startsWith('### ')) {
          return <h3 key={lineIdx} className="text-[11px] font-bold font-sans text-indigo-300 uppercase tracking-wide mt-2">{line.replace('### ', '').trim()}</h3>;
        } else if (line.startsWith('#### ')) {
          return <h4 key={lineIdx} className="text-xs font-black font-sans text-indigo-300 uppercase tracking-widest pt-1">{line.replace('#### ', '').trim()}</h4>;
        } else if (line.startsWith('- ') || line.startsWith('* ')) {
          const content = line.substring(2).trim();
          const parts = content.split('**');
          return (
            <li key={lineIdx} className="list-none pl-3 border-l-2 border-cyan-500/20 font-mono text-[10.5px] leading-relaxed text-slate-400 my-1">
              {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="text-cyan-400 font-extrabold">{p}</strong> : p)}
            </li>
          );
        } else {
          const numMatch = line.match(/^(\d+)\.\s+(.*)/);
          if (numMatch) {
            const num = numMatch[1];
            const content = numMatch[2];
            const parts = content.split('**');
            return (
              <div key={lineIdx} className="flex gap-2 items-start pl-1 font-mono text-[10.5px] leading-relaxed text-slate-300 my-1">
                <span className="text-cyan-400 font-extrabold">{num}.</span>
                <p className="flex-1">
                  {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="text-white font-black">{p}</strong> : p)}
                </p>
              </div>
            );
          } else if (trimmed !== '') {
            const parts = line.split('**');
            return (
              <p key={lineIdx} className="leading-relaxed text-[11px] text-slate-300 font-sans my-1">
                {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="text-white font-extrabold">{p}</strong> : p)}
              </p>
            );
          }
        }
        return null;
      })}
    </div>
  );
};

export default function AetherAi({ activePreset }: AetherAiProps) {
  const { t, i18n } = useTranslation();
  // Conversational state
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      sender: 'aether',
      text: `AETHER Airport Intelligence Engine online. Ready to synthesize spatial topologies, safety boundaries, and queuing configurations for terminal: "${activePreset?.name || 'Dual Pier Terminal'}" (${activePreset?.code || 'DEL-T3'}).`,
      timestamp: new Date().toLocaleTimeString(),
      analysis: {
        statusText: "AETHER AI Monitoring Active",
        primaryLocation: "All Concourses Consolidated",
        copOccupancy: 64,
        predictedRisk: "Low",
        efficiencyScoreDelta: 89,
        detailedmarkdown: `### 🌐 ARCHIVERSE TACTICAL OVERVIEW
Welcome to **AETHER AI**, the premier Airport Intelligence layer. Using real-time digital twin coordinates, AETHER performs micro-level simulations of passenger flow bottlenecks, layout safety compliance, and seating efficiency calculations.

- **Focal Concourse**: **${activePreset?.name || 'Dual Pier T3'}**
- **Sovereign Status**: **NOMINAL**
- **Connected CAD Topologies**: Recognized **${activePreset?.walls?.length || 0} outer walls** and **${activePreset?.components?.length || 0} interior facilities**.

Select one of the structural query vectors below, or speak/type a direct command.`,
        recommendation: "Evaluate seating array densities near international gates to prevent crowd spilling.",
        safetyAlerts: ["Active perimeter walls aligned within safety tolerances."],
        suggestedAction: "NOMINAL_MONITORING_FREQUENCY"
      }
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [systemLogs, setSystemLogs] = useState<string[]>([
    "SYS_INIT: Booting general cybernetic routing rules...",
    "SYS_CONN: Connected to active 3D CAD coordinate array successfully.",
    "AETHER_V1.9: Neural intelligence layer calibrated."
  ]);

  // Dedicated Response Panel States and Refs
  const [selectedAetherMessageId, setSelectedAetherMessageId] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const responseScrollRef = useRef<HTMLDivElement>(null);

  // Get all Aether messages
  const aetherMessages = messages.filter(m => m.sender === 'aether');
  
  // Find the selected message, or default to the most recent Aether message
  const activeAetherMessage = selectedAetherMessageId 
    ? messages.find(m => m.id === selectedAetherMessageId) 
    : aetherMessages[aetherMessages.length - 1];

  const handleCopy = () => {
    if (!activeAetherMessage) return;
    const reportText = activeAetherMessage.analysis?.detailedmarkdown || activeAetherMessage.text;
    navigator.clipboard.writeText(reportText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    addLog("CLIPBOARD: Copied active intelligence report to clipboard.");
  };

  // Scroll response scroll container to top whenever activeAetherMessage ID changes
  useEffect(() => {
    if (responseScrollRef.current) {
      responseScrollRef.current.scrollTop = 0;
    }
  }, [activeAetherMessage?.id]);

  // Expandable Detail Modal State & Helpers
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const activeReportIndex = aetherMessages.findIndex(m => m.id === activeAetherMessage?.id);
  const totalAetherReports = aetherMessages.length;

  const goToPrevReport = () => {
    if (activeReportIndex > 0) {
      setSelectedAetherMessageId(aetherMessages[activeReportIndex - 1].id);
    }
  };

  const goToNextReport = () => {
    if (activeReportIndex < aetherMessages.length - 1) {
      setSelectedAetherMessageId(aetherMessages[activeReportIndex + 1].id);
    }
  };

  // ESC key listener to close detail modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDetailModalOpen) {
        setIsDetailModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDetailModalOpen]);

  // Voice & Language States
  const [isListening, setIsListening] = useState(false);
  const [voiceOutputActive, setVoiceOutputActive] = useState(true);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('');
  const [selectedLanguageCode, setSelectedLanguageCode] = useState<string>(
    (i18n.language || 'en').toLowerCase().split('-')[0]
  );
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [aetherState, setAetherState] = useState<'idle' | 'thinking' | 'speaking' | 'listening'>('idle');
  const [testingVoiceName, setTestingVoiceName] = useState<string>('');

  // Synchronize language and voice whenever global i18n.language or available voices update
  useEffect(() => {
    const curLang = (i18n.language || 'en').toLowerCase().split('-')[0];
    setSelectedLanguageCode(curLang);

    if (availableVoices.length > 0) {
      // Find matching voice for the newly selected language
      const matchingVoice =
        availableVoices.find((v) => getVoiceBaseLanguage(v) === curLang) ||
        availableVoices.find((v) => v.lang.toLowerCase().startsWith(curLang));

      if (matchingVoice) {
        setSelectedVoiceName(matchingVoice.name);
      }
    }

    if (recognitionRef.current) {
      const cfg = getLanguageVoiceConfig(curLang);
      recognitionRef.current.lang = cfg.defaultLocale || curLang;
    }
  }, [i18n.language, availableVoices]);

  // Interactive diagnostic presets
  const sampleQueries = [
    { label: "Check crowding zones", text: "Where is the most crowded zone?" },
    { label: "Analyze seating density", text: "Where should I add more seating?" },
    { label: "Evaluate safety & egress", text: "Show layout safety concerns and fire escape compliance." },
    { label: "Flow optimizations", text: "Suggest layout changes to improve passenger flow." },
    { label: "Security lane bottlenecks", text: "Which waiting area or security scanners are overloaded?" }
  ];

  // Ref holders
  const logsContainerRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement>(null);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isIntentionalCancelRef = useRef(false);

  // Sound recognition & speech synthesis initializer (Web Speech API)
  useEffect(() => {
    let voicesListener: (() => void) | null = null;

    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = 'en-US';

        rec.onstart = () => {
          setIsListening(true);
          setAetherState('listening');
          addLog("VOICE: Audio capture stream initiated. Listening...");
        };

        rec.onresult = (e: any) => {
          const transcript = e.results[0][0].transcript;
          if (transcript) {
            setInputMessage(transcript);
            addLog(`VOICE: Captured raw input: "${transcript}"`);
            handleSendMessage(transcript);
          }
        };

        rec.onerror = (err: any) => {
          console.error("Speech recognition error:", err);
          setIsListening(false);
          setAetherState('idle');
          addLog(`VOICE_ERR: Microphonic telemetry interrupted (${err?.error}).`);
        };

        rec.onend = () => {
          setIsListening(false);
          setAetherState('idle');
        };

        recognitionRef.current = rec;
      }

      synthRef.current = window.speechSynthesis;
      const loadVoices = () => {
        if (synthRef.current) {
          const rawVoices = synthRef.current.getVoices();
          const voices = deduplicateVoices(rawVoices);
          setAvailableVoices(voices);

          const currentLang = (i18n.language || 'en').toLowerCase().split('-')[0];
          setSelectedVoiceName((prev) => {
            if (prev && voices.some((v) => v.name === prev && getVoiceBaseLanguage(v) === currentLang)) {
              return prev;
            }
            // Prefer voice matching the selected language
            const matchingVoice =
              voices.find((v) => getVoiceBaseLanguage(v) === currentLang) ||
              voices.find((v) => v.lang.toLowerCase().startsWith(currentLang)) ||
              voices.find(
                (v) =>
                  v.lang.startsWith('en-') &&
                  (v.name.includes('Google') || v.name.includes('Natural'))
              ) ||
              voices[0];

            if (matchingVoice) {
              return matchingVoice.name;
            }
            return '';
          });
        }
      };

      loadVoices();
      if (window.speechSynthesis) {
        voicesListener = loadVoices;
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      }
    }

    return () => {
      // Clean, silent cancellation on component unmount
      if (synthRef.current) {
        isIntentionalCancelRef.current = true;
        synthRef.current.cancel();
        isIntentionalCancelRef.current = false;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis && voicesListener) {
        window.speechSynthesis.removeEventListener('voiceschanged', voicesListener);
      }
    };
  }, []);

  // System Logs Auto Scroll
  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [systemLogs]);

  // Chat auto scroll
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (chatContainerRef.current && (messages.length > 1 || isThinking)) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isThinking]);

  // Particle Canvas Background Loop (60fps)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const handleResize = () => {
      if (canvas) {
        width = canvas.width = canvas.offsetWidth;
        height = canvas.height = canvas.offsetHeight;
      }
    };
    window.addEventListener('resize', handleResize);

    // Initialize particles representing cybernetic neurons
    const particleCount = 45;
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
    }> = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        radius: Math.random() * 2 + 1,
        color: i % 3 === 0 ? '#22d3ee' : i % 3 === 1 ? '#818cf8' : '#312e81'
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Connect nodes
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particleCount; i++) {
        const p1 = particles[i];
        p1.x += p1.vx;
        p1.y += p1.vy;

        // Bounce back
        if (p1.x < 0 || p1.x > width) p1.vx *= -1;
        if (p1.y < 0 || p1.y > height) p1.vy *= -1;

        ctx.beginPath();
        ctx.arc(p1.x, p1.y, p1.radius, 0, Math.PI * 2);
        ctx.fillStyle = p1.color;
        ctx.fill();

        for (let j = i + 1; j < particleCount; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            // Dynamic alpha depending on distance
            const alpha = (1 - dist / 110) * 0.15;
            ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
            ctx.stroke();
          }
        }
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  // Webform Sound Sine Visualizer Loop
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    const drawWaveform = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 1.5;

      const lines = aetherState === 'thinking' ? 5 : aetherState === 'speaking' ? 4 : aetherState === 'listening' ? 3 : 1;
      const colors = ['rgba(6, 182, 212, 0.7)', 'rgba(99, 102, 241, 0.5)', 'rgba(236, 72, 153, 0.4)', 'rgba(34, 211, 238, 0.2)'];

      for (let i = 0; i < lines; i++) {
        ctx.beginPath();
        ctx.strokeStyle = colors[i % colors.length];

        // Amplitude adjusts based on AETHER's mental load
        let amplitude = 4;
        if (aetherState === 'listening') amplitude = 12 + Math.sin(phase) * 6;
        if (aetherState === 'speaking') amplitude = 16 + Math.cos(phase * 1.5) * 8;
        if (aetherState === 'thinking') amplitude = 18 + Math.random() * 5;

        const frequency = 0.04 - i * 0.005;

        for (let x = 0; x < canvas.width; x++) {
          const y = canvas.height / 2 + Math.sin(x * frequency + phase + i) * amplitude;
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      phase += 0.05;
      animId = requestAnimationFrame(drawWaveform);
    };

    drawWaveform();
    return () => cancelAnimationFrame(animId);
  }, [aetherState]);

  const addLog = (msg: string) => {
    setSystemLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  // Speaks out output text using high-fidelity native multilingual synthesis
  const speakText = (text: string, customVoice?: SpeechSynthesisVoice, isTestPreview = false) => {
    if (!voiceOutputActive || !synthRef.current) return;

    try {
      // Gracefully cancel any prior utterance without triggering user error warnings
      if (synthRef.current.speaking) {
        isIntentionalCancelRef.current = true;
        synthRef.current.cancel();
        isIntentionalCancelRef.current = false;
      }

      const activeLang = (selectedLanguageCode || i18n.language || 'en').toLowerCase().split('-')[0];
      const langCfg = getLanguageVoiceConfig(activeLang);

      // Determine best matching voice for activeLang
      let targetVoice =
        customVoice ||
        availableVoices.find((v) => v.name === selectedVoiceName && getVoiceBaseLanguage(v) === activeLang) ||
        availableVoices.find((v) => getVoiceBaseLanguage(v) === activeLang) ||
        availableVoices.find((v) => v.lang.toLowerCase().startsWith(activeLang)) ||
        availableVoices.find((v) => v.name === selectedVoiceName);

      const targetLang = targetVoice
        ? getVoiceBaseLanguage(targetVoice)
        : activeLang;

      // Clean and adapt text for the active language
      const speakable = isTestPreview ? cleanTextForSpeech(text) : prepareSpokenText(text, targetLang);

      const utterance = new SpeechSynthesisUtterance(speakable);
      if (targetVoice && (targetVoice.lang.toLowerCase().startsWith(targetLang) || getVoiceBaseLanguage(targetVoice) === targetLang)) {
        utterance.voice = targetVoice;
        utterance.lang = targetVoice.lang; // Match utterance language to voice locale!
      } else {
        utterance.lang = langCfg.defaultLocale || targetLang;
      }

      utterance.rate = 1.0;
      utterance.pitch = 0.98;

      utterance.onstart = () => {
        setAetherState('speaking');
        if (isTestPreview) {
          setTestingVoiceName(targetVoice?.name || '');
          addLog(`VOICE: Previewing vocal matrix in ${langCfg.name} ("${cleanVoiceName(targetVoice?.name || 'Voice')}")`);
        } else {
          addLog(`VOICE: Speaking response in ${langCfg.name} (${langCfg.nativeName})...`);
        }
      };

      utterance.onend = () => {
        setAetherState('idle');
        setTestingVoiceName('');
      };

      utterance.onerror = (evt: any) => {
        setAetherState('idle');
        setTestingVoiceName('');
        // Ignore deliberate cancellations (e.g. user initiated speech or changed voice)
        if (evt.error === 'interrupted' || evt.error === 'canceled' || isIntentionalCancelRef.current) {
          return;
        }
        console.warn("Speech synthesis error captured:", evt);
        addLog(`VOICE_ERR: Vocal synthesis notice (${evt?.error || 'unspecified'}).`);
      };

      activeUtteranceRef.current = utterance;
      if (synthRef.current.paused) {
        synthRef.current.resume();
      }
      synthRef.current.speak(utterance);
    } catch (speechErr) {
      console.error("Vocal synthesizer error:", speechErr);
      setAetherState('idle');
      setTestingVoiceName('');
    }
  };

  const stopSpeaking = (explicitUserAction = false) => {
    if (synthRef.current) {
      const wasSpeaking = synthRef.current.speaking;
      isIntentionalCancelRef.current = true;
      synthRef.current.cancel();
      isIntentionalCancelRef.current = false;
      setAetherState('idle');
      setTestingVoiceName('');
      if (explicitUserAction && wasSpeaking) {
        addLog("VOICE: Vocal transmission stopped.");
      }
    }
  };

  const handleTestVoice = (voice: SpeechSynthesisVoice) => {
    // If already testing this voice, stop playback
    if (aetherState === 'speaking' && testingVoiceName === voice.name) {
      stopSpeaking(true);
      return;
    }
    const baseLang = getVoiceBaseLanguage(voice);
    const cfg = getLanguageVoiceConfig(baseLang);
    speakText(cfg.testPhrase, voice, true);
  };

  const handleSelectVoice = (vName: string, langCode: string) => {
    setSelectedVoiceName(vName);
    setSelectedLanguageCode(langCode);
    if (i18n.language !== langCode) {
      i18n.changeLanguage(langCode);
    }
    const langCfg = getLanguageVoiceConfig(langCode);
    addLog(`VOICE: Voice parameters re-allocated to "${cleanVoiceName(vName)}" [${langCfg.nativeName} - ${langCfg.name}]`);

    // Synchronize speech recognition listening language if available
    if (recognitionRef.current) {
      const targetVoice = availableVoices.find((v) => v.name === vName);
      if (targetVoice?.lang) {
        recognitionRef.current.lang = targetVoice.lang;
      } else {
        recognitionRef.current.lang = langCfg.defaultLocale || langCode;
      }
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      stopSpeaking(false);
      recognitionRef.current?.start();
    }
  };

  // Central submission handler
  const handleSendMessage = async (msgText: string) => {
    const trimmed = msgText.trim();
    if (!trimmed) return;

    // Append user message immediately
    const userMsg: Message = {
      id: 'usr-' + Date.now(),
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsThinking(true);
    setAetherState('thinking');
    addLog(`QUERY: Processing user prompt: "${trimmed.substring(0,40)}..."`);
    
    // Animate a series of real-time computer vision compiling logs
    const steps = [
      "AI_THREAD: Query recognized. Initiating digital-twin layout evaluation...",
      `AI_RAYCAST: Mapping active walls (${activePreset?.walls?.length || 0} segments)...`,
      "AI_FLOW: Projecting anticipated queuing bottlenecks on active boarding gates...",
      "AI_SYNAPSE: Accessing server-side model for architectural compliance lookup..."
    ];

    steps.forEach((step, idx) => {
      setTimeout(() => {
        addLog(step);
      }, (idx + 1) * 750);
    });

    try {
      // POST to `/api/aether/query` with the active language
      const targetQueryLang = (selectedLanguageCode || i18n.language || 'en').toLowerCase().split('-')[0];
      const langMeta = getLanguageMeta(targetQueryLang);

      const resJson = await safeApiFetch('/api/aether/query', {
        method: 'POST',
        body: {
          query: trimmed,
          activePreset: activePreset,
          language: targetQueryLang,
          languageName: langMeta.name,
          nativeName: langMeta.nativeName
        }
      });
      
      setTimeout(() => {
        if (resJson.success && resJson.data) {
          const payload = resJson.data;
          const aetherMsg: Message = {
            id: 'aeth-' + Date.now(),
            sender: 'aether',
            text: payload.statusText,
            timestamp: new Date().toLocaleTimeString(),
            analysis: {
              statusText: payload.statusText,
              primaryLocation: payload.primaryLocation,
              copOccupancy: payload.copOccupancy,
              predictedRisk: payload.predictedRisk,
              efficiencyScoreDelta: payload.efficiencyScoreDelta,
              detailedmarkdown: payload.detailedmarkdown,
              recommendation: payload.recommendation,
              safetyAlerts: payload.safetyAlerts || [],
              suggestedAction: payload.suggestedAction
            }
          };

          setMessages(prev => [...prev, aetherMsg]);
          setSelectedAetherMessageId(aetherMsg.id);
          setIsThinking(false);
          setAetherState('idle');
          addLog(`SUCCESS: Airport intelligence analysis compiled in ${langMeta.name}.`);

          // Speak output in the selected language!
          const speakPhrase = payload.detailedmarkdown || `${payload.statusText}. ${payload.recommendation}`;
          speakText(speakPhrase);

        } else {
          throw new Error(resJson.error || "Aether system returned empty results.");
        }
      }, 1500);

    } catch (err: any) {
      console.error("Aether query fetch error:", err);
      setTimeout(() => {
        setIsThinking(false);
        setAetherState('idle');
        const errMsg = err?.message || "Unified intelligence router failed.";
        addLog(`SYS_ERR: ${errMsg}`);
        
        const backupMsg: Message = {
          id: 'aeth-back-' + Date.now(),
          sender: 'aether',
          text: errMsg,
          timestamp: new Date().toLocaleTimeString()
        };
        setMessages(prev => [...prev, backupMsg]);
      }, 1500);
    }
  };

  const handlePillClick = (txt: string) => {
    setInputMessage(txt);
    handleSendMessage(txt);
  };

  const clearMemory = () => {
    setMessages([
      {
        id: 'init-cleared',
        sender: 'aether',
        text: `AETHER Memory cleared. Terminal monitoring online: "${activePreset?.name || 'Dual Pier Terminal'}"`,
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
    setSelectedAetherMessageId('init-cleared');
    addLog("MEMORY: Conversation history flush executed.");
    stopSpeaking(false);
  };

  // Get active analysis for summary focal card (shows the most recent Aether response analytics data)
  const lastAetherMsg = [...messages].reverse().find(m => m.sender === 'aether' && m.analysis);
  const activeAnalytics = lastAetherMsg?.analysis;

  return (
    <div className="relative text-white h-full w-full bg-[#020204] border border-slate-900 rounded-3xl p-6 overflow-hidden flex flex-col gap-6 shadow-2xl">
      
      {/* 1. LAYERED INTUITIVE HUD GLOWS & BACKGROUND CANVAS */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none opacity-25 z-0" />
      <div className="absolute top-[10%] left-[20%] w-96 h-96 rounded-full bg-cyan-500/5 blur-[120px] pointer-events-none z-0" />
      <div className="absolute bottom-[10%] right-[20%] w-96 h-96 rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none z-0" />

      {/* 2. PREMIUM AETHER COMMAND HEADER BARS */}
      <header className="relative z-50 flex flex-wrap items-center justify-between gap-4 border-b border-slate-900 pb-5">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="p-3.5 bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 rounded-2xl shadow-[0_0_20px_rgba(6,182,212,0.15)] flex items-center justify-center">
              <Brain className="w-7 h-7 text-cyan-400 animate-pulse" />
            </div>
            {/* Live blinking satellite node indicator */}
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#020204] animate-ping" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#020204]" />
          </div>

          <div className="text-left">
            <h1 className="text-2xl font-black font-sans tracking-widest bg-gradient-to-r from-white via-slate-100 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2">
              AETHER AI
              <span className="text-[9px] px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-full font-mono font-black tracking-widest leading-none">
                VERISON 1.9 PRO
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-mono tracking-wider uppercase font-bold leading-normal">
              "The Intelligence Layer Behind Every Airport"
            </p>
          </div>
        </div>

        {/* Diagnostic Voice outputs & Voice configuration presets */}
        <div className="flex flex-wrap items-center gap-3 bg-black/60 border border-slate-900/80 p-2.5 rounded-2xl backdrop-blur-md relative z-50">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 px-1">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-semibold tracking-wider text-[10px] text-slate-300">
              ACTIVE TWIN: <span className="text-cyan-400 font-extrabold">{activePreset?.code || 'DEL-T3'}</span>
            </span>
          </div>

          <span className="h-4 w-[1px] bg-slate-800" />

          {/* Dedicated AETHER AI Language Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-500 font-bold uppercase">Language</span>
            <LanguageSelector />
          </div>

          <span className="h-4 w-[1px] bg-slate-800" />

          {/* Voice Output Voice selector */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-500 font-bold uppercase">Synthesizer Voice</span>
            <VoiceSelector
              availableVoices={availableVoices}
              selectedVoiceName={selectedVoiceName}
              onSelectVoice={handleSelectVoice}
              onTestVoice={handleTestVoice}
              isTestingVoice={aetherState === 'speaking' && !!testingVoiceName}
              testingVoiceName={testingVoiceName}
            />
          </div>

          <span className="h-4 w-[1px] bg-slate-800" />

          {/* Power toggle for spatial text-to-speech */}
          <button
            onClick={() => {
              const prev = voiceOutputActive;
              setVoiceOutputActive(!prev);
              if (prev) stopSpeaking(true);
              addLog(`VOICE: Audio speech feedback set to ${!prev ? 'ACTIVE' : 'MUTED'}`);
            }}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-mono font-black border transition-all flex items-center gap-1.5 cursor-pointer outline-none ${
              voiceOutputActive 
                ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.15)]' 
                : 'bg-slate-950/60 border-slate-900 text-slate-500 hover:text-slate-400'
            }`}
          >
            {voiceOutputActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{voiceOutputActive ? "VOICE FEEDBACK" : "MUTED"}</span>
          </button>
        </div>
      </header>

      {/* 3. CORE ADRIATIC GRID DASHBOARD */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1 min-h-0">
        
        {/* ================= LEFT BENTO COLUMN (AI Core Node & Control inputs) ================= */}
        <div className="lg:col-span-4 flex flex-col gap-5 min-h-0">
          
          {/* AETHER BRAIN GLOWING GRAPHIC ORB GLASS CARD */}
          <div className="bg-[#030306]/92 border border-slate-900 rounded-3xl p-6 backdrop-blur-xl flex flex-col justify-between items-center text-center gap-6 flex-1 min-h-0 max-h-[340px] shadow-2xl relative overflow-hidden group">
            {/* Visual radar layout lines backdrop */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.01)_1px,transparent_1px)] bg-[size:16px_16px] opacity-40" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-56 h-56 rounded-full border border-cyan-500/5 animate-spin-slow-reverse" />
              <div className="w-44 h-44 rounded-full border border-dashed border-indigo-500/10 animate-spin-slow-forward" />
            </div>

            <div className="w-full flex justify-between items-center relative z-10">
              <span className="text-[10px] font-mono text-slate-500 tracking-widest font-black uppercase flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-500 animate-spin-slow" />
                <span>SPATIAL INTELLIGENCE ORB</span>
              </span>
              <div className="flex gap-1">
                <span className={`w-2 h-2 rounded-full ${aetherState === 'thinking' ? 'bg-amber-400 animate-pulse' : aetherState === 'listening' ? 'bg-red-500 animate-ping' : aetherState === 'speaking' ? 'bg-cyan-400 animate-ping' : 'bg-emerald-500'}`} />
                <span className="text-[9px] font-mono text-slate-400 font-bold uppercase">{aetherState.toUpperCase()}</span>
              </div>
            </div>

            {/* Premium Multilayer Glassmorphic floating AI orb */}
            <div
              className="relative w-40 h-40 flex items-center justify-center z-10 cursor-pointer"
              onClick={() => {
                const cfg = getLanguageVoiceConfig(selectedLanguageCode);
                speakText(cfg.orbGreeting);
              }}
              title="Click to activate AETHER vocal status check"
            >
              
              {/* Halos & Glows */}
              <div className={`absolute inset-0 rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 blur-[30px] opacity-20 transition-all duration-700 ${
                aetherState === 'thinking' ? 'scale-125 opacity-40' : aetherState === 'listening' ? 'scale-115 from-red-500 to-rose-600 opacity-45' : aetherState === 'speaking' ? 'scale-130 opacity-35 animate-pulse' : 'scale-100 group-hover:scale-110'
              }`} />
              
              {/* Outer Thin Halo */}
              <div className={`absolute inset-2 rounded-full border border-dashed transition-all duration-700 ${
                aetherState === 'listening' ? 'border-red-500/40 animate-spin-slow' : aetherState === 'thinking' ? 'border-amber-500/40 animate-ping' : 'border-cyan-500/20'
              }`} />

              {/* Glowing Orb Sphere */}
              <div className={`w-24 h-24 rounded-full bg-slate-950 border border-slate-800 flex flex-col items-center justify-center shadow-[inset_0_0_20px_rgba(34,211,238,0.2),0_0_25px_rgba(6,182,212,0.1)] relative overflow-hidden transition-all duration-700 ${
                aetherState === 'listening' ? 'shadow-[inset_0_0_20px_rgba(239,68,68,0.3),0_0_25px_rgba(239,68,68,0.15)] border-rose-500/40' : ''
              }`}>
                <div className="absolute inset-0 bg-gradient-to-tr from-cyan-900/10 to-indigo-900/10 select-none pointer-events-none" />
                
                {/* Embedded Core Vector */}
                <Brain className={`w-9 h-9 text-cyan-400 relative z-10 transition-all duration-700 ${
                  aetherState === 'thinking' ? 'text-amber-400 animate-spin-slow' : aetherState === 'listening' ? 'text-red-400 scale-110 animate-bounce' : 'group-hover:scale-110'
                }`} />
                
                {/* Orb Status telemetry snippet */}
                <span className="text-[7.5px] font-mono text-cyan-500 font-extrabold tracking-widest uppercase mt-2 relative z-10 select-none">
                  INTELLIGENCE
                </span>
              </div>
            </div>

            {/* Micro Audio waveform output preview */}
            <div className="w-full relative z-10 flex flex-col gap-1">
              <canvas ref={waveformCanvasRef} width={260} height={35} className="w-full h-9 rounded-xl pointer-events-none border border-slate-900/40 bg-slate-950/20" />
              <p className="text-[8.5px] font-mono text-slate-600 uppercase tracking-widest font-black leading-none mt-1">
                Aether Signal Voice Resonance Wave
              </p>
            </div>
          </div>

          {/* REAL TIME CONSOLE CYBERNETIC UTILITY READOUT LOGS */}
          <div className="bg-[#030306]/92 border border-slate-900 rounded-3xl p-4 flex flex-col gap-2 shadow-2xl backdrop-blur-xl relative h-[180px] shrink-0 min-h-0">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 tracking-widest font-black uppercase border-b border-slate-900/40 pb-2 mb-1">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                <span>INTELLIGENCE PIPELINE TERMINAL</span>
              </span>
              <button 
                onClick={() => setSystemLogs(["SYS_LOG: Cleaned logs terminal buffer."])}
                className="text-[9px] text-[#22d3ee] p-1 rounded hover:bg-slate-900 tracking-wide inline-flex items-center gap-1 cursor-pointer outline-none"
              >
                Clear
              </button>
            </div>

            {/* Terminal rows container with custom styled scrollbar */}
            <div 
              ref={logsContainerRef}
              className="flex-1 overflow-y-auto flex flex-col gap-1.5 text-left font-mono text-[9px] text-slate-300 pr-1 select-text scrollbar-thin scrollbar-thumb-slate-900 scrollbar-track-transparent scroll-smooth leading-normal"
            >
              {systemLogs.map((log, index) => {
                let colorClass = "text-slate-400";
                if (log.includes("SYS_ERR") || log.includes("VOICE_ERR")) colorClass = "text-rose-400";
                if (log.includes("SUCCESS")) colorClass = "text-emerald-400";
                if (log.includes("VOICE:")) colorClass = "text-cyan-400";
                if (log.includes("QUERY:")) colorClass = "text-indigo-400";

                return (
                  <div key={index} className={`flex gap-1.5 items-start pl-1 ${colorClass}`}>
                    <span className="text-slate-600 select-none">&gt;</span>
                    <span className="whitespace-pre-wrap">{log}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= RIGHT BENTO DECK (Central Intelligence HUD & Chat Deck) ================= */}
        <div className="lg:col-span-8 flex flex-col gap-6 min-h-0">
          
          {/* ROW OF CYBERNETIC COGNITIVE META METRIC GAUGES (Drawn from active analysis) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
            
            {/* Meta Metric 1: CAD Integrity Score */}
            <div className="bg-[#030306]/92 border border-slate-900 p-4 rounded-2xl flex items-center justify-between backdrop-blur-xl relative overflow-hidden shadow-xl">
              <div className="text-left">
                <span className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest block mb-0.5">Twin Calibration ID</span>
                <span className="text-base font-black font-sans text-white block">CAD-TWIN-96%</span>
                <span className="text-[9px] font-mono text-cyan-400 block mt-1 uppercase font-bold tracking-widest">{activePreset?.code || 'DEL-T3'} SYNC</span>
              </div>
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl">
                <Gauge className="w-5 h-5" />
              </div>
            </div>

            {/* Meta Metric 2: Estimated Congestion */}
            <div className="bg-[#030306]/92 border border-slate-900 p-4 rounded-2xl flex items-center justify-between backdrop-blur-xl relative overflow-hidden shadow-xl">
              <div className="text-left">
                <span className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest block mb-0.5">Estimated occupancy</span>
                <span className="text-base font-black font-sans text-white block">
                  {activeAnalytics ? `${activeAnalytics.copOccupancy}%` : "58% Mode"}
                </span>
                <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border mt-1 leading-none inline-block uppercase font-black tracking-widest ${
                  activeAnalytics?.predictedRisk === 'Critical' || activeAnalytics?.predictedRisk === 'High'
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 shadow-neon-rose'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}>
                  Risk: {activeAnalytics ? activeAnalytics.predictedRisk : "Low"}
                </span>
              </div>
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                <Activity className="w-5 h-5 text-indigo-400 animate-pulse" />
              </div>
            </div>

            {/* Meta Metric 3: Digital Twin Efficiency score */}
            <div className="bg-[#030306]/92 border border-slate-900 p-4 rounded-2xl flex items-center justify-between backdrop-blur-xl relative overflow-hidden shadow-xl">
              <div className="text-left">
                <span className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest block mb-0.5">Terminal Efficiency Rating</span>
                <span className="text-base font-black font-sans text-white block">
                  {activeAnalytics ? `${activeAnalytics.efficiencyScoreDelta}` : "85"}/100 Score
                </span>
                <span className="text-[9px] font-mono text-indigo-400 block mt-1 uppercase font-bold tracking-widest">AETHER DIAGNOSTICED</span>
              </div>
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            {/* Meta Metric 4: Diagnostic focal area */}
            <div className="bg-[#030306]/92 border border-slate-900 p-4 rounded-2xl flex items-center justify-between backdrop-blur-xl relative overflow-hidden shadow-xl">
              <div className="text-left">
                <span className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest block mb-0.5">FOCAL TOPOLOGY TARGET</span>
                <span className="text-xs font-black text-white truncate max-w-[140px] block mt-1 leading-tight">
                  {activeAnalytics ? activeAnalytics.primaryLocation : "Concourse Hub TBD"}
                </span>
                <span className="text-[9px] font-mono text-rose-400 uppercase font-black mt-1 inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                  ANALYSIS COMMITTED
                </span>
              </div>
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl">
                <MapPin className="w-5 h-5" />
              </div>
            </div>

          </div>

          {/* INTEGRATED INTELLIGENCE PLATFORM DIALOG MODULES */}
          <div className="bg-[#030306]/92 border border-slate-900 rounded-3xl flex-1 flex flex-col gap-4 p-5 min-h-0 shadow-2xl relative">
            
            {/* Window title bar */}
            <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.7)]" />
                <span className="text-xs font-mono font-bold tracking-widest uppercase text-slate-300">AETHER CONSOLE INTELLIGENCE REPORT COMPILER</span>
              </div>

              <div className="flex items-center gap-2">
                {/* Reset button */}
                <button
                  type="button"
                  onClick={clearMemory}
                  className="px-3 py-1.5 rounded-xl border border-slate-900 bg-slate-950 text-slate-500 hover:text-slate-300 transition-all font-mono text-[10px] uppercase font-bold flex items-center gap-1 cursor-pointer outline-none"
                  title="Flash memory space"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Flush Memory</span>
                </button>
              </div>
            </div>

            {/* Split Screen layout container */}
            <div className="flex-1 flex flex-col md:flex-row gap-5 min-h-0">
              
              {/* ============= LEFT COLUMN: CONVERSATION STREAM & INPUT ============= */}
              <div className="flex-1 flex flex-col gap-4 min-h-0 md:border-r border-slate-900/40 md:pr-5">
                
                {/* Conversational Screen container */}
                <div 
                  ref={chatContainerRef}
                  className="flex-1 overflow-y-auto flex flex-col gap-5 pr-1 min-h-0 scrollbar-thin scrollbar-thumb-slate-900 scrollbar-track-transparent"
                >
                  {messages.map((m) => (
                    <div 
                      key={m.id}
                      className={`flex flex-col gap-2 ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      {/* Timestamp header */}
                      <span className="text-[9px] font-mono text-slate-600 block px-2 leading-none">
                        {m.sender === 'user' ? 'USER ADVISER' : 'AETHER COGNITIVE MATRIX'} • {m.timestamp}
                      </span>

                      {/* Text bubble box */}
                      <div 
                        onClick={() => {
                          if (m.sender === 'aether') {
                            setSelectedAetherMessageId(m.id);
                            addLog(`CONSOL: Focused intelligence report from ${m.timestamp}`);
                          }
                        }}
                        className={`p-4 rounded-2xl relative w-full text-left border transition-all duration-300 ${
                          m.sender === 'user' 
                            ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-100 rounded-tr-none' 
                            : `bg-slate-950/40 text-slate-300 rounded-tl-none cursor-pointer hover:border-cyan-500/30 ${
                                activeAetherMessage?.id === m.id 
                                  ? 'border-cyan-500/40 ring-1 ring-cyan-500/25 shadow-[0_0_12px_rgba(6,182,212,0.15)] bg-slate-950/80' 
                                  : 'border-slate-900'
                              }`
                        }`}
                      >
                        <p className={`text-xs select-text ${m.sender === 'user' ? 'font-mono' : 'font-sans'} leading-relaxed`}>
                          {m.text}
                        </p>
                        
                        {m.sender === 'aether' && (
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-[8px] font-mono font-bold uppercase text-slate-500">
                              {activeAetherMessage?.id === m.id ? '● ACTIVE REPORT' : 'Click to read report'}
                            </span>
                            <span className="text-[8.5px] font-mono text-cyan-500/60 font-semibold uppercase">
                              Read more
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Waiting Loading state */}
                  {isThinking && (
                    <div className="flex flex-col gap-2 items-start animate-pulse">
                      <span className="text-[9px] font-mono text-slate-600 block px-2 leading-none">
                        AETHER PROCESSING SIGNAL DIRECTIVES
                      </span>
                      <div className="bg-slate-950/20 border border-slate-900 p-4 rounded-2xl rounded-tl-none relative w-48 text-left">
                        <div className="flex items-center gap-2">
                          <RefreshCw className="w-4.5 h-4.5 text-cyan-400 animate-spin" />
                          <span className="text-xs font-mono text-slate-400 tracking-wider">Aether reasoning...</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* PRE-LOADED DIGITAL TWIN DIAGNOSTIC SUGGESTION BARS */}
                <div className="p-3 bg-slate-950/40 border border-slate-900/60 rounded-2xl text-left shrink-0">
                  <span className="text-[8.5px] font-mono text-slate-500 tracking-widest font-black uppercase block mb-2 leading-none">
                    SELECT PRIMARY AIRPORT COGNITIVE VECTORS:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {sampleQueries.map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePillClick(q.text)}
                        disabled={isThinking}
                        className="px-3 py-1.5 bg-black/60 hover:bg-[#030306] border border-slate-900 rounded-xl font-mono text-[9.5px] text-slate-400 hover:text-cyan-400 hover:border-cyan-500/20 transition-all font-semibold cursor-pointer outline-none leading-none flex items-center gap-1 focus:ring-1 focus:ring-cyan-500/25"
                      >
                        <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span>{q.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* LOWER FORM CAPTURING CORE INPUT COMMAND BARS */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage(inputMessage);
                  }}
                  className="mt-1 relative flex items-center gap-4 bg-slate-950 border border-slate-900 px-4 py-2.5 rounded-2xl focus-within:border-cyan-500/40 transition-all shrink-0"
                >
                  
                  {/* Web speech micro capturing toggle */}
                  <button
                    type="button"
                    onClick={toggleListening}
                    disabled={isThinking}
                    className={`p-2.5 rounded-xl transition-all border outline-none flex items-center justify-center shrink-0 cursor-pointer ${
                      isListening 
                        ? 'bg-rose-500 text-white animate-pulse border-rose-500 shadow-[0_0_12px_rgba(239,68,68,0.3)]' 
                        : 'bg-black/65 text-cyan-400 hover:text-cyan-300 border-slate-900 hover:border-cyan-500/20'
                    }`}
                    title={isListening ? "Listening... Submit speech" : "Initiate sound feedback capture"}
                  >
                    {isListening ? (
                      <MicOff className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <Mic className="w-4 h-4 stroke-[2.5]" />
                    )}
                  </button>

                  {/* Central fallback input text bounds */}
                  <input 
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={isListening ? "Capturing Microphonic frequencies..." : "Ask Aether AI about layout, security, passenger flow congestion risk..."}
                    disabled={isThinking || isListening}
                    className="bg-transparent text-xs font-mono font-medium placeholder-slate-600 text-slate-100 flex-1 outline-none min-w-[120px] disabled:opacity-40"
                  />

                  {/* Submit trigger beacon */}
                  <button
                    type="submit"
                    disabled={isThinking || isListening || !inputMessage.trim()}
                    className="p-2.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-xl disabled:opacity-20 transition-all cursor-pointer outline-none shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

              </div>

              {/* ============= RIGHT COLUMN: DEDICATED RESPONSE PANEL ============= */}
              <div className="w-full md:w-[55%] flex flex-col gap-4 min-h-0 pl-1">
                
                {activeAetherMessage ? (
                  <div className="flex-1 flex flex-col gap-4 min-h-0">
                    
                    {/* Header Panel metadata with Copy Button */}
                    <div className="flex items-center justify-between bg-slate-950/30 border border-slate-900/60 px-4 py-2.5 rounded-2xl shrink-0">
                      <div className="text-left">
                        <span className="text-[8px] font-mono text-cyan-500 font-black uppercase tracking-wider block leading-none mb-1">
                          ACTIVE INTEL DOCUMENT
                        </span>
                        <p className="text-[10px] font-mono text-slate-400 leading-none">
                          REF ID: <span className="text-slate-300 font-bold">{activeAetherMessage.id.substring(0, 12)}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Copy Button */}
                        <button
                          type="button"
                          onClick={handleCopy}
                          className={`px-3 py-1.5 rounded-xl border font-mono text-[9px] uppercase font-bold flex items-center gap-1.5 cursor-pointer outline-none transition-all duration-250 ${
                            isCopied 
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                              : 'bg-slate-950 border-slate-900 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/20'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Layers className="w-3.5 h-3.5" />
                              <span>Copy Answer</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Report Content Body Scroll Area */}
                    <div 
                      ref={responseScrollRef}
                      className="flex-1 overflow-y-auto bg-[#030306]/80 border border-slate-900 p-5 rounded-2xl flex flex-col gap-4 text-left select-text scrollbar-thin scrollbar-thumb-slate-900 scrollbar-track-transparent animate-fadeIn"
                    >
                      {/* Title block */}
                      <div className="border-b border-slate-900 pb-3">
                        <span className="text-[8px] font-mono text-slate-500 font-bold uppercase tracking-widest block mb-1">
                          AETHER DIGITAL TWIN INSIGHTS • {activeAetherMessage.timestamp}
                        </span>
                        <h2 className="text-sm font-black font-sans tracking-wide text-white uppercase leading-snug">
                          {activeAetherMessage.analysis?.statusText || activeAetherMessage.text}
                        </h2>
                      </div>

                      {/* Markdown body */}
                      {activeAetherMessage.analysis?.detailedmarkdown ? (
                        <FormattedMarkdown text={activeAetherMessage.analysis.detailedmarkdown} />
                      ) : (
                        <p className="text-xs text-slate-400 leading-relaxed font-sans">
                          {activeAetherMessage.text}
                        </p>
                      )}

                      {/* Recommendations & Command signals (if analysis is present) */}
                      {activeAetherMessage.analysis && (
                        <div className="mt-2 pt-4 border-t border-slate-900/60 flex flex-col gap-3 shrink-0">
                          
                          <div className="bg-cyan-500/5 border border-cyan-500/10 p-3 rounded-xl">
                            <span className="text-[8px] font-mono text-cyan-500 font-black uppercase tracking-wider block mb-1">
                              RECOMMENDED ACTION PLAN
                            </span>
                            <p className="text-[10px] text-slate-300 leading-normal font-sans">
                              {activeAetherMessage.analysis.recommendation}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="bg-indigo-500/5 border border-indigo-500/10 p-3 rounded-xl flex flex-col justify-between">
                              <div>
                                <span className="text-[8px] font-mono text-indigo-400 font-black uppercase tracking-wider block mb-0.5">
                                  TWIN COMMAND SIGNAL
                                </span>
                                <span className="text-[9.5px] font-mono text-slate-400 block leading-tight">
                                  Command Token:
                                </span>
                              </div>
                              <div className="mt-2 flex items-center justify-between">
                                <span className="text-[9.5px] font-mono bg-indigo-950/10 px-2 py-0.5 border border-indigo-600/30 text-indigo-400 rounded-lg uppercase font-black tracking-wider leading-none">
                                  {activeAetherMessage.analysis.suggestedAction}
                                </span>
                              </div>
                            </div>

                            <div className="bg-slate-950/40 border border-slate-900/60 p-3 rounded-xl flex flex-col justify-between text-left">
                              <span className="text-[8px] font-mono text-slate-500 font-black uppercase tracking-wider block mb-0.5">
                                FOCAL LOCATION
                              </span>
                              <p className="text-[11px] font-bold text-slate-200 truncate mt-1">
                                {activeAetherMessage.analysis.primaryLocation}
                              </p>
                            </div>
                          </div>

                          {/* Safety alerts */}
                          {activeAetherMessage.analysis.safetyAlerts && activeAetherMessage.analysis.safetyAlerts.length > 0 && (
                            <div className="bg-red-950/15 border border-red-500/15 p-3 rounded-xl mt-1 text-left">
                              <div className="flex items-center gap-1.5 text-[8.5px] font-mono font-extrabold text-red-400 uppercase tracking-widest border-b border-red-950/30 pb-1.5 mb-2">
                                <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                                <span>Detected Layout Anomalies</span>
                              </div>
                              <div className="flex flex-col gap-1.5">
                                {activeAetherMessage.analysis.safetyAlerts.map((warn, wIdx) => (
                                  <div key={wIdx} className="flex items-start gap-1.5 text-[9.5px] text-slate-300 leading-normal">
                                    <AlertTriangle className="w-3 h-3 text-red-500 shrink-0 mt-0.5" />
                                    <span>{warn}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                        </div>
                      )}

                    </div>

                  </div>
                ) : (
                  <div className="flex-1 bg-slate-950/10 border border-slate-900/40 rounded-2xl flex flex-col items-center justify-center p-8 text-center text-slate-500">
                    <Brain className="w-10 h-10 text-slate-700 animate-pulse mb-3" />
                    <p className="text-xs font-mono font-bold uppercase tracking-wider">No active document report selected</p>
                    <p className="text-[11px] text-slate-600 mt-1 max-w-[280px]">Ask Aether AI a question, or click on a previous Aether message to compile its detailed report.</p>
                  </div>
                )}

              </div>

            </div>

            {/* Apple Vision Pro quality / NVIDIA Omniverse high fidelity watermark lines */}
            <div className="absolute -bottom-4 right-6 text-[8px] font-mono text-slate-600 uppercase flex items-center gap-1 select-none pointer-events-none">
              <span>NVIDIA OMNIVERSE SYNCHRONIZATION INTEGRITY NOMINAL</span>
              <CheckCircle2 className="w-2.5 h-2.5 text-slate-600" />
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
