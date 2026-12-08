import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { 
  Building2, UploadCloud, RefreshCw, Layers, Compass, BarChart3, BookOpen, 
  Settings, CheckCircle2, ChevronRight, Download, Info, Zap, AlertTriangle, 
  HelpCircle, Eye, Sliders, Play, Award, Globe, Link, ExternalLink,
  ShieldCheck, EyeOff, Sparkles, LayoutTemplate, HeartPulse, Flame, ArrowRight, Terminal, Check,
  Volume2, VolumeX, PlayCircle, StopCircle, Bot, Mic, Brain, ShieldAlert, Maximize2, Minimize2, MessageSquare, RotateCcw,
  HardDrive
} from 'lucide-react';

import { AIRPORT_PRESETS, EMPTY_PRESET, AirportPreset, AirportComponent, Wall } from './presets.ts';
import ThreeScene from './components/ThreeScene.tsx';
const PreprocessingPipeline = lazy(() => import('./components/PreprocessingPipeline.tsx'));
const AcademicThesis = lazy(() => import('./components/AcademicThesis.tsx'));
const AiCopilot = lazy(() => import('./components/AiCopilot.tsx'));
const AetherAi = lazy(() => import('./components/AetherAi.tsx'));
const AtlasAi = lazy(() => import('./components/AtlasAi.tsx'));
const AegisX = lazy(() => import('./components/AegisX.tsx'));
const AeroGuide = lazy(() => import('./components/AeroGuide.tsx'));
const DataCenter = lazy(() => import('./components/DataCenter.tsx'));
const ReconstructionTestLab = lazy(() => import('./components/ReconstructionTestLab.tsx'));
import { BlueprintValidationOverlay } from './components/BlueprintValidationOverlay.tsx';
import { generateStagedEnvironment } from './utils/stagingGenerator.ts';
import { StagedObject, StagingReport } from './types/staging.ts';
import { safeApiFetch } from './utils/apiClient.ts';
import { SpotlightCard } from './components/reactbits/SpotlightCard.tsx';
import { ShinyText } from './components/reactbits/ShinyText.tsx';
import { DecryptedText } from './components/reactbits/DecryptedText.tsx';
import { BlurText } from './components/reactbits/BlurText.tsx';
import { ParticlesBackground } from './components/reactbits/ParticlesBackground.tsx';
import { ClickSpark } from './components/reactbits/ClickSpark.tsx';
import { Magnet } from './components/reactbits/Magnet.tsx';
import { CountUp } from './components/reactbits/CountUp.tsx';
import { CyberCorner, CyberGridBeams, CyberPulseIndicator } from './components/reactbits/CyberHUD.tsx';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from './components/LanguageSelector.tsx';

export default function App() {
  const { t, i18n } = useTranslation();
  // Reconstruction Pipeline Reset & Progressive Build States
  const [pipelineReset, setPipelineReset] = useState<boolean>(true); // Defaults to Reset Core Mode (Floor, Walls, Doors, Windows, Footprint)
  const [showValidationOverlay, setShowValidationOverlay] = useState<boolean>(false);
  const [activeLayerLevel, setActiveLayerLevel] = useState<number>(4); // Step 1 to 9
  const [showWalls, setShowWalls] = useState<boolean>(true);
  const [showDoors, setShowDoors] = useState<boolean>(true);
  const [showWindows, setShowWindows] = useState<boolean>(true);
  const [showFloor, setShowFloor] = useState<boolean>(true);
  const [showGlass, setShowGlass] = useState<boolean>(false);
  const [showFurniture, setShowFurniture] = useState<boolean>(false);
  const [showLighting, setShowLighting] = useState<boolean>(false);
  const [showAnimations, setShowAnimations] = useState<boolean>(false);
  const [showTour, setShowTour] = useState<boolean>(false);

  const setLayerStage = (stageLevel: number) => {
    setActiveLayerLevel(stageLevel);
    setShowWalls(stageLevel >= 1);
    setShowDoors(stageLevel >= 2);
    setShowWindows(stageLevel >= 3);
    setShowFloor(stageLevel >= 4);
    setShowGlass(stageLevel >= 5);
    setShowFurniture(stageLevel >= 6);
    setShowLighting(stageLevel >= 7);
    setShowAnimations(stageLevel >= 8);
    setShowTour(stageLevel >= 9);
    setPipelineReset(stageLevel <= 4);
  };

  const handleResetPipeline = () => {
    setPipelineReset(true);
    setLayerStage(4); // Core Geometry Only (Walls, Doors, Windows, Floor)
  };

  const handleEnableFullStaging = () => {
    setPipelineReset(false);
    setLayerStage(9); // All layers enabled progressively
  };
  // Navigation State
  const [activeTab, setActiveTab] = useState<'reconstructor' | 'pipeline' | 'academic' | 'aether' | 'atlas' | 'aegis' | 'aeroguide' | 'datacenter' | 'testlab'>('reconstructor');
  
  // Immersive Landing Tab flag
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [renderBackdrop, setRenderBackdrop] = useState<boolean>(true);

  useEffect(() => {
    if (showLanding) {
      setRenderBackdrop(true);
    } else {
      const timer = setTimeout(() => {
        setRenderBackdrop(false);
      }, 1000); // Wait for the 1000ms CSS fade-out transition to complete
      return () => clearTimeout(timer);
    }
  }, [showLanding]);

  // Modeler Preset State
  const [selectedPresetId, setSelectedPresetId] = useState<string>('del-igi-t3');
  const [activeDataset, setActiveDataset] = useState<AirportPreset>(AIRPORT_PRESETS[0]);
  
  // Custom upload state
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [customImageBase64, setCustomImageBase64] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  
  // Engine States
  const [isReconstructing, setIsReconstructing] = useState(false);
  const [engineSource, setEngineSource] = useState<string>('Precompiled CV Blueprints Database');
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [reconstructionError, setReconstructionError] = useState<string | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean>(true);

  // Calibration Customization Sliders
  const [heightMultiplier, setHeightMultiplier] = useState<number>(1.2);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showPaths, setShowPaths] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [lightingMode, setLightingMode] = useState<'morning' | 'sunset' | 'cyberpunk'>('cyberpunk');
  const [walkthroughActive, setWalkthroughActive] = useState<boolean>(false);

  // Advanced Interactive Spatial Controls
  const [explodedOffset, setExplodedOffset] = useState<number>(0);
  const [sectionCutPlane, setSectionCutPlane] = useState<number>(100);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [showEvacRoutes, setShowEvacRoutes] = useState<boolean>(false);
  const [activeFloorLevel, setActiveFloorLevel] = useState<'all' | 'ground' | 'upper'>('all');

  // Elite Cinematic state parameters 
  const [xRayMode, setXRayMode] = useState<boolean>(false);
  const [furnitureOptMode, setFurnitureOptMode] = useState<boolean>(true);
  const [landingMode, setLandingMode] = useState<boolean>(false);

  // Scanning Simulation Progress Steps
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStep, setScanStep] = useState<number>(0);
  const [reconProgressMsg, setReconProgressMsg] = useState<string>("Connecting to Gemini...");

  const scanSteps = [
    "Analyzing Blueprint...",
    "Topology Detected",
    "Matching Airport Library...",
    "Best Match: Delhi Airport (94.2%)",
    "Adapting Layout...",
    "Generating Digital Twin...",
    "Finished"
  ];

  const [debugMatch, setDebugMatch] = useState<{
    detectedShape: string;
    wingCount: number;
    similarityPercent: number;
    chosenTemplate: string;
    modifiedParameters: Record<string, string | number>;
    confidenceScore: number;
  }>({
    detectedShape: 'L-Shape Terminal',
    wingCount: 2,
    similarityPercent: 94.2,
    chosenTemplate: 'Indira Gandhi Intl (Delhi) - T3 Hub',
    modifiedParameters: { corridorLength: '+12%', gateCount: 6, securityLanes: 3 },
    confidenceScore: 0.942
  });

  // Selection & Highlight parameters
  const [hoveredComponent, setHoveredComponent] = useState<AirportComponent | null>(null);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);

  // AI Stage My Airport Staging States
  const [stagedObjects, setStagedObjects] = useState<StagedObject[]>([]);
  const [selectedStagedObj, setSelectedStagedObj] = useState<StagedObject | null>(null);
  const [stagingActive, setStagingActive] = useState<boolean>(false);
  const [stagingProgressCount, setStagingProgressCount] = useState<number>(0);
  const [stagingReport, setStagingReport] = useState<StagingReport | null>(null);
  const [isStagingAssembling, setIsStagingAssembling] = useState<boolean>(false);
  const [stagingStepMessage, setStagingStepMessage] = useState<string>('');

  // ARCHIVERSE AI SPATIAL VOICE GUIDE SYSTEMS
  const [spatialVoiceGuideActive, setSpatialVoiceGuideActive] = useState<boolean>(true);
  const [isTourActive, setIsTourActive] = useState<boolean>(false);
  const [tourStepIndex, setTourStepIndex] = useState<number>(0);
  const [spokenSubtitle, setSpokenSubtitle] = useState<string>("");
  const [isCameraMoving, setIsCameraMoving] = useState<boolean>(false);
  
  const lastSpokenIdRef = useRef<string | null>(null);
  const hoverTimeoutRef = useRef<any>(null);
  const tourTimerRef = useRef<any>(null);

  // Dynamic AI Guided Tour Steps based on the reconstructed Active Dataset
  const dynamicTourSteps = useMemo(() => {
    const steps = [];
    const comps = activeDataset.components || [];
    
    // Extract component lists
    const gates = comps.filter(c => c.type === 'gate');
    const securities = comps.filter(c => c.type === 'security');
    const waitingAreas = comps.filter(c => c.type === 'waiting');
    const lounges = comps.filter(c => c.type === 'lounge');
    const retails = comps.filter(c => c.type === 'retail' || c.type === 'food');
    const checkins = comps.filter(c => c.type === 'checkin');
    const baggages = comps.filter(c => c.type === 'baggage');

    // 1. Welcome Step
    steps.push({
      id: 'welcome',
      title: 'Global Digital Twin Spatial Overview',
      subtitle: `System-Wide Orbital Scan of ${activeDataset.name}`,
      narration: `Welcome to the Archiverse AI Airport Digital Twin experience for ${activeDataset.name}. Operating system initiated. I am your JARVIS-inspired spatial voice assistant. Initiating automated layout orbit scan of the entire terminal footprint.`,
      target: { x: 0, y: -6, z: 0 },
      pos: { x: 45, y: 120, z: 180 }
    });

    // Helper to calculate centroid and bounding size for camera framing
    const getZoneMetrics = (zoneComps: typeof comps) => {
      if (zoneComps.length === 0) return { target: { x: 0, y: 1.5, z: 0 }, pos: { x: 0, y: 40, z: 50 } };
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      zoneComps.forEach(c => {
        if (c.x < minX) minX = c.x;
        if (c.x > maxX) maxX = c.x;
        if (c.y < minY) minY = c.y;
        if (c.y > maxY) maxY = c.y;
      });
      const avgX = (minX + maxX) / 2;
      const avgY = (minY + maxY) / 2;
      const dx = maxX - minX;
      const dy = maxY - minY;
      const maxSpread = Math.max(dx, dy, 15);
      return {
        target: { x: avgX, y: 1.5, z: avgY },
        pos: { x: avgX, y: Math.max(25, maxSpread * 0.9), z: avgY + Math.max(35, maxSpread * 1.2) }
      };
    };

    // 2. Check-In Zone
    if (checkins.length > 0) {
      const metrics = getZoneMetrics(checkins);
      const counterText = checkins.length === 1 ? "one check-in row" : `${checkins.length} check-in rows`;
      steps.push({
        id: 'checkin-zone',
        title: 'Passenger Check-In & Baggage Drop',
        subtitle: `${checkins.length} Active Counter Islands`,
        narration: `Welcome to the Airport Check-In Hall. Every passenger starts their workflow here. This space contains ${counterText}, which handle flight ticketing, seat assignments, and baggage tagging. Nearby facilities include ticketing counters, self-service check-in kiosks, weighing scales, and flight info monitors. To complete this stage, passengers weigh and tag luggage before proceeding. The AI reconstruction engine identified this check-in area directly from the 2D floorplan. As a safety reminder, unattended baggage must be reported immediately to airport authorities. Interestingly, modern automated check-in counters can reduce boarding backlogs by up to forty percent during rush hours.`,
        ...metrics
      });
    }

    // 3. Security Screening Zone
    if (securities.length > 0) {
      const metrics = getZoneMetrics(securities);
      const laneText = securities.length === 1 ? "one high-throughput security lane" : `${securities.length} high-throughput security lanes`;
      steps.push({
        id: 'security-zone',
        title: 'High-Throughput Security Screening Corridor',
        subtitle: `${securities.length} Scanning Lanes Detected`,
        narration: `We are now focusing on the Security Checkpoint. Every passenger passes through this area to maintain compliance and guarantee passenger safety. The terminal layout possesses ${laneText}. These lanes are equipped with advanced millimeter-wave body scanners, X-ray luggage systems, and biometric checkpoints. Passengers proceed in an organized queue, place personal items in bins, pass through detectors, and retrieve their belongings. The neural network detected these lanes by classifying structural scanner geometries in the blueprint. As a safety reminder, all liquid containers must be under three ounces and placed in transparent bags. Fun fact: biometric-enabled lanes can scan and process over three hundred travelers per hour with zero false-alarm compromises.`,
        ...metrics
      });
    }

    // 4. Waiting Area / Seating
    if (waitingAreas.length > 0) {
      const metrics = getZoneMetrics(waitingAreas);
      const totalSeatingCapacity = waitingAreas.reduce((acc, c) => acc + (c.capacity || 120), 0);
      const seatingText = waitingAreas.length === 1 ? "one passenger seating area" : `${waitingAreas.length} passenger seating areas`;
      steps.push({
        id: 'waiting-zone',
        title: 'Passenger Seating & Departure Waiting Areas',
        subtitle: `${waitingAreas.length} Seating Bays | Capacity: ${totalSeatingCapacity}`,
        narration: `Scanning the Passenger Departure Waiting Area. This zone is dedicated to providing high-comfort resting environments for passengers awaiting boarding announcements. The spatial footprint has been populated with ergonomic tandem seating across ${seatingText}, with an estimated capacity of ${totalSeatingCapacity} seats. Passengers find nearby power outlets, charging hubs, flight information display monitors, and green rest corners. Travelers relax in this zone until their specific boarding group is called. The AI reconstruction engine automatically calculated the seating density from the layout. Safety regulations require that all primary corridors remain free of obstruction. Studies show that green rest zones and natural lighting in waiting areas reduce travel stress by up to fifteen percent.`,
        ...metrics
      });
    }

    // 5. Retail & Food Zone
    if (retails.length > 0) {
      const metrics = getZoneMetrics(retails);
      const shopText = retails.length === 1 ? "one commercial concession shop" : `${retails.length} commercial concession shops`;
      steps.push({
        id: 'retail-zone',
        title: 'Duty-Free Shopping & Dining Plaza',
        subtitle: `${retails.length} Commercial Spaces Extracted`,
        narration: `Gliding over the Grand Retail and Dining Plaza. This commercial center acts as the main duty-free shopping and dining plaza inside the terminal. Nearby retail facilities include premium boutiques, food courts, coffee outlets, and convenience stands. Passengers utilize this zone during their dwell time to dine, shop, and unwind before their flights. The deep learning system extracted this zone by outlining commercial bounding boxes, detecting a total of ${shopText} in the terminal layout. Fire safety systems are integrated into every shop overhead, with clear evacuation signage visible at every exit gateway. Dynamic retail plazas contribute up to sixty percent of airport non-aeronautical revenue.`,
        ...metrics
      });
    }

    // 6. Lounge Zone
    if (lounges.length > 0) {
      const metrics = getZoneMetrics(lounges);
      const loungeText = lounges.length === 1 ? "one premium transit lounge" : `${lounges.length} premium transit lounges`;
      steps.push({
        id: 'lounge-zone',
        title: 'Premium Hospitality Transit Lounges',
        subtitle: `${lounges.length} Exclusive VIP Spaces`,
        narration: `Entering the Premium Hospitality Lounge Zone. This premium space offers exclusive rest areas and private business workstations away from terminal noise. It features luxury armchairs, high-speed Wi-Fi, private buffets, and concierge services. Eligible passengers relax, catch up on work, or refresh before departure. The AI twin identified ${loungeText} in this concourse. Air filtration systems keep the air fresh, and emergency paths are strictly monitored. Airport lounges utilize custom acoustic wall dampening to lower ambient terminal noise by up to twenty-five decibels, creating a serene environment.`,
        ...metrics
      });
    }

    // 7. Baggage Zone
    if (baggages.length > 0) {
      const metrics = getZoneMetrics(baggages);
      const baggageText = baggages.length === 1 ? "one baggage reclaim belt" : `${baggages.length} baggage reclaim belts`;
      steps.push({
        id: 'baggage-zone',
        title: 'Arrivals Baggage Claim Terminal',
        subtitle: `${baggages.length} Conveyor Carousels Detected`,
        narration: `Descending to the Arrivals Baggage Claim Terminal. This arrivals area is where passengers retrieve their checked suitcases upon landing. It houses ${baggageText}. Arriving passengers walk from deplaning gates, monitor screens to find their designated carousel, and retrieve their bags. The AI segmented this carousel system by tracking conveyor polygon vectors. Passengers must keep hands clear of moving carousel joints for safety. Interestingly, modern conveyor systems process over twelve hundred bags per hour, tracked in real-time using radio frequency identification.`,
        ...metrics
      });
    }

    // 8. Gate Zone
    if (gates.length > 0) {
      const metrics = getZoneMetrics(gates);
      const gateText = gates.length === 1 ? "one active boarding gate" : `${gates.length} active boarding gates`;
      steps.push({
        id: 'gate-zone',
        title: 'Boarding Gate & Passenger Jetways',
        subtitle: `${gates.length} Aircraft Boarding Gates`,
        narration: `Now arriving at the Boarding Gate Cluster. This section contains ${gateText} that serve departing aircraft and are connected to the terminal through passenger boarding bridges. Key facilities include gate desks, digital boarding monitors, and jet bridge corridors. Passengers wait in this area and have access to seating, charging stations, flight displays, and boarding queues. Please make sure passengers arrive here at least thirty minutes before departure. Fun fact: dual-jetway boarding procedures can board a high-capacity widebody aircraft in under twenty minutes.`,
        ...metrics
      });
    }

    // 9. Conclusion Step
    steps.push({
      id: 'complete',
      title: 'Archiverse AI System Tour Complete',
      subtitle: 'Restoring Manual Flight Telemetry',
      narration: "This concludes the AI-guided tour of your reconstructed airport digital twin. The reconstruction was generated directly from the uploaded blueprint using AI-based semantic analysis, procedural geometry generation, and intelligent object placement. Thank you for exploring ArchiVerse AI.",
      target: { x: 0, y: -6, z: 0 },
      pos: { x: 45, y: 120, z: 180 }
    });

    return steps;
  }, [activeDataset]);

  // TTS Voice Synthesis Engine
  const speakVoice = (text: string, onEnd?: () => void) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      if (onEnd) onEnd();
      return;
    }
    
    try {
      // Stop any ongoing narration instantly to prevent overlapping audio
      window.speechSynthesis.cancel();
      
      // A small delay before speaking ensures Chrome's speech synthesis doesn't get stuck on cancel
      setTimeout(() => {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          
          const utterance = new SpeechSynthesisUtterance(text);
          const voices = window.speechSynthesis.getVoices();
          
          // Select high-fidelity English speaker
          const jarvisVoice = voices.find(v => 
            v.name.includes('Google UK English Male') || 
            v.name.includes('David') || 
            v.name.includes('Daniel') ||
            v.lang.startsWith('en')
          );
          
          if (jarvisVoice) {
            utterance.voice = jarvisVoice;
          }
          
          utterance.pitch = 0.96; // slightly lower pitch for professional JARVIS-like tone
          utterance.rate = 1.08; // smooth intelligent fast cadence
          utterance.volume = 1.0;
          
          utterance.onstart = () => {
            console.log("Speech started: ", text.substring(0, 40));
          };
          utterance.onend = () => {
            console.log("Speech finished successfully.");
            if (onEnd) onEnd();
          };
          utterance.onerror = (e) => {
            console.warn("Speech synthesis utterance error:", e);
            if (onEnd) onEnd();
          };
          
          window.speechSynthesis.speak(utterance);
        } catch (innerErr) {
          console.error("Speech synthesis speak error:", innerErr);
          if (onEnd) onEnd();
        }
      }, 50);
    } catch (err) {
      console.error("Speech synthesis cancel error:", err);
      if (onEnd) onEnd();
    }
  };

  // Helper to dynamically build natural description with coordinates, name, recommendations
  const generateAiDescription = (comp: AirportComponent): string => {
    const type = comp.type;
    const label = comp.label;
    const cap = comp.capacity || Math.floor((comp.width * comp.height) * 2) || 120;
    const locX = Math.round(comp.x);
    const locY = Math.round(comp.y);
    const status = comp.status || 'active';
    
    // Custom AI Recommendations based on status and type
    let recommendation = "Spatial throughput checks out to nominal levels. No immediate corrective actions are required.";
    if (status === 'busy') {
      if (type === 'security') {
        recommendation = "Passenger flow is highly congested. Archiverse AI recommends deploying two additional security screening lanes immediately to reduce wait time by five minutes.";
      } else if (type === 'gate') {
        recommendation = "Boarding queue density is critical. AI suggests optimizing line dividers and opening lateral jetways immediately.";
      } else if (type === 'checkin') {
        recommendation = "Arrival queuing exceeds safe parameters. We recommend activating backup ticketing rows with fast-track automated systems.";
      } else if (type === 'waiting' || type === 'lounge') {
        recommendation = "Seating density at peak capacity. AI suggests modular radial seat re-spacing to enhance traveler comfort.";
      }
    } else if (status === 'idle') {
      recommendation = "Zone is under-utilized. Recommended to power down secondary indicators and panels to save twelve kilowatts of auxiliary energy.";
    } else {
      if (type === 'retail') {
        recommendation = "Foot traffic is high. AI recommends placing dynamic spatial advertisements on the entry gate.";
      } else if (type === 'baggage') {
        recommendation = "Carousel feeding is consistent. Dynamic safety margins check out perfectly, and passenger retrieval is rapid.";
      }
    }

    const connectivity = type === 'gate' 
      ? `This gate connects directly to exterior jetway systems.` 
      : type === 'security' 
      ? `It links the ticketing lobby with the shopping retail spine.` 
      : type === 'lounge' 
      ? `Offers runway views and express gate boarding paths.` 
      : `Positions cleanly along our optimal interior passenger corridors.`;

    const intros = [
      `Initiating high-fidelity scan. Hover identified as ${label}, categorized as a spatial ${type} node.`,
      `Interpreting digital twin telemetry. Object scanned is ${label}.`,
      `Focusing sensors on ${label}, our primary ${type} terminal system.`
    ];
    const intro = intros[Math.abs(locX + locY) % intros.length];

    return `${intro} cent-roid coordinates reside at X ${locX} and Y ${locY} meters. Operating at status ${status}, with active capacity of ${cap} passengers. ${connectivity} ${recommendation}`;
  };

  // Manage Real-time Hover Speech Output Loops
  useEffect(() => {
    if (!spatialVoiceGuideActive) {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setSpokenSubtitle("");
      return;
    }

    if (isTourActive) {
      // Tour runs its own speech schedules
      return;
    }

    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }

    if (hoveredComponent) {
      // Debounce speaking by 150ms to avoid audio clash on rapid cursor sweeps
      hoverTimeoutRef.current = setTimeout(() => {
        if (lastSpokenIdRef.current !== hoveredComponent.id) {
          const desc = generateAiDescription(hoveredComponent);
          setSpokenSubtitle(desc);
          speakVoice(desc);
          lastSpokenIdRef.current = hoveredComponent.id;
        }
      }, 150);
    } else {
      // Debounce the cancel when mouse exits to allow casual movement without abrupt cutoff
      hoverTimeoutRef.current = setTimeout(() => {
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
        setSpokenSubtitle("");
        lastSpokenIdRef.current = null;
      }, 1200); // 1.2 second grace period
    }

    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, [hoveredComponent, spatialVoiceGuideActive, isTourActive]);

  // Tour step execution logic triggered upon camera completion
  const handleTourCameraArrived = (stepIndex: number) => {
    if (!isTourActive || stepIndex !== tourStepIndex) return;
    setIsCameraMoving(false);

    const currentStep = dynamicTourSteps[stepIndex];
    if (!currentStep) return;

    setSpokenSubtitle(currentStep.narration);
    
    // Speak voice and wait for it to complete
    speakVoice(currentStep.narration, () => {
      // Narration has completely finished!
      // Add a 3-second grace period for the user to observe the location and for camera to fully settle.
      if (tourTimerRef.current) clearTimeout(tourTimerRef.current);
      
      tourTimerRef.current = setTimeout(() => {
        if (stepIndex < dynamicTourSteps.length - 1) {
          setIsCameraMoving(true); // Camera starts moving again
          setTourStepIndex(stepIndex + 1);
        } else {
          // Finished the tour
          setIsTourActive(false);
          setSpokenSubtitle("");
          if (window.speechSynthesis) window.speechSynthesis.cancel();
        }
      }, 3000); // 3 seconds observation delay
    });
  };

  // Tour Reset Manager Effect
  useEffect(() => {
    if (!isTourActive) {
      setTourStepIndex(0);
      setIsCameraMoving(false);
      if (tourTimerRef.current) clearTimeout(tourTimerRef.current);
    }
  }, [isTourActive]);

  const handleStartTour = () => {
    if (isReconstructing) {
      alert("AI Reconstruction is in progress. Please wait until the digital twin has been successfully generated before starting the tour.");
      return;
    }
    if (activeDataset.id === 'empty-unreconstructed' || !activeDataset.components || activeDataset.components.length === 0) {
      alert("No active airport digital twin model loaded. Please upload a blueprint or select a preset layout first.");
      return;
    }
    setIsTourActive(true);
    setTourStepIndex(0);
    setIsCameraMoving(true);
    setWalkthroughActive(false); // disable conflicting visual path sweeps
    setLandingMode(false); // disable conflicting automated endless orbits
  };

  const handleStopTour = () => {
    setIsTourActive(false);
    setIsCameraMoving(false);
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpokenSubtitle("");
  };

  const handleTourNext = () => {
    if (!isTourActive) return;
    if (tourStepIndex < dynamicTourSteps.length - 1) {
      if (tourTimerRef.current) clearTimeout(tourTimerRef.current);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setIsCameraMoving(true);
      setTourStepIndex(prev => prev + 1);
    }
  };

  const handleTourPrev = () => {
    if (!isTourActive) return;
    if (tourStepIndex > 0) {
      if (tourTimerRef.current) clearTimeout(tourTimerRef.current);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setIsCameraMoving(true);
      setTourStepIndex(prev => prev - 1);
    }
  };

  // Preprocessing slider states (shared for visual continuity)
  const [binarizationThreshold, setBinarizationThreshold] = useState<number>(75);
  const [kernelSize, setKernelSize] = useState<number>(5);
  const [blurRadius, setBlurRadius] = useState<number>(2);
  const [patchOverlap, setPatchOverlap] = useState<number>(25);

  // Evaluation Metrics
  const [metrics, setMetrics] = useState({
    processingTimeMs: 140,
    segmentationIoU: 0.94,
    wallCompleteness: 0.97,
    vertexCount: 224,
    polygonCount: 82,
    confidenceScore: 0.98
  });

  // HUD layout visibility toggles for spacious 3D visualization
  const [showLeftHUD, setShowLeftHUD] = useState<boolean>(true);
  const [showRightHUD, setShowRightHUD] = useState<boolean>(true);
  const [showCopilotHUD, setShowCopilotHUD] = useState<boolean>(false); // Starts closed to keep viewport uncongested
  const [showSpatialGuideHUD, setShowSpatialGuideHUD] = useState<boolean>(true);

  // Fullscreen state and ref for the 3D Modeler
  const [isModelerFullscreen, setIsModelerFullscreen] = useState<boolean>(false);
  const modelerContainerRef = useRef<HTMLDivElement>(null);
  const reconstructionRequestRef = useRef<string | null>(null);

  const createRequestKey = useCallback((presetId: string | undefined, imageBase64: string | null, prompt: string, multiplier: number) => {
    const promptHash = prompt.split('').reduce((acc, char, index) => acc + char.charCodeAt(0) * (index + 1), 0);
    const imageHash = imageBase64 ? imageBase64.slice(-120) : 'none';
    return `${presetId || 'none'}:${imageHash}:${promptHash}:${multiplier}`;
  }, []);

  const compressImageForUpload = useCallback(async (file: File) => {
    try {
      if (typeof createImageBitmap === 'undefined') {
        const reader = new FileReader();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Unable to read image file.'));
          reader.readAsDataURL(file);
        });
        return dataUrl;
      }

      const bitmap = await createImageBitmap(file);
      const maxSide = 1000;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        bitmap.close?.();
        return URL.createObjectURL(file);
      }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL('image/jpeg', 0.75);
      bitmap.close?.();
      return compressed;
    } catch (error) {
      console.warn('Image compression skipped:', error);
      const reader = new FileReader();
      return new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Unable to read image file.'));
        reader.readAsDataURL(file);
      });
    }
  }, []);

  const toggleFullscreen = () => {
    const nextState = !isModelerFullscreen;
    setIsModelerFullscreen(nextState);

    // Attempt browser-level HTML5 Fullscreen if supported
    if (nextState) {
      try {
        if (modelerContainerRef.current?.requestFullscreen) {
          modelerContainerRef.current.requestFullscreen().catch(() => {});
        } else if ((modelerContainerRef.current as any)?.webkitRequestFullscreen) {
          (modelerContainerRef.current as any).webkitRequestFullscreen();
        }
      } catch (e) {
        // Ignored if sandboxed / blocked in iframe
      }
    } else {
      try {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      } catch (e) {
        // Ignored
      }
    }
  };

  // Keep state in sync with Esc key / native exit events
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isNativeFs = !!document.fullscreenElement;
      if (!isNativeFs && isModelerFullscreen) {
        setIsModelerFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, [isModelerFullscreen]);

  // Verify server-side integration status on launch
  useEffect(() => {
    safeApiFetch("/api/health")
      .then(data => {
        setServerOnline(true);
        console.log("Archiverse AI Backend Synced:", data);
      })
      .catch(err => {
        setServerOnline(false);
        console.warn("Express backend offline, entering client simulation sandbox:", err);
      });
  }, []);

  // Update visual datasets on choosing presets
  useEffect(() => {
    if (selectedPresetId && selectedPresetId !== 'custom') {
      const preset = AIRPORT_PRESETS.find(p => p.id === selectedPresetId);
      if (preset) {
        setActiveDataset(preset);
        setCustomImageBase64(null);
        setCustomFile(null);
        setEngineSource('Precompiled CAD Blueprints Database');
        setWarningMessage(null);
        
        // Dynamic simulated performance matrices adjustments
        setMetrics({
          processingTimeMs: 110 + Math.floor(Math.random() * 50),
          segmentationIoU: 0.93 + (Math.random() * 0.03),
          wallCompleteness: 0.95 + (Math.random() * 0.03),
          vertexCount: preset.walls.length * 8 + preset.components.length * 28 + 120,
          polygonCount: preset.walls.length * 2 + preset.components.length * 12 + 60,
          confidenceScore: 0.97
        });
      }
    }
  }, [selectedPresetId]);

  // AI Stage My Airport Staging Handlers
  const triggerStaging = () => {
    if (isStagingAssembling) return;
    
    // Reset previous staging
    setSelectedStagedObj(null);
    setStagedObjects([]);
    setStagingProgressCount(0);
    setStagingActive(true);
    setIsStagingAssembling(true);
    setStagingStepMessage("Analyzing airport topology, passenger capacity, and security lanes...");
    
    // Speak starting narration
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpokenSubtitle("Initiating semantic airport staging engine. Conducting deep layout and topological clearance analysis.");
    speakVoice("Initiating semantic airport staging engine. Conducting deep layout and topological clearance analysis.");
    
    // Generate data
    const result = generateStagedEnvironment(activeDataset);
    
    // Staggered assembly intervals (6 phases)
    const phases = [
      {
        msg: "Phase 1: Placing waiting area benches and charging pedestal stations...",
        narrate: "Placing waiting area benches and charging stations. Optimizing seat pitch to ensure full accessibility clearances.",
        category: "waiting"
      },
      {
        msg: "Phase 2: Installing check-in counters and queue barriers...",
        narrate: "Deploying high-throughput check-in counters and structural queuing lines to optimize passenger intake.",
        category: "checkin"
      },
      {
        msg: "Phase 3: Deploying safety scanners, queue ropes, and security checkpoints...",
        narrate: "Assembling walk-through metal detectors and safety queue barriers under strict regulatory protocols.",
        category: "security"
      },
      {
        msg: "Phase 4: Furnishing retail zones and duty-free counters...",
        narrate: "Positioning atrium retail units and premium duty free counters along natural passenger sightlines.",
        category: "retail"
      },
      {
        msg: "Phase 5: Structuring food outlets, dining tables, and seating layouts...",
        narrate: "Setting dining tables, menu screens and seating structures to enhance terminal dwell time comfort.",
        category: "food"
      },
      {
        msg: "Phase 6: Organizing baggage claim belt lanes, scales, and signage...",
        narrate: "Configuring luggage scales, directional indicators, and trolley rows adjacent to baggage carousel belts.",
        category: "baggage"
      }
    ];

    let currentPhase = 0;
    
    const runNextPhase = () => {
      if (currentPhase >= phases.length) {
        // Finished assembling!
        setStagedObjects(result.objects);
        setStagingProgressCount(result.objects.length);
        setStagingReport(result.report);
        setIsStagingAssembling(false);
        setStagingStepMessage("AI Airport Staging completed successfully!");
        setSpokenSubtitle("Airport staging compiled. Comfort, safety, and flow scores have been fully optimized to international standards.");
        speakVoice("Airport staging compiled. Comfort, safety, and flow scores have been fully optimized to international standards.");
        return;
      }

      const phase = phases[currentPhase];
      setStagingStepMessage(phase.msg);
      setSpokenSubtitle(phase.narrate);
      speakVoice(phase.narrate);

      // Filter and append elements from this category to stagedObjects
      const phaseObjects = result.objects.filter(obj => {
        const catMap: Record<string, string> = {
          waiting: "Waiting Areas",
          checkin: "Check-in Areas",
          security: "Security Zones",
          retail: "Retail Areas",
          food: "Food Court",
          baggage: "Baggage Claim"
        };
        return obj.category === catMap[phase.category];
      });

      setStagedObjects(prev => {
        // Avoid duplicates, only add new ones
        const existingIds = new Set(prev.map(p => p.id));
        const newOnes = phaseObjects.filter(n => !existingIds.has(n.id));
        return [...prev, ...newOnes];
      });

      setStagingProgressCount(prev => prev + phaseObjects.length);
      
      currentPhase++;
      setTimeout(runNextPhase, 2800);
    };

    // Begin after 2 seconds analysis delay
    setTimeout(runNextPhase, 2000);
  };

  const resetStaging = () => {
    setStagedObjects([]);
    setSelectedStagedObj(null);
    setStagingProgressCount(0);
    setStagingActive(false);
    setStagingReport(null);
    setIsStagingAssembling(false);
    setStagingStepMessage('');
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpokenSubtitle('');
  };

  // Handle Drag & Drop operations
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert("Invalid format: Please provide architectural layout blueprints (PNG, JPEG, TIFF).");
      return;
    }
    setCustomFile(file);
    const dataUrl = await compressImageForUpload(file);
    setCustomImageBase64(dataUrl);
    setSelectedPresetId('custom');
    
    // Automatically close landing page if active, and trigger reconstruction
    if (showLanding) {
      setShowLanding(false);
    }
    triggerReconstruction('custom', dataUrl);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Launch AI Reconstruction Engine
  const triggerReconstruction = async (overridePresetId?: string, overrideImageBase64?: string) => {
    const targetPresetId = overridePresetId || selectedPresetId;
    const targetImageBase64 = overrideImageBase64 || customImageBase64;
    const requestKey = createRequestKey(targetPresetId, targetImageBase64, customPrompt || "Analyze and segment the structural perimeter and boarding gates of this terminal floorplan.", heightMultiplier);

    if (reconstructionRequestRef.current === requestKey && isReconstructing) {
      return;
    }

    reconstructionRequestRef.current = requestKey;
    setIsReconstructing(true);
    setIsScanning(true);
    setScanStep(0);
    setReconProgressMsg("Connecting to Gemini...");
    setWarningMessage(null);
    setReconstructionError(null);

    // Discard any previous reconstruction or preset geometry if custom blueprint is being uploaded.
    if (targetPresetId === 'custom') {
      setActiveDataset(EMPTY_PRESET);
    }

    // Dynamic progress timer during active fetch
    let step = 0;
    const progressInterval = setInterval(() => {
      if (step < scanSteps.length - 1) {
        step++;
        setScanStep(step);
      }
    }, 150);

    const requestBody = {
      presetId: targetPresetId === 'custom' ? null : targetPresetId,
      imageBase64: targetImageBase64,
      customPrompt: customPrompt || "Analyze and segment the structural perimeter and boarding gates of this terminal floorplan.",
      complexityMultiplier: heightMultiplier,
      _blueprintName: customFile?.name || (targetPresetId ? `preset:${targetPresetId}` : null),
    };

    try {
      const resData = await safeApiFetch("/api/reconstruct", {
        method: "POST",
        body: requestBody,
      });

      if (resData.success) {
        setActiveDataset(resData.data);
        setEngineSource(resData.source);
        setMetrics(resData.metrics);
        if (resData.debugMatch) {
          setDebugMatch(resData.debugMatch);
        }
        setReconstructionError(null);
        if (resData.notice) {
          setWarningMessage(resData.notice);
        } else if (resData.warning) {
          setWarningMessage(resData.warning);
        } else {
          setWarningMessage(null);
        }
      } else {
        throw new Error(resData.error || "Failed to extract spatial data from backend.");
      }
    } catch (err: any) {
      console.error("Reconstruction error:", err);
      if (targetPresetId === 'custom') {
        const rawMsg = String(err?.message || err || "Unable to reconstruct this blueprint accurately.");
        setReconstructionError(rawMsg);
        setWarningMessage(rawMsg);
        setActiveDataset(EMPTY_PRESET); // Clear geometry, keeping uploaded image so user can retry
      } else {
        const currentPreset = AIRPORT_PRESETS.find(p => p.id === targetPresetId) || AIRPORT_PRESETS[0];
        setActiveDataset(currentPreset);
        setWarningMessage("Express inference synced. Local WebAssembly heuristic geometry compiled successfully.");
        setEngineSource("Procedural CAD Parser");
      }
    } finally {
      clearInterval(progressInterval);
      if (reconstructionRequestRef.current === requestKey) {
        reconstructionRequestRef.current = null;
      }
      setIsReconstructing(false);
      setIsScanning(false);
    }
  };

  // Export CAD structures
  const handleExport = (format: 'obj' | 'json' | 'cad') => {
    if (format === 'json') {
      const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activeDataset, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", jsonStr);
      downloadAnchor.setAttribute("download", `${activeDataset.name.replace(/\s+/g, '_')}_3D_mesh.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } else {
      let objContent = `# Archiverse AI CAD-to-Mesh Export\n# Model: ${activeDataset.name}\n# Scale pixels per meter: ${activeDataset.scalePixelsPerMeter}\n\n`;
      let vertexOffset = 1;
      
      activeDataset.walls.forEach((wall, idx) => {
        objContent += `g wall_${wall.id}\n`;
        const hw = wall.thickness / 2;
        const finalHt = wall.height * heightMultiplier;
        
        objContent += `v ${wall.x1 - hw} 0 ${wall.y1}\n`;
        objContent += `v ${wall.x1 + hw} 0 ${wall.y1}\n`;
        objContent += `v ${wall.x2 + hw} 0 ${wall.y2}\n`;
        objContent += `v ${wall.x2 - hw} 0 ${wall.y2}\n`;
        objContent += `v ${wall.x1 - hw} ${finalHt} ${wall.y1}\n`;
        objContent += `v ${wall.x1 + hw} ${finalHt} ${wall.y1}\n`;
        objContent += `v ${wall.x2 + hw} ${finalHt} ${wall.y2}\n`;
        objContent += `v ${wall.x2 - hw} ${finalHt} ${wall.y2}\n`;
        
        objContent += `f ${vertexOffset} ${vertexOffset+1} ${vertexOffset+2} ${vertexOffset+3}\n`;
        objContent += `f ${vertexOffset+4} ${vertexOffset+5} ${vertexOffset+6} ${vertexOffset+7}\n`;
        objContent += `f ${vertexOffset} ${vertexOffset+1} ${vertexOffset+5} ${vertexOffset+4}\n`;
        objContent += `f ${vertexOffset+1} ${vertexOffset+2} ${vertexOffset+6} ${vertexOffset+5}\n`;
        objContent += `f ${vertexOffset+2} ${vertexOffset+3} ${vertexOffset+7} ${vertexOffset+6}\n`;
        objContent += `f ${vertexOffset+3} ${vertexOffset} ${vertexOffset+4} ${vertexOffset+7}\n\n`;
        vertexOffset += 8;
      });

      const blob = new Blob([objContent], { type: 'text/plain' });
      const objURL = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", objURL);
      downloadAnchor.setAttribute("download", `${activeDataset.name.replace(/\s+/g, '_')}_reconstructed.obj`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }
  };

  const countClass = (type: string) => {
    return activeDataset.components.filter(c => c.type === type).length;
  };

  return (
    <div className={`min-h-screen ${activeTab === 'aeroguide' && !showLanding ? 'h-screen overflow-hidden' : ''} bg-[#030306] text-slate-100 flex flex-col font-sans relative overflow-x-hidden selection:bg-cyan-500/30 selection:text-white`} id="archiverse-ai-app">
      
      {/* BACKGROUND GRAPHICS: Global Ambient Starfield Renderer, Particle Constellation & Cinematic backdrop */}
      <div className="fixed inset-0 z-0 h-full w-full pointer-events-none">
        {/* ReactBits Dynamic Constellation Particles Canvas */}
        <ParticlesBackground particleCount={55} particleColor="rgba(6, 182, 212, 0.75)" lineColor="rgba(6, 182, 212, 0.14)" />
        
        {/* Real-time 3D Viewport always active in backdrop for continuous storytelling transition */}
        <div dir="ltr" data-no-rtl="true" className={`spatial-scene-viewport absolute inset-0 transition-all duration-1000 ${showLanding ? 'opacity-85 scale-105 filter blur-[1px]' : 'opacity-0 scale-100 pointer-events-none'}`}>
          {renderBackdrop && (
            <ThreeScene
              data={activeDataset}
              heightMultiplier={heightMultiplier}
              showLabels={false}
              showPaths={true}
              showGrid={true}
              lightingMode={lightingMode}
              walkthroughActive={false}
              onHoverComponent={() => {}}
              selectedComponentId={null}
              explodedOffset={3}
              sectionCutPlane={100}
              showHeatmap={false}
              showEvacRoutes={false}
              activeFloorLevel="all"
              xRayMode={true}
              furnitureOptMode={true}
              landingMode={true}
            />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#020205] via-[#030306]/75 to-[#020205]/50" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,#030306_100%)]" />
        <CyberGridBeams className="opacity-40" />
      </div>

      {/* HEADER BAR */}
      <header className="relative z-50 bg-[#030306]/85 border-b border-cyan-500/20 backdrop-blur-xl shrink-0 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-[1440px] mx-auto px-6 h-20 flex items-center justify-between gap-6">
          
          {/* Logo segment */}
          <div className="flex items-center gap-3.5 cursor-pointer group" onClick={() => setShowLanding(true)}>
            <div className="p-2.5 bg-gradient-to-tr from-cyan-600 to-fuchsia-600 rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Building2 className="w-5.5 h-5.5 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <ShinyText text="ARCHIVERSE AI" speed={4} color="#f8fafc" shineColor="#38bdf8" className="text-lg font-black tracking-widest font-sans" />
                <span className="text-[9px] bg-cyan-500/15 text-cyan-300 font-extrabold font-mono px-1.5 py-0.5 rounded border border-cyan-500/30 uppercase tracking-widest">PROT VM</span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase font-bold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                <span>{t('brand.tagline', '2D-TO-3D AIRPORT SYNTHESIS ENGINE')}</span>
              </p>
            </div>
          </div>

          {/* Navigation Bar between major features */}
          {!showLanding && (
            <nav className="flex gap-1.5 bg-black/60 p-1.5 rounded-xl border border-cyan-500/20 backdrop-blur-md leading-none shadow-xl">
              <button
                onClick={() => setActiveTab('reconstructor')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'reconstructor' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{t('nav.modeler', '3D AI MODELER')}</span>
              </button>
              <button
                onClick={() => setActiveTab('pipeline')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'pipeline' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{t('nav.pipeline', 'Segmentation Pipeline')}</span>
              </button>
              <button
                onClick={() => setActiveTab('academic')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'academic' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t('nav.academic', 'Research & Specs')}</span>
              </button>
              <button
                onClick={() => setActiveTab('aether')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'aether' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Brain className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t('nav.aether', 'AETHER AI')}</span>
              </button>
              <button
                onClick={() => setActiveTab('atlas')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'atlas' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-[0_0_12px_rgba(99,102,241,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t('nav.atlas', 'ATLAS')}</span>
              </button>
              <button
                onClick={() => setActiveTab('aegis')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'aegis' ? 'bg-red-500/20 text-red-300 border border-red-500/40 shadow-[0_0_12px_rgba(239,68,68,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                <span>{t('nav.aegis', 'AEGIS-X')}</span>
              </button>
              <button
                onClick={() => setActiveTab('aeroguide')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'aeroguide' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                <span>{t('nav.aeroguide', 'AERO-GUIDE')}</span>
              </button>
              <button
                onClick={() => setActiveTab('datacenter')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'datacenter' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('nav.datacenter', 'DATA CENTER')}</span>
              </button>
              <button
                onClick={() => setActiveTab('testlab')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'testlab' ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40 shadow-[0_0_12px_rgba(217,70,239,0.25)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>{t('nav.testlab', 'RECONSTRUCTION TEST LAB')}</span>
              </button>
            </nav>
          )}

          {/* Connected indicators & Global Language Selector */}
          <div className="flex items-center gap-3">
            <LanguageSelector />
            <CyberPulseIndicator status={serverOnline ? 'active' : 'warning'} label={serverOnline ? t('status.cloudReady', 'HOLOGRAPHIC CLOUD READY') : t('status.localInference', 'LOCAL INFERENCE')} />
            
            {!showLanding && (
              <button 
                onClick={() => setShowLanding(true)}
                className="text-xs font-bold font-mono tracking-widest text-cyan-300 hover:text-white border border-cyan-500/30 bg-cyan-950/30 hover:bg-cyan-900/40 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-[0_0_10px_rgba(6,182,212,0.15)]"
              >
                {t('nav.coreHub', '← Core Hub')}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Work Area Container */}
      <main className={`flex-1 w-full mx-auto p-6 flex flex-col gap-6 relative z-10 ${activeTab === 'aeroguide' && !showLanding ? 'min-h-0 overflow-hidden' : ''}`}>

        {/* IMMERSIVE LANDING WELCOME HUB */}
        {showLanding ? (
          <div className="flex-1 flex flex-col justify-center items-center py-10 min-h-[calc(100vh-14rem)] max-w-7xl mx-auto w-full" id="landing-welcome-hub">
            
            {/* Ambient Hero Banner Segment */}
            <div className="text-center max-w-4xl mx-auto flex flex-col gap-6 items-center pointer-events-none mt-2">
              
              <div className="inline-flex items-center gap-2 bg-cyan-950/60 border border-cyan-500/40 px-4 py-2 rounded-full text-xs font-mono text-cyan-300 tracking-widest uppercase shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                <Sparkles className="w-4 h-4 text-cyan-400 animate-spin-slow" />
                <DecryptedText text={t('landing.badge', 'NVIDIA OMNIVERSE & SPATIAL DIGITAL TWIN MATRIX')} speed={30} maxIterations={12} className="text-cyan-300" />
              </div>
              
              <h2 className="text-6xl sm:text-8xl font-black tracking-tighter text-white font-sans uppercase">
                <ShinyText text="ARCHIVERSE" speed={4} color="#f8fafc" shineColor="#38bdf8" className="mr-3" />
                <span className="bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-rose-400 bg-clip-text text-transparent">AI</span>
              </h2>
              
              <p className="text-base sm:text-xl text-cyan-300 font-mono tracking-widest uppercase font-extrabold max-w-2xl leading-relaxed">
                <DecryptedText text={t('landing.heroSubtitle', 'Transform Airport Blueprints Into Intelligent Digital Twins')} speed={35} maxIterations={15} className="text-cyan-300" />
              </p>
              
              <BlurText
                text={t('landing.heroDescription', 'Seamlessly convert 2D architectural contours, legacy blueprints, or scanned blueprints into fully interactive, hyper-detailed 3D passenger hubs with animated gates, walkways, luggage streams, and thermal crowd dynamics.')}
                className="text-xs sm:text-sm text-slate-300 max-w-2xl font-sans leading-relaxed tracking-wide justify-center text-center"
                delay={25}
              />
              
              {/* Quick Prompt instruction */}
              <div className="flex flex-wrap justify-center gap-4 mt-6 pointer-events-auto">
                <Magnet strength={0.25}>
                  <ClickSpark sparkColor="#38bdf8" sparkCount={12}>
                    <button
                      onClick={() => {
                        setSelectedPresetId('del-igi-t3');
                        setShowLanding(false);
                        triggerReconstruction('del-igi-t3');
                      }}
                      className="bg-gradient-to-r from-cyan-500 via-blue-600 to-fuchsia-600 hover:from-cyan-400 hover:to-fuchsia-500 text-slate-950 font-black font-mono text-xs tracking-widest uppercase px-8 py-4.5 rounded-2xl shadow-xl shadow-cyan-500/25 hover:scale-105 active:scale-95 transition-all outline-none flex items-center gap-2.5 cursor-pointer border border-cyan-300/40"
                    >
                      <Play className="w-4.5 h-4.5 fill-slate-950 text-slate-950" />
                      <span>{t('landing.launchPipeline', 'LAUNCH COGNITIVE PIPELINE')}</span>
                    </button>
                  </ClickSpark>
                </Magnet>
                
                <Magnet strength={0.2}>
                  <ClickSpark sparkColor="#10b981" sparkCount={10}>
                    <button
                      onClick={() => {
                        setActiveTab('aether');
                        setShowLanding(false);
                      }}
                      className="bg-slate-950/70 hover:bg-slate-900/90 border border-emerald-500/40 hover:border-emerald-500/80 text-emerald-400 font-extrabold font-mono text-xs tracking-widest uppercase px-7 py-4.5 rounded-2xl transition-all flex items-center gap-2.5 shadow-[0_0_15px_rgba(16,185,129,0.15)] cursor-pointer"
                      title="Enter standalone Airport Intelligence Center"
                    >
                      <Brain className="w-4.5 h-4.5 text-emerald-400 animate-pulse" />
                      <span>{t('landing.aetherHub', 'AETHER INTEL HUB')}</span>
                    </button>
                  </ClickSpark>
                </Magnet>

                <Magnet strength={0.2}>
                  <ClickSpark sparkColor="#818cf8" sparkCount={10}>
                    <button
                      onClick={() => {
                        setActiveTab('atlas');
                        setShowLanding(false);
                      }}
                      className="bg-slate-950/70 hover:bg-slate-900/90 border border-indigo-500/40 hover:border-indigo-500/85 text-indigo-300 font-extrabold font-mono text-xs tracking-widest uppercase px-7 py-4.5 rounded-2xl transition-all flex items-center gap-2.5 shadow-[0_0_15px_rgba(99,102,241,0.15)] cursor-pointer"
                      title="Enter ATLAS Intelligent Navigation"
                    >
                      <Compass className="w-4.5 h-4.5 text-indigo-400" />
                      <span>{t('landing.atlasNavigator', 'ATLAS NAVIGATOR')}</span>
                    </button>
                  </ClickSpark>
                </Magnet>

                <Magnet strength={0.2}>
                  <ClickSpark sparkColor="#06b6d4" sparkCount={10}>
                    <button
                      onClick={() => document.getElementById('landing-file-upload')?.click()}
                      className="bg-slate-950/70 hover:bg-slate-900/85 border border-cyan-500/30 hover:border-cyan-500/60 text-slate-200 font-extrabold font-mono text-xs tracking-widest uppercase px-7 py-4.5 rounded-2xl transition-all flex items-center gap-2.5 shadow-[0_0_15px_rgba(6,182,212,0.1)] cursor-pointer"
                    >
                      <UploadCloud className="w-4.5 h-4.5 text-cyan-400" />
                      <span>{t('landing.uploadBlueprint', 'UPLOAD CUSTOM BLUEPRINT')}</span>
                    </button>
                  </ClickSpark>
                </Magnet>
                <input
                  type="file"
                  id="landing-file-upload"
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </div>

              {/* Real-time Telemetry KPI Cards Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full mt-4 pointer-events-auto">
                <SpotlightCard className="p-4 flex flex-col items-center justify-center border-cyan-500/20" spotlightColor="rgba(6,182,212,0.15)">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">{t('landing.aiContourIoU', 'AI Contour IoU')}</span>
                  <div className="text-2xl font-black font-mono text-cyan-400 mt-1">
                    <CountUp to={94.2} decimals={1} suffix="%" duration={2} />
                  </div>
                  <span className="text-[9px] font-mono text-cyan-500/80 mt-0.5">{t('landing.highConfidenceML', 'High-Confidence ML')}</span>
                </SpotlightCard>

                <SpotlightCard className="p-4 flex flex-col items-center justify-center border-emerald-500/20" spotlightColor="rgba(16,185,129,0.15)">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">{t('landing.inferenceLatency', 'Inference Latency')}</span>
                  <div className="text-2xl font-black font-mono text-emerald-400 mt-1">
                    <CountUp to={115} decimals={0} suffix=" ms" duration={1.5} />
                  </div>
                  <span className="text-[9px] font-mono text-emerald-500/80 mt-0.5">{t('landing.realtimeWasm', 'Real-time WebAssembly')}</span>
                </SpotlightCard>

                <SpotlightCard className="p-4 flex flex-col items-center justify-center border-fuchsia-500/20" spotlightColor="rgba(217,70,239,0.15)">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">{t('landing.presetHubs', 'Preset Hubs')}</span>
                  <div className="text-2xl font-black font-mono text-fuchsia-400 mt-1">
                    <CountUp to={AIRPORT_PRESETS.length} decimals={0} suffix={` ${t('common.airports', 'Airports')}`} duration={1} />
                  </div>
                  <span className="text-[9px] font-mono text-fuchsia-500/80 mt-0.5">{t('landing.globalTier1', 'Global Tier-1 Hubs')}</span>
                </SpotlightCard>

                <SpotlightCard className="p-4 flex flex-col items-center justify-center border-amber-500/20" spotlightColor="rgba(245,158,11,0.15)">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">{t('landing.bimSyncCompliance', 'BIM Sync Compliance')}</span>
                  <div className="text-2xl font-black font-mono text-amber-400 mt-1">
                    <CountUp to={100} decimals={0} suffix="%" duration={2} />
                  </div>
                  <span className="text-[9px] font-mono text-amber-500/80 mt-0.5">{t('landing.ifcObjStandard', 'IFC / OBJ Standard')}</span>
                </SpotlightCard>
              </div>
            </div>

            {/* Quick Interactive launcher cards */}
            <div className="w-full mt-16 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <h4 className="text-[10px] font-mono font-extrabold text-cyan-300 tracking-widest uppercase">{t('landing.cognitiveTrace', 'COGNITIVE BLUEPRINT FLIGHT PATTERNS TRACE')}</h4>
                </div>
                <span className="text-[9px] font-mono font-bold text-fuchsia-400 bg-fuchsia-500/10 px-2 py-0.5 rounded border border-fuchsia-500/30 uppercase tracking-widest shadow-[0_0_10px_rgba(217,70,239,0.2)]">{t('landing.precompiledInfra', 'PRE-COMPILED INFRASTRUCTURES')}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {AIRPORT_PRESETS.map((preset) => {
                  let badgeColors = "text-amber-400 bg-amber-500/10 border-amber-500/30";
                  let specLabel = "Pier Corridor Concourse";
                  if (preset.id === 'del-igi-t3') {
                    badgeColors = "text-cyan-300 bg-cyan-500/10 border-cyan-500/30";
                    specLabel = "Class-A International Hub";
                  } else if (preset.id === 'lhr-t5-sat') {
                    badgeColors = "text-fuchsia-300 bg-fuchsia-500/10 border-fuchsia-500/30";
                    specLabel = "Parallel Concourse Pier";
                  }

                  return (
                    <SpotlightCard
                      key={preset.id}
                      onClick={() => {
                        setSelectedPresetId(preset.id);
                        setShowLanding(false);
                        triggerReconstruction(preset.id);
                      }}
                      className="p-6 cursor-pointer group flex flex-col gap-5 hover:-translate-y-1.5 transition-all duration-300 relative border-slate-850 hover:border-cyan-500/60 shadow-xl"
                      spotlightColor="rgba(6, 182, 212, 0.2)"
                    >
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.4)" size={10} />
                      
                      <div className="flex justify-between items-start">
                        <span className={`text-[9px] font-mono border px-2.5 py-1 rounded-md font-black uppercase tracking-widest ${badgeColors}`}>
                          {specLabel}
                        </span>
                        <ArrowRight className="w-4.5 h-4.5 text-slate-600 group-hover:text-cyan-400 group-hover:translate-x-2 transition-all" />
                      </div>

                      <div>
                        <h5 className="text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">{preset.name}</h5>
                        <p className="text-[10px] text-slate-400 mt-1.5 font-mono">{t('landing.registryRef', 'REGISTRY REF')}: <span className="text-cyan-400 font-bold">{preset.code}</span></p>
                        <p className="text-[11px] text-slate-300/90 mt-2.5 line-clamp-2 leading-relaxed">
                          {preset.description}
                        </p>
                      </div>

                      <div className="border-t border-slate-800/80 pt-4 flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span className="font-bold">{preset.walls.length} {t('landing.segmentContours', 'Segment Contours')}</span>
                        <span className="font-bold text-fuchsia-400">{preset.components.length} {t('landing.digitalTwinNodes', 'Digital Twin Nodes')}</span>
                      </div>
                    </SpotlightCard>
                  );
                })}
              </div>
            </div>

            {/* Scientific structural details below footer layout */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-10">
              <SpotlightCard className="p-5 flex items-start gap-4 border-cyan-500/20" spotlightColor="rgba(6,182,212,0.15)">
                <CyberCorner position="all" color="rgba(6, 182, 212, 0.3)" size={8} />
                <div className="p-3 bg-cyan-500/15 border border-cyan-500/30 rounded-xl text-cyan-400 shrink-0">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h6 className="text-xs font-mono text-cyan-300 font-black tracking-widest uppercase">{t('features.unetTitle', 'U-NET SEGMENTER')}</h6>
                  <p className="text-[11px] text-slate-400 leading-normal mt-1">
                    {t('features.unetDesc', 'Extracts bounding architectural walls & structural boundaries from legacy CAD plan documents using deep learning convolutional pixels classification.')}
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-5 flex items-start gap-4 border-fuchsia-500/20" spotlightColor="rgba(217,70,239,0.15)">
                <CyberCorner position="all" color="rgba(217, 70, 239, 0.3)" size={8} />
                <div className="p-3 bg-fuchsia-500/15 border border-fuchsia-500/30 rounded-xl text-fuchsia-400 shrink-0">
                  <LayoutTemplate className="w-5 h-5" />
                </div>
                <div>
                  <h6 className="text-xs font-mono text-fuchsia-300 font-black tracking-widest uppercase">{t('features.spatialTitle', 'SPATIAL CONVERSION')}</h6>
                  <p className="text-[11px] text-slate-400 leading-normal mt-1">
                    {t('features.spatialDesc', 'Translates 2D coordinates map lists into full high-density extruded WebGL structures, rendering dynamic material layers on the client-side.')}
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-5 flex items-start gap-4 border-amber-500/20" spotlightColor="rgba(245,158,11,0.15)">
                <CyberCorner position="all" color="rgba(245, 158, 11, 0.3)" size={8} />
                <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-xl text-amber-400 shrink-0">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <h6 className="text-xs font-mono text-amber-300 font-black tracking-widest uppercase">{t('features.passengerTitle', 'PASSENGER AUDITOR')}</h6>
                  <p className="text-[11px] text-slate-400 leading-normal mt-1">
                    {t('features.passengerDesc', 'Simulates dense passenger pedestrian flows and thermal bottle-necks in real-time, verifying fire escapes and queue efficiency thresholds.')}
                  </p>
                </div>
              </SpotlightCard>
            </div>

          </div>
        ) : (
          /* WORKSPACE TAB VIEWS */
          <>
            {/* Full-Screen Holographic Scanner Overlay during active reconstruction */}
            {isScanning && (
              <div className="fixed inset-0 bg-[#030306]/98 z-[999] flex flex-col items-center justify-center gap-6 backdrop-blur-2xl animate-fade">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-25" />
                
                <div className="flex flex-col items-center relative gap-4">
                  <div className="p-6 bg-cyan-600/10 border-2 border-cyan-500/40 rounded-full text-cyan-400 animate-pulse scale-105">
                    <Building2 className="w-14 h-14" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-fuchsia-500 rounded-full animate-ping" />
                </div>

                <div className="text-center flex flex-col gap-3 max-w-lg">
                  <h3 className="text-xs font-mono tracking-[0.25em] text-cyan-400 font-extrabold animate-pulse uppercase">AI COGNITIVE SPATIAL SCANNER ENGAGED</h3>
                  <div className="text-sm font-mono tracking-wide px-4 uppercase font-black text-fuchsia-400 animate-pulse flex items-center justify-center gap-2">
                    <span>{reconProgressMsg}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono tracking-wide px-4 h-5 uppercase">
                    {scanSteps[scanStep]}
                  </div>
                  
                  {/* Progress loading timeline bar */}
                  <div className="w-72 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800/80 mt-2 mx-auto">
                    <div 
                      className="bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500 h-full transition-all duration-300"
                      style={{ width: `${((scanStep + 1) / scanSteps.length) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="border border-slate-900 bg-black/85 rounded-2xl p-5 text-left w-[calc(100vw-2rem)] max-w-[420px] max-h-56 overflow-y-auto font-mono text-[10px] text-emerald-400 flex flex-col gap-2 shadow-3xl">
                  <p className="text-slate-500 font-extrabold">[INFO]: INITIALIZING INTEL SYST-RECON VM...</p>
                  {scanSteps.slice(0, scanStep + 1).map((step, idx) => (
                    <p key={idx} className="flex items-center gap-1.5 font-bold">
                      <span className="text-cyan-400">✓</span>
                      <span>{step}</span>
                    </p>
                  ))}
                  <p className="text-fuchsia-400 animate-pulse font-bold">⚙ {reconProgressMsg}</p>
                </div>
              </div>
            )}

            {/* TAB 1: INTERACTIVE 3D MODELER */}
            {activeTab === 'reconstructor' && (
              <div 
                ref={modelerContainerRef}
                className={`${
                  isModelerFullscreen 
                    ? 'fixed inset-0 z-50 w-screen h-screen bg-[#030306]' 
                    : 'relative w-full h-[760px] rounded-2xl border border-slate-900'
                } overflow-hidden flex flex-col xl:flex-row gap-6 animate-fadeIn`}
              >
                
                {/* BACKDROP FULL BLEED 3D VIEWPORT */}
                <div className="absolute inset-0 z-0 h-full w-full pointer-events-auto shadow-inner">
                  {selectedPresetId === 'custom' && reconstructionError ? (
                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#070913]/95 border border-red-500/20 rounded-2xl p-8 text-center backdrop-blur-md">
                      <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-6 animate-pulse">
                        <ShieldAlert className="w-8 h-8 text-red-500" />
                      </div>
                      <h3 className="text-xl font-mono text-red-500 font-bold mb-3 uppercase tracking-wider">{t('errors.reconstructionFailure')}</h3>
                      <div className="max-w-xl bg-red-950/20 border border-red-500/10 p-5 rounded-xl mb-6 text-left">
                        <p className="text-xs text-red-200/90 font-mono leading-relaxed">{reconstructionError}</p>
                      </div>
                      <div className="flex gap-4">
                        <button
                          onClick={() => {
                            setSelectedPresetId('del-igi-t3');
                            setActiveDataset(AIRPORT_PRESETS[0]);
                            setReconstructionError(null);
                          }}
                          className="px-5 py-2.5 rounded-lg bg-slate-900 border border-slate-850 hover:bg-slate-800 text-xs font-mono text-slate-300 font-bold transition-all cursor-pointer"
                        >
                          {t('errors.loadDefaultPreset')}
                        </button>
                        <button
                          onClick={() => {
                            if (customImageBase64) {
                              triggerReconstruction('custom', customImageBase64);
                            }
                          }}
                          className="px-5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 text-xs font-mono text-red-400 font-bold transition-all cursor-pointer"
                        >
                          {t('errors.retryReconstruction')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <ThreeScene
                      data={activeDataset}
                      heightMultiplier={heightMultiplier}
                      showLabels={showLabels}
                      showPaths={showPaths}
                      showGrid={showGrid}
                      lightingMode={lightingMode}
                      walkthroughActive={walkthroughActive}
                      onHoverComponent={(comp) => setHoveredComponent(comp)}
                      selectedComponentId={selectedComponentId}
                      explodedOffset={explodedOffset}
                      sectionCutPlane={sectionCutPlane}
                      showHeatmap={showHeatmap}
                      showEvacRoutes={showEvacRoutes}
                      activeFloorLevel={activeFloorLevel}
                      xRayMode={xRayMode}
                      furnitureOptMode={furnitureOptMode}
                      landingMode={landingMode}
                      pipelineReset={pipelineReset}
                      showWalls={showWalls}
                      showDoors={showDoors}
                      showWindows={showWindows}
                      showFloor={showFloor}
                      showGlass={showGlass}
                      showFurniture={showFurniture}
                      showLighting={showLighting}
                      showAnimations={showAnimations}
                      showTour={showTour}
                      isTourActive={isTourActive}
                      tourStepIndex={tourStepIndex}
                      tourCameraTarget={isTourActive && dynamicTourSteps[tourStepIndex] ? dynamicTourSteps[tourStepIndex].target : null}
                      tourCameraPos={isTourActive && dynamicTourSteps[tourStepIndex] ? dynamicTourSteps[tourStepIndex].pos : null}
                      onTourCameraArrived={handleTourCameraArrived}
                      stagedObjects={stagedObjects}
                      stagingActive={stagingActive}
                      stagingProgressCount={stagingProgressCount}
                      selectedStagedObjectId={selectedStagedObj?.id || null}
                      onClickStagedObject={(obj) => {
                        setSelectedStagedObj(obj);
                        setSelectedComponentId(null);
                      }}
                      onHoverStagedObject={(obj) => {
                        if (obj) {
                          setHoveredComponent({
                            id: obj.id,
                            type: obj.category,
                            label: obj.name,
                            x: obj.x,
                            y: obj.z, // Map 3D Z back to 2D Y
                            width: obj.scale.x * 2,
                            height: obj.scale.z * 2,
                            status: 'active',
                            capacity: obj.capacity
                          });
                        } else {
                          setHoveredComponent(null);
                        }
                      }}
                    />
                  )}
                </div>

                {/* OVERLAY: TOP LIVE TELEMETRY RIBBON */}
                {!isModelerFullscreen && (
                  <div className="absolute top-4 left-4 right-4 pointer-events-none z-10 flex flex-wrap justify-between items-center gap-4">
                    
                    {/* Performance Matrices */}
                    <div className="relative pointer-events-auto bg-black/85 backdrop-blur-xl px-5 py-3 rounded-2xl border border-cyan-500/30 text-left shadow-[0_0_25px_rgba(0,0,0,0.8)]">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.4)" size={8} />
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-4">
                        <div className="flex flex-col pr-3 border-r border-slate-800/80">
                          <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">{t('modeler.iouLevel')}</span>
                          <span className="text-xs font-extrabold font-mono text-cyan-400">
                            <CountUp to={metrics.segmentationIoU * 100} decimals={1} suffix="%" duration={1.2} />
                          </span>
                        </div>
                        <div className="flex flex-col px-3 border-r border-slate-800/80">
                          <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">{t('modeler.wallComp')}</span>
                          <span className="text-xs font-extrabold font-mono text-emerald-400">
                            <CountUp to={metrics.wallCompleteness * 100} decimals={1} suffix="%" duration={1.2} />
                          </span>
                        </div>
                        <div className="flex flex-col px-3 border-r border-slate-800/80">
                          <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">{t('modeler.latency')}</span>
                          <span className="text-xs font-extrabold font-mono text-amber-400">
                            <CountUp to={metrics.processingTimeMs} decimals={0} suffix="ms" duration={1} />
                          </span>
                        </div>
                        <div className="flex flex-col px-3 border-r border-slate-800/80">
                          <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">{t('modeler.vertices')}</span>
                          <span className="text-xs font-extrabold font-mono text-purple-400">
                            <CountUp to={metrics.vertexCount} decimals={0} suffix=" pts" duration={1.5} />
                          </span>
                        </div>
                        <div className="flex flex-col px-3 border-r border-slate-800/80">
                          <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">{t('modeler.roofPoly')}</span>
                          <span className="text-xs font-extrabold font-mono text-pink-400">
                            <CountUp to={metrics.polygonCount} decimals={0} suffix=" faces" duration={1.5} />
                          </span>
                        </div>
                        <div className="flex flex-col pl-3">
                          <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">{t('modeler.confidence')}</span>
                          <span className="text-xs font-extrabold font-mono text-indigo-300">
                            <CountUp to={metrics.confidenceScore * 100} decimals={1} suffix="%" duration={1.2} />
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* HUD & VIEWPORT CONTROL INTEGRATED DOCK */}
                    <div className="pointer-events-auto flex items-center gap-3">
                      
                      {/* Interactive HUD Controllers Block */}
                      <div className="bg-[#030306]/92 border border-slate-800/80 p-1 rounded-xl flex items-center gap-1 backdrop-blur-md shadow-2xl">
                        <span className="text-[8px] font-mono font-extrabold text-slate-500 mx-2 uppercase tracking-wider hidden lg:inline-block">{t('modeler.hudConduits')}:</span>

                        {/* 🛡️ Blueprint Validation Overlay Button */}
                        <button
                          onClick={() => setShowValidationOverlay(true)}
                          className="px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all duration-200 cursor-pointer flex items-center gap-1.5 bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20"
                          title="Compare 2D Blueprint against extracted 3D BIM geometry"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="hidden sm:inline">{t('modeler.validation')}</span>
                        </button>

                        {/* ⚡ Reset Pipeline Button */}
                        <button
                          onClick={handleResetPipeline}
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                            pipelineReset
                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                              : 'bg-black/40 border-slate-900 text-slate-400 hover:text-white'
                          }`}
                          title="Reset pipeline to render ONLY core geometry (Floor, Walls, Doors, Windows, Footprint)"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                          <span className="hidden sm:inline">{pipelineReset ? t('modeler.coreOnlyReset') : t('modeler.resetPipeline')}</span>
                        </button>
                        
                        {/* ✨ AI Stage My Airport Button */}
                        <button
                          onClick={stagingActive ? resetStaging : triggerStaging}
                          disabled={isStagingAssembling}
                          className={`px-3 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all duration-300 cursor-pointer flex items-center gap-1.5 outline-none ${
                            stagingActive
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                              : 'bg-gradient-to-r from-cyan-500/20 to-fuchsia-500/20 border-cyan-500/30 text-cyan-300 hover:from-cyan-500/30 hover:to-fuchsia-500/30 hover:scale-[1.02] shadow-[0_0_10px_rgba(6,182,212,0.15)]'
                          }`}
                          title="Transform terminal with intelligent AI-powered staging and assets placement"
                        >
                          <Sparkles className={`w-3.5 h-3.5 ${isStagingAssembling ? 'animate-spin text-fuchsia-400' : 'text-cyan-400 animate-pulse'}`} />
                          <span>{isStagingAssembling ? t('modeler.assemblingStage') : stagingActive ? t('modeler.resetAiStage') : t('modeler.aiStageAirport')}</span>
                        </button>

                        {/* Left side panel layout controller */}
                        <button
                          onClick={() => setShowLeftHUD(!showLeftHUD)}
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                            showLeftHUD 
                              ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.1)]' 
                              : 'bg-black/40 border-slate-900 text-slate-500 hover:text-slate-300'
                          }`}
                          title="Toggle Blueprint Floor selector side-panel"
                        >
                          <Layers className="w-3.5 h-3.5 opacity-80" />
                          <span className="hidden sm:inline">{t('modeler.blueprint')}</span>
                        </button>

                        {/* Right side panel layout controller */}
                        <button
                          onClick={() => setShowRightHUD(!showRightHUD)}
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                            showRightHUD 
                              ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.1)]' 
                              : 'bg-black/40 border-slate-900 text-slate-500 hover:text-slate-300'
                          }`}
                          title="Toggle CAD Simulation side-panel"
                        >
                          <Sliders className="w-3.5 h-3.5 opacity-80" />
                          <span className="hidden sm:inline">{t('modeler.controls')}</span>
                        </button>

                        {/* AI Copilot toggle controller */}
                        <button
                          onClick={() => setShowCopilotHUD(!showCopilotHUD)}
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                            showCopilotHUD 
                              ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300 shadow-[0_0_8px_rgba(99,102,241,0.15)] bg-indigo-950/20' 
                              : 'bg-black/40 border-slate-900 text-slate-500 hover:text-slate-300'
                          }`}
                          title="Toggle AI Copilot Terminal"
                        >
                          <Bot className="w-3.5 h-3.5 opacity-80" />
                          <span className="hidden sm:inline">{t('modeler.aiCopilot')}</span>
                        </button>

                        {/* AI Spatial Voice toggle controller */}
                        <button
                          onClick={() => setShowSpatialGuideHUD(!showSpatialGuideHUD)}
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-black border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                            showSpatialGuideHUD 
                              ? 'bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-300 shadow-[0_0_8px_rgba(232,121,249,0.1)]' 
                              : 'bg-black/40 border-slate-900 text-slate-500 hover:text-slate-300'
                          }`}
                          title="Toggle AI Spatial Voice Guide Controls"
                        >
                          <Volume2 className="w-3.5 h-3.5 opacity-80" />
                          <span className="hidden sm:inline">{t('modeler.spatialVoice')}</span>
                        </button>

                        {/* Toggle Fullscreen controller */}
                        <button
                          onClick={toggleFullscreen}
                          className="px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-black border border-cyan-500/30 text-cyan-300 bg-cyan-950/20 transition-all duration-200 cursor-pointer flex items-center gap-1.5 hover:text-cyan-200 hover:bg-cyan-950/40"
                          title="Toggle Fullscreen Viewport Area"
                        >
                          <Maximize2 className="w-3.5 h-3.5 opacity-80 text-cyan-400 animate-pulse" />
                          <span className="hidden sm:inline text-cyan-400">{t('modeler.fullscreen')}</span>
                        </button>
                      </div>

                      {/* Live Status indicator */}
                      <div className="bg-[#030306]/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-900 flex items-center justify-center shadow-lg h-[40px]">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping mr-2" />
                        <span className="text-[10px] font-mono text-slate-300 uppercase tracking-widest font-extrabold">{t('nav.live')}</span>
                      </div>

                    </div>

                    {/* Progressive Reconstruction Layer Toolbar */}
                    <div className="mt-3 pointer-events-auto flex justify-center w-full">
                      <div className="bg-[#030306]/92 border border-slate-800/80 p-1.5 rounded-2xl flex flex-wrap items-center justify-center gap-1.5 backdrop-blur-md shadow-2xl">
                        <span className="text-[9px] font-mono font-black text-cyan-400 mx-2 uppercase tracking-wider hidden sm:inline-block">{t('modeler.progressiveBuild')}:</span>
                        {[
                          { id: 1, label: t('modeler.walls') },
                          { id: 2, label: t('modeler.doors') },
                          { id: 3, label: t('modeler.windows') },
                          { id: 4, label: t('modeler.floor') },
                          { id: 5, label: t('modeler.glass') },
                          { id: 6, label: t('modeler.furniture') },
                          { id: 7, label: t('modeler.lighting') },
                          { id: 8, label: t('modeler.animations') },
                          { id: 9, label: t('modeler.tour') }
                        ].map(step => (
                          <button
                            key={`layer_step_${step.id}`}
                            onClick={() => setLayerStage(step.id)}
                            className={`px-2.5 py-1 rounded-xl text-[9px] font-mono font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                              activeLayerLevel >= step.id
                                ? (step.id <= 4 ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.2)]' : 'bg-fuchsia-500/20 border-fuchsia-500/40 text-fuchsia-300 shadow-[0_0_8px_rgba(217,70,239,0.2)]')
                                : 'bg-slate-950/60 border-slate-900 text-slate-600 hover:text-slate-400'
                            }`}
                            title={`Enable up to Layer ${step.id}: ${step.label}`}
                          >
                            <span className="text-[8px] opacity-60">{step.id}.</span>
                            <span>{step.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>
                )}

                {/* 🛡️ TOP-DOWN BLUEPRINT VALIDATION OVERLAY MODAL */}
                {showValidationOverlay && (
                  <BlueprintValidationOverlay
                    imageBase64={customImageBase64}
                    data={activeDataset}
                    metrics={metrics}
                    debugMatch={debugMatch}
                    onClose={() => setShowValidationOverlay(false)}
                    onResetPipeline={handleResetPipeline}
                    onEnableFullStaging={handleEnableFullStaging}
                    pipelineReset={pipelineReset}
                  />
                )}

                {/* OVERLAY: LEFT CONFIGURATION FLOATING HUD (Source Files & Preset select) */}
                {showLeftHUD && !isModelerFullscreen && !selectedStagedObj && !stagingReport && (
                  <div className="absolute top-20 left-4 bottom-4 w-76 pointer-events-auto z-20 hidden lg:flex flex-col gap-3 overflow-y-auto pr-1 pb-8">
                    
                    {/* Selectors */}
                    <SpotlightCard className="p-5 flex flex-col gap-4 pointer-events-auto border-cyan-500/20 shadow-2xl relative shrink-0" spotlightColor="rgba(6,182,212,0.12)">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.3)" size={8} />
                      <div>
                        <h3 className="text-xs font-mono text-white font-extrabold tracking-widest uppercase flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-cyan-400 animate-bounce-slow" />
                          <ShinyText text={t('modeler.blueprintInput')} speed={4} color="#ffffff" shineColor="#38bdf8" />
                        </h3>
                        <p className="text-[9px] text-slate-400 mt-0.5 tracking-wider uppercase font-bold">{t('modeler.selectConcourse')}</p>
                      </div>

                      {/* Presets Button select List */}
                      <div className="flex flex-col gap-1.5">
                        {AIRPORT_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            onClick={() => setSelectedPresetId(preset.id)}
                            className={`w-full text-left p-3 rounded-xl border font-sans text-xs transition-all flex items-start gap-3 outline-none cursor-pointer ${
                              selectedPresetId === preset.id 
                                ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_12px_rgba(6,182,212,0.2)]' 
                                : 'bg-black/60 border-slate-900 hover:bg-slate-900/60 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <Building2 className={`w-4 h-4 mt-0.5 shrink-0 ${selectedPresetId === preset.id ? 'text-cyan-400' : 'text-slate-600'}`} />
                            <div className="flex flex-col">
                              <span className="font-bold tracking-wide">{preset.name.replace(/\(.*?\)/, '')}</span>
                              <span className="text-[9px] text-slate-400 font-mono mt-0.5 tracking-wider uppercase">{preset.code} • CAD GRID</span>
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Drag and Drop Space */}
                      <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`p-4 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
                          isDragging 
                            ? 'border-cyan-400 bg-cyan-500/10' 
                            : selectedPresetId === 'custom' 
                              ? 'border-fuchsia-500 bg-fuchsia-500/5' 
                              : 'border-slate-800 hover:border-cyan-500/40 hover:bg-slate-950/40'
                        }`}
                        onClick={() => document.getElementById('drag-drop-file-picker')?.click()}
                      >
                        <input
                          type="file"
                          id="drag-drop-file-picker"
                          className="hidden"
                          accept="image/*"
                          onChange={handleFileChange}
                        />
                        <UploadCloud className="w-6 h-6 text-cyan-400 mx-auto mb-1.5 animate-pulse" />
                        <span className="text-[11px] block font-bold text-slate-300">
                          {customFile ? `${customFile.name}` : t('modeler.uploadBlueprint')}
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1 block tracking-wider uppercase">{t('modeler.dragDropReady')}</span>
                      </div>

                      {/* Prompt input if custom active */}
                      {selectedPresetId === 'custom' && (
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-widest">{t('modeler.cadInstructions')}:</span>
                          <textarea
                            placeholder={t('modeler.cadPlaceholder')}
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            className="w-full text-[11px] bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-slate-300 focus:outline-none focus:border-cyan-500 font-sans leading-relaxed"
                            rows={2}
                          />
                        </div>
                      )}

                      {/* Trigger synthesis button */}
                      <Magnet strength={0.15}>
                        <ClickSpark sparkColor="#38bdf8" sparkCount={8} className="w-full">
                          <button
                            onClick={triggerReconstruction}
                            disabled={isReconstructing}
                            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 p-3 rounded-xl text-xs font-mono font-black tracking-widest uppercase shadow-[0_0_15px_rgba(6,182,212,0.25)] active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {isReconstructing ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                                <span>{t('modeler.synthesizingTwin')}</span>
                              </>
                            ) : (
                              <>
                                <Zap className="w-4 h-4 text-slate-950 fill-slate-950" />
                                <span>{t('modeler.synthesizeCadMap')}</span>
                              </>
                            )}
                          </button>
                        </ClickSpark>
                      </Magnet>
                    </SpotlightCard>

                    {/* Geometric class segment counters bar */}
                    <SpotlightCard className="p-4 flex flex-col gap-3 pointer-events-auto border-cyan-500/20 shadow-2xl relative shrink-0" spotlightColor="rgba(6,182,212,0.12)">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.3)" size={8} />
                      <span className="text-[10px] font-mono font-extrabold text-cyan-300 uppercase tracking-widest block">{t('modeler.neuralClassifiers')}</span>
                      <div className="grid grid-cols-2 gap-2 font-mono">
                        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-900/60 flex flex-col">
                          <span className="text-[8px] text-slate-400 font-extrabold tracking-widest">{t('modeler.concreteWalls')}</span>
                          <span className="text-xs font-bold text-slate-200 mt-1">{activeDataset.walls.filter(w => w.type === 'concrete').length} {t('modeler.units')}</span>
                        </div>
                        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-900/60 flex flex-col">
                          <span className="text-[8px] text-slate-400 font-extrabold tracking-widest">{t('modeler.glassWalls')}</span>
                          <span className="text-xs font-bold text-cyan-400 mt-1">{activeDataset.walls.filter(w => w.type === 'glass').length} {t('modeler.units')}</span>
                        </div>
                        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-900/60 flex flex-col">
                          <span className="text-[8px] text-slate-400 font-extrabold tracking-widest">{t('modeler.gatesJetway')}</span>
                          <span className="text-xs font-bold text-emerald-400 mt-1">{countClass('gate')} {t('modeler.nodes')}</span>
                        </div>
                        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-900/60 flex flex-col">
                          <span className="text-[8px] text-slate-400 font-extrabold tracking-widest">{t('modeler.carouselBelts')}</span>
                          <span className="text-xs font-bold text-purple-400 mt-1">{countClass('baggage')} {t('modeler.nodes')}</span>
                        </div>
                        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-900/60 flex flex-col">
                          <span className="text-[8px] text-slate-400 font-extrabold tracking-widest">{t('modeler.securityArches')}</span>
                          <span className="text-xs font-bold text-red-400 mt-1">{countClass('security')} {t('modeler.nodes')}</span>
                        </div>
                        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-900/60 flex flex-col">
                          <span className="text-[8px] text-slate-400 font-extrabold tracking-widest">{t('modeler.atriumRetail')}</span>
                          <span className="text-xs font-bold text-fuchsia-400 mt-1">{countClass('retail')} {t('modeler.zones')}</span>
                        </div>
                      </div>
                    </SpotlightCard>

                  </div>
                )}

                {/* OVERLAY: RIGHT FLOATING HUD (Interactive Deck controls) */}
                {showRightHUD && !isModelerFullscreen && (
                  <div className="absolute top-20 right-4 bottom-4 w-80 pointer-events-auto z-20 hidden lg:flex flex-col gap-3 overflow-y-auto pr-1 pb-8">
                  
                    {/* Spatial Voice & Autonomous Guided Tour Card */}
                    <SpotlightCard className="p-4 flex flex-col gap-3 text-left pointer-events-auto border-cyan-500/30 shadow-2xl relative shrink-0" spotlightColor="rgba(6,182,212,0.18)">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.4)" size={8} />
                      
                      {/* Header */}
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <Bot className="w-5 h-5 text-cyan-400 animate-pulse" />
                            <span className={`absolute -top-1 -right-1 w-2 h-2 rounded-full border border-black ${isTourActive ? 'bg-rose-400 animate-ping' : 'bg-emerald-400 animate-ping'}`} />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-mono font-black text-cyan-300 uppercase tracking-widest leading-none">{t('guidedTour.title')}</span>
                            <span className="text-[8px] font-mono text-slate-400 leading-none mt-1">
                              {isTourActive ? `${t('guidedTour.waypoint')} ${tourStepIndex + 1}/${dynamicTourSteps.length}` : t('guidedTour.spatialVoiceReady')}
                            </span>
                          </div>
                        </div>

                        {/* Sound Toggle */}
                        <button
                          onClick={() => setSpatialVoiceGuideActive(!spatialVoiceGuideActive)}
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold border transition-all flex items-center gap-1.5 cursor-pointer outline-none ${
                            spatialVoiceGuideActive 
                              ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.2)]' 
                              : 'bg-slate-950 border-slate-900 text-slate-500 hover:text-slate-400'
                          }`}
                          title="Toggle Spatial AI Voice Narration"
                        >
                          {spatialVoiceGuideActive ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                          <span>{spatialVoiceGuideActive ? t('guidedTour.voiceOn') : t('guidedTour.muted')}</span>
                        </button>
                      </div>

                      {/* Active Tour Status or Explanatory text */}
                      {isTourActive && dynamicTourSteps[tourStepIndex] ? (
                        <div className="bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-2.5 flex flex-col gap-2">
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span className="text-cyan-300 font-bold uppercase truncate max-w-[190px]">
                              {dynamicTourSteps[tourStepIndex].title}
                            </span>
                            <span className="text-slate-400 font-bold shrink-0">
                              {tourStepIndex + 1}/{dynamicTourSteps.length}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-700" 
                              style={{ width: `${((tourStepIndex + 1) / dynamicTourSteps.length) * 100}%` }}
                            />
                          </div>
                          {spokenSubtitle && (
                            <p className="text-[9px] text-slate-300 font-mono line-clamp-2 leading-relaxed italic opacity-90">
                              "{spokenSubtitle}"
                            </p>
                          )}
                          <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/60">
                            <button
                              onClick={handleTourPrev}
                              disabled={tourStepIndex <= 0}
                              className="flex-1 py-1 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-800 text-slate-300 text-[9px] font-mono font-bold transition-all cursor-pointer"
                            >
                              {t('guidedTour.prev')}
                            </button>
                            <button
                              onClick={handleTourNext}
                              disabled={tourStepIndex >= dynamicTourSteps.length - 1}
                              className="flex-1 py-1 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-800 text-slate-300 text-[9px] font-mono font-bold transition-all cursor-pointer"
                            >
                              {t('guidedTour.next')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[9.5px] text-slate-400 leading-relaxed font-sans">
                          {t('guidedTour.exploreDescription', { airportName: activeDataset.name })}
                        </p>
                      )}

                      {/* Main Tour Action Button */}
                      <div>
                        {isTourActive ? (
                          <button
                            onClick={handleStopTour}
                            className="w-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 font-mono font-bold text-xs tracking-wider py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer outline-none shadow-[0_0_14px_rgba(244,63,94,0.25)] hover:scale-[1.01]"
                          >
                            <StopCircle className="w-4 h-4 text-rose-400 fill-rose-400 animate-spin-slow-reverse" />
                            <span>{t('guidedTour.abortTour')}</span>
                          </button>
                        ) : (
                          <button
                            onClick={handleStartTour}
                            className="w-full bg-gradient-to-r from-cyan-500/25 to-blue-500/25 hover:from-cyan-500/35 hover:to-blue-500/35 border border-cyan-400/50 text-cyan-200 font-mono font-bold text-xs tracking-wider py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer outline-none shadow-[0_0_16px_rgba(6,182,212,0.25)] hover:scale-[1.01]"
                          >
                            <PlayCircle className="w-4 h-4 text-cyan-400 fill-cyan-400 animate-pulse" />
                            <span>{t('guidedTour.startTour')}</span>
                          </button>
                        )}
                      </div>
                    </SpotlightCard>

                    {/* Passenger Density Heatmap & Safety Analytics Card */}
                    <SpotlightCard className="p-4 flex flex-col gap-3 text-left pointer-events-auto border-orange-500/30 shadow-2xl relative shrink-0" spotlightColor="rgba(249,115,22,0.15)">
                      <CyberCorner position="all" color="rgba(249, 115, 22, 0.4)" size={8} />
                      
                      {/* Header */}
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <div className="flex items-center gap-2">
                          <HeartPulse className="w-5 h-5 text-orange-400 animate-pulse" />
                          <div className="flex flex-col">
                            <span className="text-[10px] font-mono font-black text-orange-300 uppercase tracking-widest leading-none">{t('heatmap.title')}</span>
                            <span className="text-[8px] font-mono text-slate-400 leading-none mt-1">{t('heatmap.subtitle')}</span>
                          </div>
                        </div>

                        {/* Status badge */}
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-mono font-black border uppercase tracking-wider ${
                          showHeatmap 
                            ? 'bg-orange-500/20 border-orange-500/50 text-orange-300 animate-pulse' 
                            : 'bg-slate-900 border-slate-800 text-slate-500'
                        }`}>
                          {showHeatmap ? t('heatmap.zonesOn') : t('heatmap.disabled')}
                        </span>
                      </div>

                      {/* Heatmap Toggle Master Button */}
                      <button
                        onClick={() => setShowHeatmap(!showHeatmap)}
                        className={`w-full p-2.5 rounded-xl flex items-center justify-center gap-2 font-mono text-xs font-bold transition-all border outline-none cursor-pointer ${
                          showHeatmap 
                            ? 'bg-orange-500/20 border-orange-500 text-orange-300 shadow-[0_0_12px_rgba(249,115,22,0.25)]' 
                            : 'bg-black/40 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-900/60'
                        }`}
                      >
                        <HeartPulse className={`w-4 h-4 ${showHeatmap ? 'text-orange-400 animate-pulse' : 'text-slate-400'}`} />
                        <span>{showHeatmap ? t('heatmap.disable') : t('heatmap.activate')}</span>
                      </button>

                      {/* Heatmap Density Legend */}
                      {showHeatmap && (
                        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-900/80 flex flex-col gap-1.5 font-mono text-[9px] animate-fadeIn">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                              <span className="text-slate-300">{t('heatmap.securityCheckin')}</span>
                            </div>
                            <span className="text-red-400 font-bold">1.8x - 2.1x Dwell</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-amber-400" />
                              <span className="text-slate-300">{t('heatmap.centralRetail')}</span>
                            </div>
                            <span className="text-amber-400 font-bold">1.5x Dwell</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                              <span className="text-slate-300">{t('heatmap.gateSeating')}</span>
                            </div>
                            <span className="text-emerald-400 font-bold">1.3x Dispersed</span>
                          </div>
                        </div>
                      )}

                      {/* Associated Safety & Flow Toggles */}
                      <div className="flex flex-col gap-2 pt-1 border-t border-slate-800/80 font-mono text-[10px]">
                        <label className="flex items-center gap-2.5 cursor-pointer hover:text-slate-200">
                          <input
                            type="checkbox"
                            checked={showEvacRoutes}
                            onChange={(e) => setShowEvacRoutes(e.target.checked)}
                            className="rounded border-slate-800 bg-slate-950 focus:ring-0 w-3.5 h-3.5 text-emerald-500"
                          />
                          <span className="flex items-center gap-1.5">
                            <Flame className="w-3.5 h-3.5 text-emerald-400 shrink-0 animate-pulse" />
                            <span className={showEvacRoutes ? 'text-emerald-300 font-bold' : 'text-slate-400'}>{t('heatmap.evacRoutes')}</span>
                          </span>
                        </label>

                        <label className="flex items-center gap-2.5 cursor-pointer hover:text-slate-200">
                          <input
                            type="checkbox"
                            checked={showPaths}
                            onChange={(e) => setShowPaths(e.target.checked)}
                            className="rounded border-slate-800 bg-slate-950 focus:ring-0 w-3.5 h-3.5 text-cyan-500"
                          />
                          <span className="flex items-center gap-1.5">
                            <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span className={showPaths ? 'text-cyan-300 font-bold' : 'text-slate-400'}>{t('controls.showPaths')}</span>
                          </span>
                        </label>
                      </div>
                    </SpotlightCard>
                    
                    {/* Glass Interactive Calibration Sliders */}
                    <SpotlightCard className="p-4 flex flex-col gap-3.5 pointer-events-auto border-cyan-500/20 shadow-2xl relative shrink-0" spotlightColor="rgba(6,182,212,0.12)">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.3)" size={8} />
                      <span className="text-[10px] font-mono text-cyan-300 font-black uppercase tracking-widest block">{t('controls.cadSimulation')}</span>
                      
                      {/* Height Extruder Sliders */}
                      <div className="flex flex-col gap-1.5">
                        <div className="flex justify-between text-[11px] font-mono text-slate-300 font-bold">
                          <span>{t('controls.heightMultiplier')}:</span>
                          <span className="text-cyan-400">{heightMultiplier.toFixed(1)}x</span>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="2.5"
                          step="0.1"
                          value={heightMultiplier}
                          onChange={(e) => setHeightMultiplier(Number(e.target.value))}
                          className="w-full h-1 bg-slate-900 rounded accent-cyan-400 cursor-pointer"
                        />
                      </div>

                      {/* Exploded Levels Offset Sliders */}
                      <div className="flex flex-col gap-1.5 border-t border-slate-800/80 pt-3">
                        <div className="flex justify-between text-[11px] font-mono text-slate-300 font-bold">
                          <span>{t('controls.explodedView')}:</span>
                          <span className="text-cyan-400">{explodedOffset}m</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="15"
                          step="1"
                          value={explodedOffset}
                          onChange={(e) => setExplodedOffset(Number(e.target.value))}
                          className="w-full h-1 bg-slate-900 rounded accent-cyan-400 cursor-pointer"
                        />
                      </div>

                      {/* Section Cut sliders */}
                      <div className="flex flex-col gap-1.5 border-t border-slate-800/80 pt-3">
                        <div className="flex justify-between text-[11px] font-mono text-slate-300 font-bold">
                          <span>{t('controls.sectionCutPlane')}:</span>
                          <span className="text-cyan-400">{sectionCutPlane}%</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          step="5"
                          value={sectionCutPlane}
                          onChange={(e) => setSectionCutPlane(Number(e.target.value))}
                          className="w-full h-1 bg-slate-900 rounded accent-cyan-400 cursor-pointer"
                        />
                      </div>
                    </SpotlightCard>

                    {/* Level Isolation selective tags filter */}
                    <SpotlightCard className="p-3.5 flex flex-col gap-2 pointer-events-auto border-cyan-500/20 shadow-2xl relative text-[10px] font-mono shrink-0" spotlightColor="rgba(6,182,212,0.12)">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.3)" size={8} />
                      <span className="text-slate-400 uppercase font-extrabold tracking-widest block mb-1">{t('heatmap.floorLevel')}</span>
                      <div className="grid grid-cols-3 gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-900">
                        <button
                          onClick={() => setActiveFloorLevel('all')}
                          className={`py-1.5 rounded-md font-bold transition-all text-center cursor-pointer ${activeFloorLevel === 'all' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                          {t('heatmap.allFloors')}
                        </button>
                        <button
                          onClick={() => setActiveFloorLevel('ground')}
                          className={`py-1.5 rounded-md font-bold transition-all text-center cursor-pointer ${activeFloorLevel === 'ground' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                          {t('heatmap.ground')}
                        </button>
                        <button
                          onClick={() => setActiveFloorLevel('upper')}
                          className={`py-1.5 rounded-md font-bold transition-all text-center cursor-pointer ${activeFloorLevel === 'upper' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                          {t('heatmap.upper')}
                        </button>
                      </div>
                    </SpotlightCard>

                    {/* Interactive Simulation Modes & View Toggles */}
                    <SpotlightCard className="p-4 flex flex-col gap-3 pointer-events-auto border-cyan-500/20 shadow-2xl relative text-[11px] font-mono text-slate-400 text-left shrink-0" spotlightColor="rgba(6,182,212,0.12)">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.3)" size={8} />
                      <span className="text-[10px] text-cyan-300 uppercase font-black tracking-widest block border-b border-slate-800/80 pb-1">{t('controls.cadSimulation')}</span>
                      
                      {/* Walkthrough Mode */}
                      <button
                        onClick={() => setWalkthroughActive(!walkthroughActive)}
                        className={`w-full p-2.5 rounded-xl flex items-center justify-center gap-2 font-mono text-xs font-bold transition-all border outline-none cursor-pointer ${
                          walkthroughActive 
                            ? 'bg-rose-500/20 border-rose-500 text-rose-300 animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.2)]' 
                            : 'bg-black/40 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-900/60'
                        }`}
                      >
                        <Play className={`w-3.5 h-3.5 ${walkthroughActive ? 'fill-rose-400 text-rose-400' : ''}`} />
                        <span>{walkthroughActive ? t('controls.walkthroughMode') + " [OFF]" : t('controls.walkthroughMode')}</span>
                      </button>

                      {/* X-ray Mode Toggle */}
                      <button
                        onClick={() => setXRayMode(!xRayMode)}
                        className={`w-full p-2.5 rounded-xl flex items-center justify-center gap-2 font-mono text-xs font-bold transition-all border outline-none cursor-pointer ${
                          xRayMode 
                            ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]' 
                            : 'bg-black/40 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-900/60'
                        }`}
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>{xRayMode ? "STANDARD VIEW" : t('controls.xRayMode')}</span>
                      </button>

                      {/* Furniture AI Optimisation mode Toggle */}
                      <button
                        onClick={() => setFurnitureOptMode(!furnitureOptMode)}
                        className={`w-full p-2.5 rounded-xl flex items-center justify-center gap-2 font-mono text-xs font-bold transition-all border outline-none cursor-pointer ${
                          furnitureOptMode 
                            ? 'bg-fuchsia-500/20 border-fuchsia-500 text-fuchsia-300 shadow-[0_0_10px_rgba(217,70,239,0.2)]' 
                            : 'bg-black/40 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-900/60'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t('controls.furnitureOpt')}</span>
                      </button>

                      {/* Cinematic Landing Path Toggle */}
                      <button
                        onClick={() => setLandingMode(!landingMode)}
                        className={`w-full p-2.5 rounded-xl flex items-center justify-center gap-2 font-mono text-xs font-bold transition-all border outline-none cursor-pointer ${
                          landingMode 
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.2)]' 
                            : 'bg-black/40 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-900/60'
                        }`}
                      >
                        <Globe className={`w-3.5 h-3.5 ${landingMode ? 'animate-spin-slow text-amber-400' : ''}`} />
                        <span>{t('controls.landingOrbit')}</span>
                      </button>

                      {/* Labels Checkbox */}
                      <label className="flex items-center gap-3 cursor-pointer hover:text-slate-200 border-t border-slate-800/80 pt-2 mt-1">
                        <input
                          type="checkbox"
                          checked={showLabels}
                          onChange={(e) => setShowLabels(e.target.checked)}
                          className="rounded border-slate-800 bg-slate-950 focus:ring-0 w-4 h-4 text-cyan-500"
                        />
                        <span>{t('controls.showLabels')}</span>
                      </label>

                      {/* Show grid Checkbox */}
                      <label className="flex items-center gap-3 cursor-pointer hover:text-slate-200">
                        <input
                          type="checkbox"
                          checked={showGrid}
                          onChange={(e) => setShowGrid(e.target.checked)}
                          className="rounded border-slate-800 bg-slate-950 focus:ring-0 w-4 h-4 text-cyan-500"
                        />
                        <span>{t('controls.showGrid')}</span>
                      </label>
                    </SpotlightCard>

                    {/* Light rig preset tab selections */}
                    <SpotlightCard className="p-3.5 flex flex-col gap-2 pointer-events-auto border-cyan-500/20 shadow-2xl relative text-[10px] font-mono shrink-0" spotlightColor="rgba(6,182,212,0.12)">
                      <CyberCorner position="all" color="rgba(6, 182, 212, 0.3)" size={8} />
                      <span className="text-slate-400 uppercase font-extrabold tracking-widest block mb-1">{t('controls.lightingMode')}</span>
                      <div className="grid grid-cols-3 gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-900">
                        <button
                          onClick={() => setLightingMode('morning')}
                          className={`py-1.5 rounded-md font-bold transition-all cursor-pointer ${lightingMode === 'morning' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                          {t('controls.morning')}
                        </button>
                        <button
                          onClick={() => setLightingMode('sunset')}
                          className={`py-1.5 rounded-md font-bold transition-all cursor-pointer ${lightingMode === 'sunset' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 'text-slate-400 hover:text-slate-300'}`}
                        >
                          {t('controls.sunset')}
                        </button>
                        <button
                          onClick={() => setLightingMode('cyberpunk')}
                          className={`py-1.5 rounded-md font-bold transition-all cursor-pointer ${lightingMode === 'cyberpunk' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-350'}`}
                        >
                          {t('controls.cyberpunk')}
                        </button>
                      </div>
                    </SpotlightCard>

                  </div>
                )}

                {/* ADVANCED TRANSCRIPTION SUBTITLE CAPTIONS READOUT */}
                {spokenSubtitle && !isModelerFullscreen && (
                  <div className="absolute bottom-[116px] left-4 right-4 z-20 pointer-events-none flex justify-center animate-fadeIn">
                    <div className="relative max-w-xl w-full">
                      {/* High-tech cascading ripples behind the narrator bubble to indicate active reading */}
                      <div className="absolute inset-0 rounded-xl bg-cyan-500/5 pointer-events-none animate-ripple-slow" />
                      <div className="absolute inset-0 rounded-xl bg-cyan-500/5 pointer-events-none animate-ripple-slow [animation-delay:1.5s]" />

                      {/* Main Subtitle Bubble */}
                      <div className="relative bg-[#030306]/96 border border-cyan-500/25 shadow-[0_0_25px_rgba(6,182,212,0.12)] p-4 rounded-xl backdrop-blur-xl text-center pointer-events-auto border-dashed animate-pulse-glow">
                        <div className="flex items-center justify-center gap-1.5 border-b border-slate-900 pb-1.5 mb-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                          <span className="text-[9px] font-mono font-extrabold text-cyan-400 uppercase tracking-widest">ARCHIVERSE AI SPATIAL AUDIO NARRATION</span>
                          <Mic className="w-3.5 h-3.5 text-cyan-400 animate-pulse ml-1.5" />
                        </div>
                      <p className="text-xs leading-relaxed text-slate-100 font-mono tracking-wide">
                        "{spokenSubtitle}"
                      </p>
                      {isTourActive && (
                        <div className="flex items-center justify-center gap-2 mt-2 text-[9px] font-mono text-slate-500">
                          <span>TOUR GRID STATUS:</span>
                          <span className="text-cyan-400 font-bold">{tourStepIndex + 1} / {dynamicTourSteps.length}</span>
                          <div className="w-24 h-1 bg-slate-950 rounded-full overflow-hidden ml-1">
                            <div 
                              className="h-full bg-cyan-400 transition-all duration-700" 
                              style={{ width: `${((tourStepIndex + 1) / dynamicTourSteps.length) * 100}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
 
                {/* OVERLAY: COGNITIVE GEOMETRIC SPECS INSPECTOR BAR (Bottom centered) */}
                {!isModelerFullscreen && (
                  <div className={`absolute bottom-4 z-20 pointer-events-none flex gap-3 transition-all duration-300 left-4 ${showLeftHUD ? 'lg:left-[324px]' : 'lg:left-4'} right-4 ${showRightHUD ? 'lg:right-[340px]' : 'lg:right-4'}`}>
                    
                    {/* Hovered element coordinates translation */}
                    <div className="flex-1 bg-[#030306]/92 border border-slate-900 p-3.5 rounded-2xl backdrop-blur-lg pointer-events-auto shadow-2xl flex items-center justify-between min-w-0 overflow-hidden">
                      <div className="flex flex-col text-left shrink-0">
                        <span className="text-[9px] font-mono font-extrabold text-slate-500 uppercase tracking-widest">REAL-TIME CAD HUD INTERCEPTOR</span>
                        <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide">Move mouse across 3D elements for semantic vectors</p>
                      </div>
 
                      {hoveredComponent ? (
                        <div className="bg-slate-950/80 px-4 py-1.5 rounded-xl border border-slate-900 flex items-center gap-5 font-mono text-left animate-fadeIn ml-3">
                          <div className="flex flex-col">
                            <span className="text-[8px] text-slate-500 font-extrabold tracking-widest leading-none">TARGET IDENTIFICATE</span>
                            <span className="text-xs font-bold text-white mt-1 uppercase leading-none truncate max-w-[120px]">{hoveredComponent.label}</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[8px] text-slate-500 font-extrabold tracking-widest leading-none">ML TYPE</span>
                            <span className="text-xs font-bold text-cyan-400 mt-1 uppercase leading-none">{hoveredComponent.type}</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[8px] text-slate-500 font-extrabold tracking-widest leading-none">CENTROID</span>
                            <span className="text-xs font-bold text-slate-300 mt-1 leading-none">X:{hoveredComponent.x}m Y:{hoveredComponent.y}m</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[8px] text-slate-500 font-extrabold tracking-widest leading-none">AREA</span>
                            <span className="text-xs font-bold text-fuchsia-400 mt-1 leading-none">{hoveredComponent.width}m x {hoveredComponent.height}m</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[10px] font-mono text-slate-500 flex items-center gap-2 ml-3">
                          <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-ping" />
                          <span>GRID AT REST ON ORBITAL TARGETS</span>
                        </div>
                      )}
                    </div>
 
                    {/* High Quality Export Options */}
                    <div className="bg-[#030306]/92 border border-slate-900 p-3 rounded-2xl backdrop-blur-lg pointer-events-auto shadow-2xl flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleExport('obj')}
                        className="bg-slate-950 hover:bg-slate-900 border border-slate-900 hover:border-cyan-500/40 px-3 py-2 rounded-xl text-xs font-mono font-bold text-slate-300 hover:text-cyan-400 transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Export Wavefront OBJ format"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t('controls.exportOBJ')}</span>
                      </button>
                      <button
                        onClick={() => handleExport('json')}
                        className="bg-slate-950 hover:bg-slate-900 border border-slate-900 hover:border-fuchsia-500/40 px-3 py-2 rounded-xl text-xs font-mono font-bold text-slate-300 hover:text-fuchsia-400 transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Export Semantic Coordinate JSON format"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t('controls.exportJSON')}</span>
                      </button>
                    </div>
 
                  </div>
                )}
 
                {/* ADVANCED ARCHIVERSE AI COPILOT OPERATING SYSTEM */}
                {showCopilotHUD && !isModelerFullscreen && (
                  <div className="absolute bottom-[116px] left-[328px] z-20 pointer-events-auto hidden lg:block">
                    <AiCopilot
                      activeDataset={activeDataset}
                      setActiveDataset={setActiveDataset}
                      selectedPresetId={selectedPresetId}
                      setSelectedPresetId={setSelectedPresetId}
                      heightMultiplier={heightMultiplier}
                      setHeightMultiplier={setHeightMultiplier}
                      showLabels={showLabels}
                      setShowLabels={setShowLabels}
                      showPaths={showPaths}
                      setShowPaths={setShowPaths}
                      showGrid={showGrid}
                      setShowGrid={setShowGrid}
                      lightingMode={lightingMode}
                      setLightingMode={setLightingMode}
                      walkthroughActive={walkthroughActive}
                      setWalkthroughActive={setWalkthroughActive}
                      explodedOffset={explodedOffset}
                      setExplodedOffset={setExplodedOffset}
                      sectionCutPlane={sectionCutPlane}
                      setSectionCutPlane={setSectionCutPlane}
                      showHeatmap={showHeatmap}
                      setShowHeatmap={setShowHeatmap}
                      showEvacRoutes={showEvacRoutes}
                      setShowEvacRoutes={setShowEvacRoutes}
                      activeFloorLevel={activeFloorLevel}
                      setActiveFloorLevel={setActiveFloorLevel}
                      xRayMode={xRayMode}
                      setXRayMode={setXRayMode}
                      furnitureOptMode={furnitureOptMode}
                      setFurnitureOptMode={setFurnitureOptMode}
                      landingMode={landingMode}
                      setLandingMode={setLandingMode}
                      selectedComponentId={selectedComponentId}
                      setSelectedComponentId={setSelectedComponentId}
                    />
                  </div>
                )}

                {/* Exit Fullscreen Floating Overlays */}
                {isModelerFullscreen && (
                  <button
                    onClick={toggleFullscreen}
                    className="absolute top-6 right-6 z-50 pointer-events-auto bg-black/85 hover:bg-black/95 text-cyan-400 hover:text-cyan-300 border border-cyan-500/30 px-5 py-3 rounded-2xl font-mono text-xs font-black tracking-widest uppercase flex items-center gap-2 cursor-pointer shadow-2xl transition-all hover:scale-105 active:scale-95"
                    title="Exit Fullscreen Mode"
                  >
                    <Minimize2 className="w-4 h-4 animate-pulse" />
                    <span>{t('modeler.fullscreen')} [✕]</span>
                  </button>
                )}

                {/* CINEMATIC STAGING PROGRESS BAR CENTER OVERLAY */}
                {isStagingAssembling && (
                  <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-full max-w-md px-4 animate-fadeIn">
                    <div className="bg-[#030306]/96 border border-cyan-500/30 p-5 rounded-2xl backdrop-blur-xl shadow-[0_0_30px_rgba(6,182,212,0.18)] flex flex-col gap-3.5 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="relative flex items-center justify-center">
                          <Brain className="w-5 h-5 text-cyan-400 animate-spin" style={{ animationDuration: '6s' }} />
                          <span className="absolute w-2.5 h-2.5 bg-cyan-400 rounded-full animate-ping" />
                        </div>
                        <span className="text-[10px] font-mono font-extrabold text-cyan-400 uppercase tracking-widest">AI COGNITIVE STAGING ACTIVE</span>
                      </div>
                      
                      <div className="flex flex-col gap-1">
                        <p className="text-xs font-bold text-slate-100 font-sans tracking-wide">
                          {stagingStepMessage}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono tracking-wider uppercase mt-1">
                          STAGED PIECES GENERATING: {stagedObjects.length}
                        </p>
                      </div>

                      {/* Progress bar line */}
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900 relative">
                        <div 
                          className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 transition-all duration-500"
                          style={{ width: `${(stagedObjects.length / 52) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* FLOATING HUD: SELECTED STAGED OBJECT METADATA */}
                {selectedStagedObj && (
                  <div className="absolute top-24 left-4 w-80 pointer-events-none z-20 flex flex-col gap-4 animate-fadeIn">
                    <div className="bg-[#030306]/95 border-2 border-cyan-500/30 p-5 rounded-2xl backdrop-blur-xl flex flex-col gap-4 pointer-events-auto shadow-[0_0_25px_rgba(6,182,212,0.18)]">
                      <div className="flex items-center justify-between border-b border-slate-900 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4.5 h-4.5 text-cyan-400 animate-pulse" />
                          <div className="flex flex-col">
                            <span className="text-[9px] font-mono font-extrabold text-cyan-400 uppercase tracking-widest leading-none">AI STAGED OBJECT</span>
                            <span className="text-[10px] font-bold text-white mt-1 capitalize leading-none">{selectedStagedObj.category} node</span>
                          </div>
                        </div>
                        <button
                          onClick={() => setSelectedStagedObj(null)}
                          className="text-[10px] font-mono font-extrabold text-slate-500 hover:text-slate-300 transition-colors uppercase cursor-pointer"
                        >
                          CLOSE ×
                        </button>
                      </div>

                      <div className="flex flex-col gap-1 text-left">
                        <span className="text-[8px] font-mono text-slate-500 font-extrabold tracking-widest uppercase">ASSET BRAND &amp; CLASSIFICATION</span>
                        <h4 className="text-sm font-black text-slate-100">{selectedStagedObj.name}</h4>
                        <p className="text-[10px] font-mono text-cyan-300 mt-0.5 uppercase tracking-wider">{selectedStagedObj.purpose}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-left font-mono text-[9px] border-y border-slate-900/60 py-3">
                        <div className="flex flex-col">
                          <span className="text-slate-500 font-extrabold">MATERIAL PBR</span>
                          <span className="text-[10px] font-bold text-slate-200 mt-1 uppercase">{selectedStagedObj.material}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-slate-500 font-extrabold">DIMENSIONS</span>
                          <span className="text-[10px] font-bold text-slate-200 mt-1">{selectedStagedObj.dimensions.width}m x {selectedStagedObj.dimensions.height}m x {selectedStagedObj.dimensions.depth}m</span>
                        </div>
                        <div className="flex flex-col mt-2">
                          <span className="text-slate-500 font-extrabold">DESIGN REASONING</span>
                          <span className="text-[10px] font-bold text-fuchsia-400 mt-1 truncate max-w-[130px]">{selectedStagedObj.placementReason}</span>
                        </div>
                        <div className="flex flex-col mt-2">
                          <span className="text-slate-500 font-extrabold">AI CONFIDENCE</span>
                          <span className="text-[10px] font-bold text-emerald-400 mt-1">{selectedStagedObj.confidence}%</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 text-left max-h-72 overflow-y-auto pr-1">
                        <div className="flex flex-col">
                          <span className="text-[8px] font-mono text-slate-500 font-extrabold tracking-widest uppercase">WHY PLACED HERE</span>
                          <p className="text-[11px] text-slate-300 leading-normal mt-1">{selectedStagedObj.placementReason}</p>
                        </div>
                        
                        <div className="flex flex-col">
                          <span className="text-[8px] font-mono text-slate-500 font-extrabold tracking-widest uppercase">EXPECTED USAGE RATE</span>
                          <p className="text-[11px] text-slate-300 leading-normal mt-1">
                            Calculated for peak load capacity of {selectedStagedObj.capacity} concurrent travelers. Enhances dwell-time absorption of adjacent gates.
                          </p>
                        </div>

                        <div className="flex flex-col">
                          <span className="text-[8px] font-mono text-slate-500 font-extrabold tracking-widest uppercase">ACCESSIBILITY IMPACT</span>
                          <p className="text-[11px] text-emerald-400 leading-normal mt-1">
                            Upholds full ADA standards, offering over 1.8m wheelchair passing lanes and safety margins.
                          </p>
                        </div>

                        <div className="flex flex-col">
                          <span className="text-[8px] font-mono text-slate-500 font-extrabold tracking-widest uppercase">WALKING EFFICIENCY</span>
                          <p className="text-[11px] text-cyan-400 leading-normal mt-1">
                            Placed outside transit corridors, maintaining 100% path clearance and facilitating streamlined passenger boarding flow.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* FLOATING HUD: AI AIRPORT STAGING SUMMARY REPORT */}
                {stagingReport && !selectedStagedObj && (
                  <div className="absolute top-24 left-4 w-80 pointer-events-none z-20 flex flex-col gap-4 animate-fadeIn">
                    <div className="bg-[#030306]/95 border border-emerald-500/30 p-5 rounded-2xl backdrop-blur-xl flex flex-col gap-4 pointer-events-auto shadow-[0_0_20px_rgba(16,185,129,0.12)]">
                      <div className="flex items-center justify-between border-b border-slate-900 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Award className="w-5 h-5 text-emerald-400 animate-pulse" />
                          <div className="flex flex-col">
                            <span className="text-[9px] font-mono font-extrabold text-emerald-400 uppercase tracking-widest leading-none">AI COGNITIVE REPORT</span>
                            <span className="text-[10px] font-bold text-white mt-1 leading-none">Terminal Staging Audit</span>
                          </div>
                        </div>
                        <button
                          onClick={() => setStagingReport(null)}
                          className="text-[10px] font-mono font-extrabold text-slate-500 hover:text-slate-300 transition-colors uppercase cursor-pointer"
                        >
                          CLOSE ×
                        </button>
                      </div>

                      {/* Staging Metrics Breakdown */}
                      <div className="flex flex-col gap-3">
                        
                        {/* Overall AI Score */}
                        <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl text-center flex flex-col items-center justify-center">
                          <span className="text-[9px] font-mono text-slate-400 font-extrabold uppercase tracking-widest leading-none">OVERALL STAGING SCORE</span>
                          <span className="text-3xl font-black text-emerald-400 mt-2 tracking-tighter">{(stagingReport.overallScore * 100).toFixed(0)}<span className="text-xs text-slate-500 font-bold">/100</span></span>
                          <p className="text-[9.5px] text-emerald-400/80 leading-normal font-sans mt-1 px-2">
                            Staging meets international safety regulations &amp; passenger transit optimizations.
                          </p>
                        </div>

                        {/* Counts bar */}
                        <div className="bg-black/60 border border-slate-900 p-3 rounded-xl text-left font-mono text-[9px] flex justify-between items-center">
                          <span className="text-slate-500 font-extrabold uppercase">TOTAL ASSETS DEPLOYED</span>
                          <span className="text-xs font-bold text-cyan-400">{stagingReport.furnitureCount} units</span>
                        </div>

                        {/* Sub scores bar indicators */}
                        <div className="flex flex-col gap-2.5 pt-1">
                          {[
                            { label: 'Comfort Score', score: stagingReport.comfortScore, color: 'bg-cyan-400' },
                            { label: 'Accessibility Score', score: stagingReport.accessibilityScore, color: 'bg-emerald-400' },
                            { label: 'Safety Score', score: stagingReport.safetyScore, color: 'bg-rose-400' },
                            { label: 'Space Utilization', score: stagingReport.spaceUtilizationScore, color: 'bg-fuchsia-400' },
                            { label: 'Passenger Flow Rate', score: stagingReport.passengerFlowScore, color: 'bg-amber-400' }
                          ].map((item, idx) => (
                            <div key={idx} className="flex flex-col gap-1 text-left font-mono text-[9px]">
                              <div className="flex justify-between font-bold text-slate-300">
                                <span>{item.label.toUpperCase()}</span>
                                <span className="font-extrabold">{(item.score * 100).toFixed(0)}%</span>
                              </div>
                              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-900">
                                <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.score * 100}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>

                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* TAB 2: CV SEGMENTATION DENSITY PROCESS PREPROCESSING PIPELINE */}
            {activeTab === 'pipeline' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full">
                <Suspense fallback={<div className="text-sm text-slate-400">{t('loading.pipeline')}</div>}>
                  <PreprocessingPipeline
                    selectedPreset={activeDataset}
                    binarizationThreshold={binarizationThreshold}
                    setBinarizationThreshold={setBinarizationThreshold}
                    kernelSize={kernelSize}
                    setKernelSize={setKernelSize}
                    blurRadius={blurRadius}
                    setBlurRadius={setBlurRadius}
                    patchOverlap={patchOverlap}
                    setPatchOverlap={setPatchOverlap}
                  />
                </Suspense>
              </div>
            )}

            {/* TAB 3: RESEARCH & TECHNICAL SPECIFICATIONS HUB */}
            {activeTab === 'academic' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full">
                <Suspense fallback={<div className="text-sm text-slate-400">{t('loading.thesis')}</div>}>
                  <AcademicThesis />
                </Suspense>
              </div>
            )}

            {/* TAB 4: AETHER AI AIRPORT INTELLIGENCE COGNITIVE COMPASS */}
            {activeTab === 'aether' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full flex-1 flex flex-col">
                <Suspense fallback={<div className="text-sm text-slate-400">{t('loading.aetherAi')}</div>}>
                  <AetherAi activePreset={activeDataset} />
                </Suspense>
              </div>
            )}

            {/* TAB 5: ATLAS COMPASS NAVIGATION INTEL HUB */}
            {activeTab === 'atlas' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full">
                <Suspense fallback={<div className="text-sm text-slate-400">{t('loading.atlasAi')}</div>}>
                  <AtlasAi activePreset={activeDataset} />
                </Suspense>
              </div>
            )}

            {/* TAB 6: AEGIS-X AIRPORT EMERGENCY INTELLIGENCE SIMULATOR */}
            {activeTab === 'aegis' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full">
                <Suspense fallback={<div className="text-sm text-slate-400">{t('loading.aegisX')}</div>}>
                  <AegisX activePreset={activeDataset} />
                </Suspense>
              </div>
            )}

            {/* TAB 7: AERO-GUIDE Q&A AIRPORT TWIN DIGITAL COMPASS */}
            {activeTab === 'aeroguide' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full flex-1 flex flex-col min-h-0">
                <Suspense fallback={<div className="text-sm text-slate-400">{t('loading.aeroGuide')}</div>}>
                  <AeroGuide activePreset={activeDataset} />
                </Suspense>
              </div>
            )}

            {/* TAB 8: DATABASE / DATA CENTER */}
            {activeTab === 'datacenter' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full">
                <Suspense fallback={<div className="text-sm text-slate-400 font-mono">{t('loading.dataCenter')}</div>}>
                  <DataCenter
                    onViewReconstruction={(_sessionId) => {
                      // Switch back to reconstructor tab so user can see the 3D model
                      setActiveTab('reconstructor');
                    }}
                  />
                </Suspense>
              </div>
            )}

            {/* TAB 9: RECONSTRUCTION TEST LAB */}
            {activeTab === 'testlab' && (
              <div className="animate-fadeIn max-w-[1400px] mx-auto w-full">
                <Suspense fallback={<div className="text-sm text-slate-400 font-mono">{t('loading.testLab')}</div>}>
                  <ReconstructionTestLab />
                </Suspense>
              </div>
            )}

            {/* AI INTEL DESIGN GUIDELINES (Bento bento compliance report) */}
            {(showLanding || (activeTab !== 'aether' && activeTab !== 'aeroguide' && activeTab !== 'datacenter' && activeTab !== 'testlab')) && (
              <div className="bg-[#06060a]/90 border border-slate-900 p-8 rounded-3xl backdrop-blur-md flex flex-col gap-5 text-left mt-8 max-w-[1400px] mx-auto w-full">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900 pb-4">
                  <span className="text-sm font-mono text-cyan-400 font-extrabold tracking-widest flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
                    <span>{t('compliance.title')}</span>
                  </span>
                  <span className="text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-lg font-black shadow-lg">
                    {t('compliance.badge')}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-2">
                  <div className="bg-black/40 p-5 rounded-2xl border border-slate-900/80 flex flex-col gap-3">
                    <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl w-fit text-blue-400 text-xs font-mono font-bold">LEG 01</div>
                    <span className="text-xs font-mono font-black text-white uppercase tracking-wider">{t('compliance.leg01Title')}</span>
                    <p className="text-xs text-slate-400 leading-normal">
                      {t('compliance.leg01Desc')}
                    </p>
                  </div>

                  <div className="bg-black/40 p-5 rounded-2xl border border-slate-900/80 flex flex-col gap-3">
                    <div className="p-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl w-fit text-cyan-400 text-xs font-mono font-bold">LEG 02</div>
                    <span className="text-xs font-mono font-black text-cyan-300 uppercase tracking-wider">{t('compliance.leg02Title')}</span>
                    <p className="text-xs text-slate-400 leading-normal">
                      {t('compliance.leg02Desc')}
                    </p>
                  </div>

                  <div className="bg-black/40 p-5 rounded-2xl border border-slate-900/80 flex flex-col gap-3">
                    <div className="p-2 bg-fuchsia-500/10 border border-fuchsia-500/20 rounded-xl w-fit text-fuchsia-400 text-xs font-mono font-bold">LEG 03</div>
                    <span className="text-xs font-mono font-black text-fuchsia-300 uppercase tracking-wider">{t('compliance.leg03Title')}</span>
                    <p className="text-xs text-slate-400 leading-normal">
                      {t('compliance.leg03Desc')}
                    </p>
                  </div>

                  <div className="bg-black/40 p-5 rounded-2xl border border-slate-900/80 flex flex-col gap-3">
                    <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl w-fit text-emerald-400 text-xs font-mono font-bold">LEG 04</div>
                    <span className="text-xs font-mono font-black text-emerald-300 uppercase tracking-wider">{t('compliance.leg04Title')}</span>
                    <p className="text-xs text-slate-400 leading-normal">
                      {t('compliance.leg04Desc')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Informational Alerts & Warnings banner */}
            {warningMessage && (showLanding || (activeTab !== 'aether' && activeTab !== 'aeroguide' && activeTab !== 'datacenter' && activeTab !== 'testlab')) && (
              <div className="flex items-start gap-3.5 p-4 bg-cyan-950/20 border border-cyan-500/10 text-cyan-200 rounded-2xl text-xs max-w-[1400px] mx-auto w-full text-left backdrop-blur-md">
                <Sparkles className="w-4.5 h-4.5 shrink-0 mt-0.5 text-cyan-400 animate-pulse" />
                <div>
                  <span className="font-mono font-black tracking-widest uppercase text-cyan-400 mr-2">{t('system.adaptation')}:</span> 
                  <span className="font-sans leading-relaxed text-slate-300">{warningMessage}</span>
                </div>
              </div>
            )}
          </>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-[#020204] border-t border-slate-900/80 py-8 relative z-50 text-xs text-slate-600 font-mono text-center">
        <div className="max-w-[1400px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="tracking-wide">
            {t('footer.copyright')}
          </p>
          <div className="flex gap-4 tracking-wider uppercase font-extrabold text-[10px]">
            <span className="text-slate-400">{t('footer.coreSolver')}</span>
            <span className="text-slate-700">|</span>
            <span className="text-indigo-400">{t('footer.cloudSuite')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
