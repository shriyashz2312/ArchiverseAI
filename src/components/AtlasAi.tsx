import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, Terminal, Volume2, VolumeX, Send, Sparkles, MapPin, 
  Clock, Navigation, HelpCircle, Flame, ShieldAlert,
  Layers, ChevronRight, PlayCircle, StopCircle, Accessibility,
  Activity, RefreshCw, AlertTriangle, ArrowRight, CornerDownRight, Plane, Info, Search
} from 'lucide-react';
import { AirportPreset, AirportComponent, NetworkNode, NetworkEdge } from '../presets';
import ThreeScene from './ThreeScene';

interface AtlasAiProps {
  activePreset: AirportPreset | null;
}

export interface AtlasObject {
  id: string;
  name: string;
  type: string;
  x: number;
  y: number; // mapping to 3D X
  z: number; // mapping to 3D Z
  description: string;
  capacity: number;
  status: 'active' | 'busy' | 'idle';
}

export default function AtlasAi({ activePreset }: AtlasAiProps) {
  // Use current active preset or fall back to standard Delhi T3 if not found
  const data = activePreset || {
    id: 'del-t3-dome',
    name: 'Indira Gandhi (DEL) - T3 Domestic Pier',
    code: 'DEL-T3D',
    description: 'Delhi Domestic Pier model.',
    scalePixelsPerMeter: 3.5,
    dimensions: { width: 120, height: 75 },
    walls: [],
    components: [
      { id: 'c1', type: 'checkin', x: -38, y: -27, width: 8, height: 4, rotation: 0, label: 'IndiGo Airlines Desk 12-16', status: 'busy' },
      { id: 'c2', type: 'checkin', x: -38, y: -18, width: 8, height: 4, rotation: 0, label: 'Air India Main Check-in Counters', status: 'active' },
      { id: 'c9', type: 'security', x: 0, y: -22, width: 12, height: 4, rotation: 0, label: 'Central Security Screening Lanes', status: 'busy' },
      { id: 'c10', type: 'retail', x: 0, y: 5, width: 15, height: 10, rotation: 0, label: 'Grand Delhi Duty Free Atrium', status: 'active' },
      { id: 'c11', type: 'lounge', x: -40, y: 25, width: 12, height: 8, rotation: 0, label: 'Encalm Premium Lounge', status: 'active' },
      { id: 'c12', type: 'baggage', x: 25, y: 25, width: 14, height: 6, rotation: 0, label: 'Baggage Carousel 4 & 5', status: 'active' },
      { id: 'c13', type: 'restroom', x: -10, y: 28, width: 4, height: 3, rotation: 0, label: 'Restrooms Area A', status: 'idle' },
      { id: 'c3', type: 'gate', x: -50, y: -18, width: 6, height: 4, rotation: 0, label: 'Gate B14', status: 'active' },
      { id: 'c4', type: 'gate', x: 35, y: -18, width: 6, height: 4, rotation: 0, label: 'Gate B18', status: 'busy' },
    ],
    nodes: [
      { id: 'n1', label: 'Main Entrance & Check-in Lobby', type: 'terminal', x: -38, y: -27 },
      { id: 'n2', label: 'Passport & Security Control', type: 'security', x: 0, y: -22 },
      { id: 'n3', label: 'Duty-Free Shopping Spine', type: 'retail', x: 0, y: 5 },
      { id: 'n4', label: 'Gate Pier West Node', type: 'terminal', x: -30, y: 0 },
      { id: 'n5', label: 'Gate Pier East Node', type: 'terminal', x: 30, y: 0 },
      { id: 'n6', label: 'Gate T3-01', type: 'gate', x: -50, y: -18 },
      { id: 'n7', label: 'Gate T3-04', type: 'gate', x: 35, y: -18 },
    ],
    edges: [
      { from: 'n1', to: 'n2', label: 'Departure Queue Flow', distance: 38 },
      { from: 'n2', to: 'n3', label: 'Cleared Passenger Corridor', distance: 27 },
      { from: 'n3', to: 'n4', label: 'West Boarding Walkway', distance: 30 },
      { from: 'n3', to: 'n5', label: 'East Boarding Walkway', distance: 30 },
      { from: 'n4', to: 'n6', label: 'Pier West Gate corridor', distance: 20 },
      { from: 'n5', to: 'n7', label: 'Pier East Gate corridor', distance: 18 },
    ],
  };

  // State Variables
  const [searchQuery, setSearchQuery] = useState('');
  const [systemLogs, setSystemLogs] = useState<string[]>([
    'ATLAS_INIT: Spatial navigation matrix offline...',
    'ATLAS_DB: Cataloging airport vector points...',
    'ATLAS_INIT: Intel navigator READY.'
  ]);
  const [audioActive, setAudioActive] = useState(true);
  const [navigationMode, setNavigationMode] = useState<'standard' | 'accessible' | 'emergency' | 'crowd'>('standard');
  const [isResolving, setIsResolving] = useState(false);

  // Result States
  const [resolvedObject, setResolvedObject] = useState<AtlasObject | null>(null);
  const [focusedObjectId, setFocusedObjectId] = useState<string | null>(null);
  const [calculatedRoute, setCalculatedRoute] = useState<{
    pathPoints: Array<{ x: number; y: number }>;
    color?: string;
  } | null>(null);
  const [computedDistance, setComputedDistance] = useState<number | null>(null);
  const [computedTime, setComputedTime] = useState<number | null>(null);
  const [routeSteps, setRouteSteps] = useState<string[]>([]);
  const [isAlertActive, setIsAlertActive] = useState(false);

  // Guided Tour States
  const [isTourRunning, setIsTourRunning] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);

  // Refs for voice
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const logsContainerRef = useRef<HTMLDivElement>(null);

  // Sound initialization
  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      cancelVoice();
    };
  }, []);

  // Sync logs scroll
  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [systemLogs]);

  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setSystemLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
  };

  const cancelVoice = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
  };

  const speakText = (text: string) => {
    if (!audioActive || !synthRef.current) return;
    cancelVoice();
    
    // Clean up speakable text
    const cleanSpeech = text.replace(/([X|Y|Z]):/g, '$1 coordinate ').replace(/meters/g, 'meters.');
    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.volume = 1.0;
    utterance.rate = 1.05;
    utterance.pitch = 0.95; // Cool AI agent voice pitch

    // Find custom english voice if available
    const voices = synthRef.current.getVoices();
    const targetVoice = voices.find(v => v.lang.startsWith('en-') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Cortana')));
    if (targetVoice) {
      utterance.voice = targetVoice;
    }

    activeUtteranceRef.current = utterance;
    synthRef.current.speak(utterance);
  };

  // Convert preset components into unified Atlas spatial DB
  const buildAtlasDatabase = (): AtlasObject[] => {
    return data.components.map(comp => {
      let desc = '';
      if (comp.type === 'checkin') desc = 'Main ticketing desk, flight registration, and baggage drop-off counters.';
      else if (comp.type === 'security') desc = 'Terminal security control point featuring high-speed digital baggage scanner arrays.';
      else if (comp.type === 'gate') desc = `Boarding concourse finger node equipped with terminal jetway connector.`;
      else if (comp.type === 'waiting') desc = 'Ergonomic bench seating array equipped with charging ports and flight visualizers.';
      else if (comp.type === 'retail') desc = 'Commercial duty-free retail boutiques offering dining, luxury watches, and souvenirs.';
      else if (comp.type === 'baggage') desc = 'Baggage claim terminal carousel zone equipped with rotating motorized transit belts.';
      else if (comp.type === 'lounge') desc = 'Premium guest hospitality club offering complimentary fine-dining buffers and leisure areas.';
      else if (comp.type === 'restroom') desc = 'Gender-neutral and wheelchair-accessible public restroom and diaper facility.';
      else desc = 'Standard airport concourse facility.';

      return {
        id: comp.id,
        name: comp.label,
        type: comp.type,
        x: comp.x,
        y: 0.5, // level average
        z: comp.y, // 3D Z mapping (the 2D coordinate Y)
        description: desc,
        capacity: comp.capacity || (comp.type === 'lounge' ? 120 : (comp.type === 'waiting' ? 200 : 75)),
        status: comp.status || 'active'
      };
    });
  };

  // DIJKSTRA SHORTEST PATH RESOLUTION
  const solveShortestPath = (startX: number, startZ: number, targetX: number, targetZ: number) => {
    const nodes = data.nodes || [];
    const edges = data.edges || [];

    if (nodes.length === 0) {
      // Fallback direct line if nodes database is bare
      return {
        points: [{ x: startX, y: startZ }, { x: targetX, y: targetZ }],
        distance: Math.round(Math.hypot(targetX - startX, targetZ - startZ) * 1.22)
      };
    }

    // 1. Identify optimal entry waypoint
    let startNode = nodes[0];
    let minDistStart = Infinity;
    nodes.forEach(n => {
      const d = Math.hypot(n.x - startX, n.y - startZ);
      if (d < minDistStart) {
        minDistStart = d;
        startNode = n;
      }
    });

    // 2. Identify optimal exit waypoint
    let endNode = nodes[0];
    let minDistEnd = Infinity;
    nodes.forEach(n => {
      const d = Math.hypot(n.x - targetX, n.y - targetZ);
      if (d < minDistEnd) {
        minDistEnd = d;
        endNode = n;
      }
    });

    // 3. Dijkstra algorithm solver
    const dist: Record<string, number> = {};
    const prev: Record<string, string | null> = {};
    const unvisited = new Set<string>();

    nodes.forEach(n => {
      dist[n.id] = Infinity;
      prev[n.id] = null;
      unvisited.add(n.id);
    });

    dist[startNode.id] = 0;

    while (unvisited.size > 0) {
      let minNodeId: string | null = null;
      let minVal = Infinity;
      unvisited.forEach(id => {
        if (dist[id] < minVal) {
          minVal = dist[id];
          minNodeId = id;
        }
      });

      if (minNodeId === null || minNodeId === endNode.id) break;

      unvisited.delete(minNodeId);

      const currentId = minNodeId;
      const currentDist = dist[currentId];

      edges.forEach(edge => {
        let nbrId: string | null = null;
        if (edge.from === currentId) nbrId = edge.to;
        else if (edge.to === currentId) nbrId = edge.from;

        if (nbrId && unvisited.has(nbrId)) {
          // Crowd-aware routing cost multiplier
          let weight = edge.distance;
          if (navigationMode === 'crowd') {
            const edgeNode = nodes.find(n => n.id === nbrId);
            const matchingComp = data.components.find(c => c.type === edgeNode?.type);
            if (matchingComp && matchingComp.status === 'busy') {
              weight *= 2.8; // Heavily penalize crowded or congested nodes
              addLog(`CROWD_ROUTE: Congestion cost multiplier added for edge through busy: "${matchingComp.label}"`);
            }
          }

          // Accessibility routing avoidance for steps
          if (navigationMode === 'accessible') {
            const edgeNode = nodes.find(n => n.id === nbrId);
            if (edgeNode && edgeNode.type === 'security') {
              weight *= 1.3; // Avoid bottlenecks with heavy manual lanes
            }
          }

          const alt = currentDist + weight;
          if (alt < dist[nbrId]) {
            dist[nbrId] = alt;
            prev[nbrId] = currentId;
          }
        }
      });
    }

    // Reconstruct route points
    const pathNodes: NetworkNode[] = [];
    let currId: string | null = endNode.id;
    while (currId !== null) {
      const node = nodes.find(n => n.id === currId);
      if (node) pathNodes.unshift(node);
      currId = prev[currId];
    }

    // Stitch coordinate chain
    const finalPoints = [
      { x: startX, y: startZ },
      ...pathNodes.map(n => ({ x: n.x, y: n.y })),
      { x: targetX, y: targetZ }
    ];

    // Compute chain length
    let finalDist = 0;
    for (let i = 0; i < finalPoints.length - 1; i++) {
      finalDist += Math.hypot(finalPoints[i+1].x - finalPoints[i].x, finalPoints[i+1].y - finalPoints[i].y);
    }

    return {
      points: finalPoints,
      distance: Math.round(finalDist * 1.15)
    };
  };

  // NARRATIVE VOICE DIRECTIONS GENERATOR
  const generateNarrativeSteps = (obj: AtlasObject, distance: number, walkTime: number) => {
    const steps: string[] = [];
    const objTypeStr = obj.type.toUpperCase();

    steps.push(`Spawn index calibrated from Entrance Pier Gate.`);
    if (navigationMode === 'accessible') {
      steps.push(`Wheelchair Elevator bypass routing requested: Bypassing structural stairs.`);
    } else if (navigationMode === 'emergency') {
      steps.push(`ALERT: EMERGENCY EVACUATION ACTIVE! Directed towards nearest exterior escape corridor.`);
    } else if (navigationMode === 'crowd') {
      steps.push(`Scanning real-time passenger densities: Guided through tranquil, low-dwell corridors.`);
    }

    steps.push(`Proceed down Concourse Departure Spine.`);

    if (obj.type === 'gate') {
      steps.push(`Process through security inspection channels.`);
      steps.push(`Arrive at finger Gate terminal: ${obj.name}. Boarding bridges active.`);
    } else if (obj.type === 'restroom') {
      steps.push(`Locate terminal service niche opposite duty-free corridor.`);
      steps.push(`Arrive at accessible restroom facilities.`);
    } else if (obj.type === 'lounge') {
      steps.push(`Ascend escalator to upper concourse hospitality tier.`);
      steps.push(`Arrive at check-in reception block: ${obj.name}.`);
    } else {
      steps.push(`Dijkstra resolve completed: Access point ahead.`);
      steps.push(`Destination acquired: "${obj.name}".`);
    }

    return steps;
  };

  // SEARCH AND RESOLVE SPATIAL QUERY
  const resolveSpatialQuery = (query: string) => {
    if (!query.trim()) return;

    setIsResolving(true);
    cancelVoice();
    const db = buildAtlasDatabase();
    const lQuery = query.toLowerCase();

    addLog(`ATLAS: Resolving spatial query term: "${query}"...`);

    // Recognize specific modes via keywords in natural language
    let resolvedMode = navigationMode;
    if (lQuery.includes('wheelchair') || lQuery.includes('accessible') || lQuery.includes('disabled') || lQuery.includes('elevator')) {
      resolvedMode = 'accessible';
      setNavigationMode('accessible');
      addLog('ATLAS_HUD: Elevated Accessibility-Priority active.');
    } else if (lQuery.includes('emergency') || lQuery.includes('exit') || lQuery.includes('evac') || lQuery.includes('hazard')) {
      resolvedMode = 'emergency';
      setNavigationMode('emergency');
      addLog('ATLAS_HUD: Emergency Evacuation egress priority activated.');
    } else if (lQuery.includes('avoid') || lQuery.includes('busy') || lQuery.includes('crowd') || lQuery.includes('congested')) {
      resolvedMode = 'crowd';
      setNavigationMode('crowd');
      addLog('ATLAS_HUD: Crowd-Aware low occupancy routing bypass active.');
    }

    // Identify target object
    let targetObj: AtlasObject | null = null;

    // Advanced search: find "nearest"
    if (lQuery.includes('nearest') || lQuery.includes('closest') || lQuery.includes('close to')) {
      let filterType = '';
      if (lQuery.includes('restroom') || lQuery.includes('washroom') || lQuery.includes('toilet') || lQuery.includes('bathroom')) {
        filterType = 'restroom';
      } else if (lQuery.includes('gate') || lQuery.includes('boarding')) {
        filterType = 'gate';
      } else if (lQuery.includes('security') || lQuery.includes('check')) {
        filterType = 'security';
      } else if (lQuery.includes('lounge') || lQuery.includes('vip')) {
        filterType = 'lounge';
      } else if (lQuery.includes('food') || lQuery.includes('eat') || lQuery.includes('coffee') || lQuery.includes('cafe')) {
        filterType = 'retail';
      } else if (lQuery.includes('baggage') || lQuery.includes('claim')) {
        filterType = 'baggage';
      }

      const matchingObjects = db.filter(o => o.type === filterType || o.name.toLowerCase().includes(filterType));
      
      if (matchingObjects.length > 0) {
        // Find nearest starting from Entrance node (defaulted around -38, -27)
        let bestDistance = Infinity;
        matchingObjects.forEach(obj => {
          const d = Math.hypot(obj.x - (-38), obj.z - (-27));
          if (d < bestDistance) {
            bestDistance = d;
            targetObj = obj;
          }
        });
      }
    }

    // standard lookup if nearest match not resolved
    if (!targetObj) {
      targetObj = db.find(obj => 
        obj.name.toLowerCase().includes(lQuery) || 
        obj.type.toLowerCase().includes(lQuery) ||
        obj.description.toLowerCase().includes(lQuery)
      ) || null;
    }

    // ultimate default if no matching object found anywhere
    if (!targetObj && db.length > 0) {
      // Find default baggage claim area or check in area
      targetObj = db.find(o => o.type === 'baggage') || db.find(o => o.type === 'lounge') || db[Math.floor(Math.random() * db.length)];
    }

    if (targetObj) {
      const target = targetObj as AtlasObject;
      // Start node coordinate (Entrance Check-in desk average)
      const startX = -38;
      const startZ = -25;

      const solved = solveShortestPath(startX, startZ, target.x, target.z);

      // Walk time calculation. Standard speed 1.3 meters/sec. Accessibility and Crowd modes modify pace.
      let walkSpeed = 1.3;
      if (resolvedMode === 'accessible') walkSpeed = 0.8; // Wheelchair walking pace slower
      if (resolvedMode === 'crowd') walkSpeed = 1.1; // Slower due to congestion avoidance weave

      const seconds = Math.round(solved.distance / walkSpeed);

      // Save states
      setResolvedObject(target);
      setFocusedObjectId(target.id);
      
      // Determine route color based on mode
      let rColor = '#22d3ee'; // Cyber cyan
      if (resolvedMode === 'accessible') rColor = '#a855f7'; // Royal Purple
      if (resolvedMode === 'emergency') rColor = '#ef4444'; // Safety Crimson Red
      if (resolvedMode === 'crowd') rColor = '#10b981'; // Green avoid theme

      setCalculatedRoute({
        pathPoints: solved.points,
        color: rColor
      });
      setComputedDistance(solved.distance);
      setComputedTime(seconds);

      const stepsGenerated = generateNarrativeSteps(target, solved.distance, seconds);
      setRouteSteps(stepsGenerated);

      setIsAlertActive(resolvedMode === 'emergency');

      // Add speech narration
      const speechOutput = `Location acquired. Name: ${target.name}. Located at spatial coordinates, X: ${target.x}, Y: 0, Z: ${target.z}. Walking distance is calculated at ${solved.distance} meters. Walk time is approximately ${Math.floor(seconds / 60)} minutes and ${seconds % 60} seconds. Spatial route drawing complete. Launching real time camera fly to.`;
      
      setTimeout(() => {
        setIsResolving(false);
        speakText(speechOutput);
        addLog(`ATLAS_RESOLVE: Object "${target.name}" resolved. Distance: ${solved.distance}m. Coordinates: X=${target.x}, Y=0, Z=${target.z}.`);
      }, 700);

    } else {
      setTimeout(() => {
        setIsResolving(false);
        speakText(`Search error. Spatial database returned null records for term: ${query}. Please scale query term.`);
        addLog(`ATLAS_WARN: Zero spatial items resolved matching "${query}".`);
      }, 500);
    }
  };

  // MULTI-POINT ROUTE SOLVER
  const triggerMultiPointRoute = () => {
    cancelVoice();
    addLog("ATLAS_MULTI: Compiling multi-point travel itinerary...");
    
    const db = buildAtlasDatabase();
    const points = [
      db.find(o => o.type === 'checkin'),
      db.find(o => o.type === 'retail'),
      db.find(o => o.type === 'lounge'),
      db.find(o => o.type === 'gate')
    ].filter(Boolean) as AtlasObject[];

    if (points.length < 2) return;

    // Stitch composite points
    const fullPathPoints: Array<{ x: number; y: number }> = [];
    let cumulativeDistance = 0;

    for (let i = 0; i < points.length - 1; i++) {
      const segment = solveShortestPath(points[i].x, points[i].z, points[i+1].x, points[i+1].z);
      // Avoid repeating connecting joint
      if (i > 0) fullPathPoints.pop();
      fullPathPoints.push(...segment.points);
      cumulativeDistance += segment.distance;
    }

    setResolvedObject({
      id: 'multi-itinerary',
      name: 'Composite Multi-Point Travel Corridor',
      type: 'gate',
      x: points[points.length-1].x,
      y: 0.5,
      z: points[points.length-1].z,
      description: `Synchronized trajectory: Entrance ➔ ${points[1].name} ➔ hospitality lounge ➔ boarding departure gate.`,
      capacity: 350,
      status: 'active'
    });

    setFocusedObjectId(points[points.length-1].id);
    setCalculatedRoute({
      pathPoints: fullPathPoints,
      color: '#f59e0b' // Itinerary Amber
    });
    setComputedDistance(cumulativeDistance);
    const complexSeconds = Math.round(cumulativeDistance / 1.35);
    setComputedTime(complexSeconds);

    const narrative = [
      'Checkpoint 1: Register credentials at central Check-in desk.',
      `Checkpoint 2: Security clearance. Move to retail atrium: "${points[1].name}".`,
      `Checkpoint 3: Settle at premium airport hospitality lounge.`,
      `Checkpoint 4: Navigate to boarding bridge corridor.`
    ];
    setRouteSteps(narrative);

    speakText(`Composite multi point navigation calibrated. The itinerary visits, check-in, retail duty-free, lounge, and your domestic boarding gate. Total travel distance is ${cumulativeDistance} meters with a walk time of ${Math.floor(complexSeconds / 60)} minutes.`);
    addLog(`ATLAS_RESOLVE: Multi-point routing built successfully. Connections solved.`);
  };

  // PROCEDURAL VOICE-GUIDED TOUR
  const startProceduralTour = () => {
    cancelVoice();
    setIsTourRunning(true);
    setTourIndex(0);
    addLog("TOUR_START: Initiating voice-guided airport cognitive tour...");
  };

  useEffect(() => {
    if (!isTourRunning) return;

    const tourNodes = data.nodes || [];
    if (tourNodes.length === 0) {
      setIsTourRunning(false);
      return;
    }

    if (tourIndex >= tourNodes.length) {
      speakText("Airport cognitive guide completed. Navigating back to main entrance lobby overview. Have a pleasant flight.");
      setIsTourRunning(false);
      setFocusedObjectId(null);
      setCalculatedRoute(null);
      return;
    }

    const currentNode = tourNodes[tourIndex];
    addLog(`TOUR_NAV: Visiting checkpoint ${tourIndex + 1}/${tourNodes.length} - "${currentNode.label}"`);
    
    // Highlight coordinate and zoom camera
    setFocusedObjectId(currentNode.id);
    
    // Speak narration
    const narration = `Interactive guide checkpoint ${tourIndex + 1}. Now visiting, ${currentNode.label}. This is classified as a ${currentNode.type} node inside the digital twin layout, facilitating critical passenger flow loops.`;
    speakText(narration);

    const timer = setTimeout(() => {
      setTourIndex(prev => prev + 1);
    }, 7000); // 7 seconds per stop

    return () => clearTimeout(timer);
  }, [isTourRunning, tourIndex]);

  // Pre-compiled query trigger
  const runPresetQuery = (q: string) => {
    setSearchQuery(q);
    resolveSpatialQuery(q);
  };

  return (
    <div className="bg-slate-950/40 border border-slate-900 rounded-3xl p-6 backdrop-blur-md text-left flex flex-col gap-6" id="atlas-spatial-navigation">
      
      {/* HEADER HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Compass className="w-4.5 h-4.5 animate-spin-slow" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-mono tracking-widest text-slate-100 uppercase">ATLAS AI ENGINE</h2>
              <p className="text-xs text-indigo-400 font-mono tracking-wide">INTELLIGENT AIRPORT NAVIGATION LAYER</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Mute voice narration toggle */}
          <button
            onClick={() => {
              setAudioActive(!audioActive);
              if (audioActive) cancelVoice();
            }}
            className={`p-2 rounded-xl border transition-all ${
              audioActive 
                ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20' 
                : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:bg-slate-900/90'
            }`}
            title={audioActive ? "Mute spatial voice guide" : "Unmute spatial voice guide"}
          >
            {audioActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Reset button */}
          <button
            onClick={() => {
              cancelVoice();
              setResolvedObject(null);
              setFocusedObjectId(null);
              setCalculatedRoute(null);
              setComputedDistance(null);
              setComputedTime(null);
              setRouteSteps([]);
              setIsAlertActive(false);
              setNavigationMode('standard');
              setSearchQuery('');
              addLog("ATLAS_HUD: Cleared spatial focus matrices.");
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 font-mono text-[10px] tracking-wider uppercase transition-all flex items-center gap-1.5"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reset Hub</span>
          </button>
        </div>
      </div>

      {/* CORE SPLIT SCREEN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT HUD CONTROLS/METADATA PANEL (4 COLS) */}
        <div className="lg:col-span-4 bg-slate-950/80 border border-slate-900/60 rounded-2xl p-5 flex flex-col gap-5 justify-between min-h-[660px]">
          
          <div className="flex flex-col gap-4">
            
            {/* SPATIAL RESOLVE INPUT BAR */}
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-mono font-bold tracking-widest text-[#a5b4fc] uppercase">ASK NAVIGATION INTELLIGENCE</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Where is Baggage Claim? / closest washroom..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') resolveSpatialQuery(searchQuery);
                  }}
                  className="w-full bg-[#030305]/95 border border-slate-800 focus:border-indigo-500/65 rounded-xl py-3 pl-4.5 pr-12 text-xs text-slate-200 font-mono outline-none shadow-inner tracking-wide placeholder:text-slate-500"
                />
                <button
                  onClick={() => resolveSpatialQuery(searchQuery)}
                  disabled={isResolving}
                  className="absolute right-2 top-2 p-1.5 bg-indigo-500/10 hover:bg-indigo-500/25 border border-indigo-500/20 text-indigo-400 rounded-lg transition-all"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* ROUTE CRITERIA OPTIMIZER SELECTORS */}
            <div className="flex flex-col gap-2">
              <span className="text-[9px] font-mono font-bold tracking-widest text-slate-400 uppercase">ROUTING PREFERENCE FILTERS</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setNavigationMode('standard');
                    addLog("ATLAS_HUD: Standard transit routing active.");
                  }}
                  className={`py-2 px-3 rounded-lg border text-left flex items-center gap-1.5 transition-all text-[10px] uppercase font-mono font-bold ${
                    navigationMode === 'standard' 
                      ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' 
                      : 'bg-slate-900/30 border-slate-900 text-slate-500 hover:text-slate-350'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Fastest Walk</span>
                </button>

                <button
                  onClick={() => {
                    setNavigationMode('accessible');
                    addLog("ATLAS_HUD: Wheelchair-assistance accessible filters calibrated.");
                  }}
                  className={`py-2 px-3 rounded-lg border text-left flex items-center gap-1.5 transition-all text-[10px] uppercase font-mono font-bold ${
                    navigationMode === 'accessible' 
                      ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' 
                      : 'bg-slate-900/30 border-slate-900 text-slate-500 hover:text-slate-350'
                  }`}
                >
                  <Accessibility className="w-3.5 h-3.5" />
                  <span>Step-Free</span>
                </button>

                <button
                  onClick={() => {
                    setNavigationMode('crowd');
                    addLog("ATLAS_HUD: Crowd-Aware low occupancy bypass filters calibrated.");
                  }}
                  className={`py-2 px-3 rounded-lg border text-left flex items-center gap-1.5 transition-all text-[10px] uppercase font-mono font-bold ${
                    navigationMode === 'crowd' 
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                      : 'bg-slate-900/30 border-slate-900 text-slate-500 hover:text-slate-350'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Low Congesting</span>
                </button>

                <button
                  onClick={() => {
                    setNavigationMode('emergency');
                    addLog("ATLAS_HUD: CRITICAL Evacuation Egress directions requested.");
                  }}
                  className={`py-2 px-3 rounded-lg border text-left flex items-center gap-1.5 transition-all text-[10px] uppercase font-mono font-bold ${
                    navigationMode === 'emergency' 
                      ? 'bg-red-500/10 border-red-500/20 text-red-500' 
                      : 'bg-slate-900/30 border-slate-900 text-slate-500 hover:text-slate-350'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                  <span>Exits Evac</span>
                </button>
              </div>
            </div>

            {/* PRE-COMPILED QUICK INQUIRY VECTORS */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[9px] font-mono font-bold tracking-widest text-slate-400 uppercase">QUICK INQUIRY TEMPLATES</span>
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => runPresetQuery('Where is baggage claim?')}
                  className="text-left py-1.5 px-2 bg-slate-900/40 hover:bg-slate-900 text-[10px] font-mono border border-slate-900 hover:border-slate-800 text-slate-400 hover:text-slate-200 rounded-lg flex items-center justify-between"
                >
                  <span>"Where is baggage claim carousel?"</span>
                  <ChevronRight className="w-3 h-3 text-indigo-400" />
                </button>
                <button
                  onClick={() => runPresetQuery('closest washroom')}
                  className="text-left py-1.5 px-2 bg-slate-900/40 hover:bg-slate-900 text-[10px] font-mono border border-slate-900 hover:border-slate-800 text-slate-400 hover:text-slate-200 rounded-lg flex items-center justify-between"
                >
                  <span>"Locate nearest toilet / restroom facility"</span>
                  <ChevronRight className="w-3 h-3 text-indigo-400" />
                </button>
                <button
                  onClick={() => runPresetQuery('premium lounge')}
                  className="text-left py-1.5 px-2 bg-slate-900/40 hover:bg-slate-900 text-[10px] font-mono border border-slate-900 hover:border-slate-800 text-slate-400 hover:text-slate-200 rounded-lg flex items-center justify-between"
                >
                  <span>"Find food court or premium lounge area"</span>
                  <ChevronRight className="w-3 h-3 text-indigo-400" />
                </button>
                
                {/* Advanced Multi-Point Nav */}
                <button
                  onClick={triggerMultiPointRoute}
                  className="text-left py-1.5 px-2 bg-amber-500/5 hover:bg-amber-500/10 text-[10px] font-mono border border-amber-900/20 hover:border-amber-900/40 text-amber-400 hover:text-amber-300 rounded-lg flex items-center justify-between transition-all"
                >
                  <span className="flex items-center gap-1">
                    <Layers className="w-3 h-3 text-amber-500" />
                    <span>Compile Multi-point Departure Trip</span>
                  </span>
                  <ChevronRight className="w-3 h-3 text-amber-500" />
                </button>

                {/* Tour Guidance */}
                <button
                  onClick={startProceduralTour}
                  disabled={isTourRunning}
                  className={`text-left py-1.5 px-2 text-[10px] font-mono border rounded-lg flex items-center justify-between transition-all ${
                    isTourRunning 
                      ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' 
                      : 'bg-indigo-500/5 hover:bg-indigo-500/10 border-indigo-900/20 hover:border-indigo-900/40 text-indigo-300 hover:text-indigo-200'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <PlayCircle className="w-3 h-3 text-indigo-400 animate-pulse" />
                    <span>{isTourRunning ? `Spatial Guided Tour: Stopping ${tourIndex + 1}...` : "Voice-Guided Airport Spatial Tour"}</span>
                  </span>
                  <ChevronRight className="w-3 h-3 text-indigo-400" />
                </button>
              </div>
            </div>

            {/* RESOLUTION HUB RESULTS CARD (STANDARD OUTPUT FORMAT) */}
            <AnimatePresence mode="wait">
              {resolvedObject ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`rounded-xl p-4 border flex flex-col gap-3 font-mono text-xs ${
                    isAlertActive 
                      ? 'bg-red-950/20 border-red-500/30 text-red-150' 
                      : 'bg-[#030305]/90 border-slate-900 text-slate-350'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                    <span className="text-[10px] text-indigo-400 font-extrabold tracking-widest uppercase flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-500" />
                      <span>LOCATION FOUND</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${
                      resolvedObject.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400'
                    }`}>
                      STATUS: {resolvedObject.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-slate-500 text-[10px] tracking-wider font-bold uppercase">NAME</span>
                    <span className="text-slate-100 font-extrabold">{resolvedObject.name}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-left bg-black/40 p-2.5 rounded-lg border border-slate-900/80">
                    <div className="flex flex-col">
                      <span className="text-slate-500 text-[8px] uppercase">COORDINATES</span>
                      <span className="text-indigo-400 font-bold text-[11px] mt-0.5">
                        X: {resolvedObject.x.toFixed(1)} <br />
                        Y: {resolvedObject.y.toFixed(1)} <br />
                        Z: {resolvedObject.z.toFixed(1)}
                      </span>
                    </div>
                    {computedDistance !== null && (
                      <div className="flex flex-col">
                        <span className="text-slate-500 text-[8px] uppercase">WALKING DISTANCE</span>
                        <span className="text-cyan-400 font-bold text-[11px] mt-0.5">
                          {computedDistance} meters
                        </span>
                      </div>
                    )}
                  </div>

                  {computedTime !== null && (
                    <div className="flex items-center gap-1.5 bg-indigo-500/5 px-2.5 py-2 rounded-lg border border-indigo-900/20">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      <div>
                        <span className="text-[8px] text-indigo-400 uppercase tracking-widest block">ESTIMATED WALK TIME</span>
                        <span className="text-slate-200 font-extrabold">
                          {Math.floor(computedTime / 60)}m {computedTime % 60}s
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="text-[10px] text-slate-400 italic bg-slate-900/30 p-2 rounded border border-slate-900/40">
                    {resolvedObject.description}
                  </div>
                </motion.div>
              ) : (
                <div className="border border-dashed border-slate-900 rounded-xl p-6 text-center text-slate-500">
                  <Terminal className="w-6 h-6 text-slate-700 mx-auto mb-2 animate-pulse" />
                  <p className="text-[10px] font-mono uppercase tracking-wider">No active routing resolved. Ask ATLAS above.</p>
                </div>
              )}
            </AnimatePresence>

          </div>

          {/* CYBERNETIC SYSTEM LOGS ACCORDING TO SPECS */}
          <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-slate-900">
            <span className="text-[8px] font-mono tracking-widest text-slate-500 uppercase font-bold">ATLAS COGNITIVE telemetry logs</span>
            <div 
              ref={logsContainerRef}
              className="h-28 bg-[#020204] border border-slate-900/60 rounded-xl p-2.5 overflow-y-auto flex flex-col gap-1 font-mono text-[9px] text-slate-500"
            >
              {systemLogs.map((log, idx) => (
                <div key={idx} className="leading-relaxed">
                  <span className="text-slate-600">&gt; </span>
                  <span className={log.includes('RESOLVE') ? 'text-indigo-450' : (log.includes('CROWD') ? 'text-emerald-500/80': 'text-slate-400')}>{log}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* RIGHT FULL BLEED 3D VIEWPORT WITH NAVIGATION PATHS OVERLAID (8 COLS) */}
        <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-slate-900 shadow-2xl h-full min-h-[660px] flex flex-col">
          
          <div className="flex-1 relative">
            <ThreeScene
              data={data}
              heightMultiplier={1.0}
              showLabels={true}
              showPaths={false} // Only render the custom ATLAS route!
              showGrid={true}
              lightingMode={'cyberpunk'}
              walkthroughActive={false}
              onHoverComponent={() => {}}
              selectedComponentId={null}
              explodedOffset={0}
              sectionCutPlane={100}
              showHeatmap={false}
              showEvacRoutes={navigationMode === 'emergency'}
              activeFloorLevel={'all'}
              xRayMode={false}
              furnitureOptMode={false}
              landingMode={false}
              atlasRoute={calculatedRoute}
              atlasFocusedComponentId={focusedObjectId}
            />

            {/* STAGE OVERLAYS & HUD CONTROLS */}
            <div className="absolute bottom-4 left-4 right-4 z-10 pointer-events-none flex flex-wrap justify-between items-end gap-4">
              
              {/* CURRENT SELECTED DIRECTIVES */}
              <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-800 p-2.5 rounded-xl pointer-events-auto backdrop-blur-md shadow-2xl">
                <ShieldAlert className="w-4 h-4 text-indigo-400 animate-pulse" />
                <div className="text-left">
                  <span className="text-[7.5px] text-slate-500 font-mono tracking-widest uppercase block">COGNITIVE COMPASS STATUS</span>
                  <span className="text-[10px] font-mono text-slate-200 font-bold uppercase tracking-wider">
                    {navigationMode === 'standard' && "STANDARD SPEED_WAYPATHS ACTIVE"}
                    {navigationMode === 'accessible' && "ACCESSIBILITY ELEVATION_CORRIDOR_GUIDANCE ACTIVE"}
                    {navigationMode === 'emergency' && "EMERGENCY EVACUATION ESCAPE_TRAJECTORIES HIGHLIGHTED"}
                    {navigationMode === 'crowd' && "CROWD CROWDVIBE LOW_DENSITY ROUTING ACTIVE"}
                  </span>
                </div>
              </div>

              {/* DYNAMIC DIRECTIONS HUD OVERLAY */}
              {routeSteps.length > 0 && (
                <div className="max-w-xs bg-[#030305]/95 border border-indigo-950/40 p-3 rounded-xl pointer-events-auto backdrop-blur-md shadow-2xl relative">
                  <div className="flex items-center gap-1.5 border-b border-indigo-950/20 pb-1.5 mb-2">
                    <Navigation className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="text-[9px] font-mono text-indigo-300 font-bold uppercase tracking-widest">DIRECTIONS HUD HUD</span>
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                    {routeSteps.map((step, sIdx) => (
                      <div key={sIdx} className="flex gap-1.5 font-mono text-[9.5px] items-start text-slate-300 text-left">
                        <CornerDownRight className="w-3 h-3 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* MINI MAP COMPASS FLOATER */}
            <div className="absolute top-4 right-4 z-10 pointer-events-none bg-slate-950/90 border border-slate-800 p-3 rounded-xl pointer-events-auto backdrop-blur-md max-w-[170px] shadow-2xl text-left">
              <div className="flex items-center gap-1.5 border-b border-slate-900 pb-1.5 mb-1.5">
                <Activity className="w-3 h-3 text-cyan-400 animate-pulse" />
                <span className="text-[8.5px] font-mono font-bold tracking-widest text-[#22d3ee] uppercase">MINIMAP MONITOR</span>
              </div>
              
              {/* COMPREHENSIVE SCHEMATIC 2D MINI MAP VIEW */}
              <div className="w-36 h-24 bg-slate-1000 border border-cyan-950 rounded-lg overflow-hidden relative">
                
                {/* 2D Schematic Grid lines */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#0c1a25_1px,transparent_1px),linear-gradient(to_bottom,#0c1a25_1px,transparent_1px)] bg-[size:10px_10px]" />
                
                {/* Start Point Dot */}
                <div className="absolute w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" style={{ left: '15%', top: '65%' }} />
                <div className="absolute w-1.5 h-1.5 rounded-full bg-indigo-400" style={{ left: '15%', top: '65%' }} />

                {/* Draw matching components as faint boxes on the minimap */}
                {data.components.map((comp, idx) => {
                  const mappedX = 50 + (comp.x / 1.7); // scale down to minimap bound x: 0..140
                  const mappedY = 50 + (comp.y / 1.2); // scale down to minimap bound y: 0..96
                  const isMatch = resolvedObject && comp.id === resolvedObject.id;
                  return (
                    <div
                      key={idx}
                      className={`absolute w-1 h-1 rounded-sm border ${
                        isMatch 
                          ? 'bg-rose-500 border-rose-400 shadow-lg animate-pulse scale-150 z-20' 
                          : 'bg-cyan-950/30 border-cyan-900/60 z-10'
                      }`}
                      style={{ left: `${mappedX}%`, top: `${mappedY}%` }}
                      title={comp.label}
                    />
                  );
                })}

                {/* Schematic Line representation of Route */}
                {calculatedRoute && calculatedRoute.pathPoints && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    <polyline
                      points={calculatedRoute.pathPoints.map(p => {
                        const x = 50 + (p.x / 1.7);
                        const y = 50 + (p.y / 1.2);
                        return `${(x / 100) * 144},${(y / 100) * 96}`;
                      }).join(' ')}
                      fill="none"
                      stroke={calculatedRoute.color || "#22d3ee"}
                      strokeWidth="1.5"
                      strokeDasharray="2,2"
                    />
                  </svg>
                )}
                
              </div>
              <div className="flex justify-between items-center mt-1.5">
                <span className="text-[7px] font-mono text-slate-500 uppercase font-bold">RADAR SWEEP ACTIVE</span>
                <span className="text-[7.5px] font-mono text-indigo-400 font-extrabold uppercase animate-pulse">2D SYNCED</span>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
