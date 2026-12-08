/**
 * English (en) — Source-of-truth translation resource.
 * All other locale files MUST use the same key structure.
 * Keys that are missing in other locales will fall back to these English strings.
 */
const en = {
  translation: {
    // ──────────────────────────────────────────────
    // BRANDING
    // ──────────────────────────────────────────────
    brand: {
      name: "ARCHIVERSE AI",
      tagline: "2D-TO-3D AIRPORT SYNTHESIS ENGINE",
      version: "PROT VM",
    },

    // ──────────────────────────────────────────────
    // NAVIGATION TABS
    // ──────────────────────────────────────────────
    nav: {
      modeler: "3D AI MODELER",
      pipeline: "Segmentation Pipeline",
      academic: "Research & Specs",
      aether: "AETHER AI",
      atlas: "ATLAS",
      aegis: "AEGIS-X",
      aeroguide: "AERO-GUIDE",
      datacenter: "DATA CENTER",
      testlab: "RECONSTRUCTION TEST LAB",
      coreHub: "← Core Hub",
    },

    // ──────────────────────────────────────────────
    // STATUS INDICATORS
    // ──────────────────────────────────────────────
    status: {
      cloudReady: "HOLOGRAPHIC CLOUD READY",
      localInference: "LOCAL INFERENCE",
      live: "LIVE",
      online: "ONLINE",
      offline: "OFFLINE",
    },

    // ──────────────────────────────────────────────
    // LANDING PAGE
    // ──────────────────────────────────────────────
    landing: {
      badge: "NVIDIA OMNIVERSE & SPATIAL DIGITAL TWIN MATRIX",
      heroTitle: "ARCHIVERSE",
      heroTitleAi: "AI",
      heroSubtitle: "Transform Airport Blueprints Into Intelligent Digital Twins",
      heroDescription:
        "Seamlessly convert 2D architectural contours, legacy blueprints, or scanned blueprints into fully interactive, hyper-detailed 3D passenger hubs with animated gates, walkways, luggage streams, and thermal crowd dynamics.",
      launchPipeline: "LAUNCH COGNITIVE PIPELINE",
      aetherHub: "AETHER INTEL HUB",
      atlasNavigator: "ATLAS NAVIGATOR",
      uploadBlueprint: "UPLOAD CUSTOM BLUEPRINT",
      aiContourIoU: "AI Contour IoU",
      highConfidenceML: "High-Confidence ML",
      inferenceLatency: "Inference Latency",
      realtimeWasm: "Real-time WebAssembly",
      presetHubs: "Preset Hubs",
      globalTier1: "Global Tier-1 Hubs",
      bimSyncCompliance: "BIM Sync Compliance",
      ifcObjStandard: "IFC / OBJ Standard",
      precompiledInfra: "PRE-COMPILED INFRASTRUCTURES",
      cognitiveTrace: "COGNITIVE BLUEPRINT FLIGHT PATTERNS TRACE",
      segmentContours: "Segment Contours",
      digitalTwinNodes: "Digital Twin Nodes",
      registryRef: "REGISTRY REF",
    },

    // ──────────────────────────────────────────────
    // FEATURE CARDS (Landing bottom)
    // ──────────────────────────────────────────────
    features: {
      unetTitle: "U-NET SEGMENTER",
      unetDesc:
        "Extracts bounding architectural walls & structural boundaries from legacy CAD plan documents using deep learning convolutional pixels classification.",
      spatialTitle: "SPATIAL CONVERSION",
      spatialDesc:
        "Translates 2D coordinates map lists into full high-density extruded WebGL structures, rendering dynamic material layers on the client-side.",
      passengerTitle: "PASSENGER AUDITOR",
      passengerDesc:
        "Simulates dense passenger pedestrian flows and thermal bottle-necks in real-time, verifying fire escapes and queue efficiency thresholds.",
    },

    // ──────────────────────────────────────────────
    // 3D MODELER / RECONSTRUCTOR
    // ──────────────────────────────────────────────
    modeler: {
      iouLevel: "IoU LEVEL",
      wallComp: "WALL COMP.",
      latency: "LATENCY",
      vertices: "VERTICES",
      roofPoly: "ROOF POLY",
      confidence: "CONFIDENCE",
      hudConduits: "HUD CONDUITS",
      validation: "VALIDATION",
      resetPipeline: "RESET PIPELINE",
      coreOnlyReset: "CORE ONLY (RESET)",
      aiStageAirport: "✨ AI STAGE MY AIRPORT",
      assemblingStage: "ASSEMBLING STAGE...",
      resetAiStage: "RESET AI STAGE",
      blueprint: "BLUEPRINT",
      controls: "CONTROLS",
      aiCopilot: "AI_COPILOT",
      spatialVoice: "SPATIAL_VOICE",
      fullscreen: "FULLSCREEN",
      progressiveBuild: "PROGRESSIVE BUILD SEQUENCE",
      walls: "Walls",
      doors: "Doors",
      windows: "Windows",
      floor: "Floor",
      glass: "Glass",
      furniture: "Furniture",
      lighting: "Lighting",
      animations: "Animations",
      tour: "Tour",
      blueprintInput: "BLUEPRINT INPUT",
      selectConcourse: "Select active airport concourse floor",
      uploadBlueprint: "Upload 2D Building Blueprint",
      dragDropReady: "DRAG & DROP READY",
      cadInstructions: "CAD instructions",
      cadPlaceholder: "e.g. Raise walls to 7m, place extra security gates",
      synthesizingTwin: "SYNTHESIZING DIGITAL TWIN...",
      synthesizeCadMap: "SYNTHESIZE CAD MAP",
      neuralClassifiers: "Neural Classifiers Segment Counts",
      concreteWalls: "CONCRETE WALLS",
      glassWalls: "GLASS WALLS",
      gatesJetway: "GATES (JETWAY)",
      carouselBelts: "CAROUSEL BELTS",
      securityArches: "SECURITY ARCHES",
      atriumRetail: "ATRIUM RETAIL",
      units: "units",
      nodes: "nodes",
      zones: "zones",
    },

    // ──────────────────────────────────────────────
    // AI GUIDED TOUR
    // ──────────────────────────────────────────────
    guidedTour: {
      title: "AI GUIDED TOUR",
      spatialVoiceReady: "SPATIAL VOICE READY",
      waypoint: "WAYPOINT",
      voiceOn: "VOICE ON",
      muted: "MUTED",
      startTour: "START AI GUIDED TOUR",
      abortTour: "ABORT AI TOUR",
      prev: "◀ PREV",
      next: "NEXT ▶",
      exploreDescription:
        "Explore {{airportName}} through an automated 3D cinematic camera tour with spatial voice commentary across all airport gates and zones.",
    },

    // ──────────────────────────────────────────────
    // PASSENGER HEATMAP
    // ──────────────────────────────────────────────
    heatmap: {
      title: "PASSENGER HEATMAP",
      subtitle: "DENSITY & THERMAL ZONES",
      zonesOn: "5 ZONES ON",
      disabled: "DISABLED",
      activate: "ACTIVATE PASSENGER HEATMAP",
      disable: "DISABLE PASSENGER HEATMAP",
      securityCheckin: "Security & Check-in",
      centralRetail: "Central Retail Atrium",
      gateSeating: "Gate Seating Piers",
      evacRoutes: "Evacuation Route Paths",
      floorLevel: "Active Floor Level",
      allFloors: "All Floors",
      ground: "Ground",
      upper: "Upper",
    },

    // ──────────────────────────────────────────────
    // SPATIAL CONTROLS / CAD SIMULATION
    // ──────────────────────────────────────────────
    controls: {
      cadSimulation: "CAD SIMULATION DECK",
      heightMultiplier: "Height Multiplier",
      showLabels: "Show Component Labels",
      showPaths: "Show Pedestrian Pathways",
      showGrid: "Show Ground Grid",
      lightingMode: "Lighting Mode",
      morning: "Morning",
      sunset: "Sunset",
      cyberpunk: "Cyberpunk",
      walkthroughMode: "Walkthrough Mode",
      explodedView: "Exploded View Offset",
      sectionCutPlane: "Section Cut Plane",
      xRayMode: "X-Ray Mode",
      furnitureOpt: "Furniture Optimization",
      landingOrbit: "Landing Orbit Camera",
      exportTools: "EXPORT TOOLS",
      exportOBJ: "Export OBJ",
      exportJSON: "Export JSON",
    },

    // ──────────────────────────────────────────────
    // SCANNER OVERLAY
    // ──────────────────────────────────────────────
    scanner: {
      title: "AI COGNITIVE SPATIAL SCANNER ENGAGED",
      connectingGemini: "Connecting to Gemini...",
      initInfo: "[INFO]: INITIALIZING INTEL SYST-RECON VM...",
      analyzingBlueprint: "Analyzing Blueprint...",
      topologyDetected: "Topology Detected",
      matchingLibrary: "Matching Airport Library...",
      bestMatch: "Best Match: Delhi Airport (94.2%)",
      adaptingLayout: "Adapting Layout...",
      generatingTwin: "Generating Digital Twin...",
      finished: "Finished",
    },

    // ──────────────────────────────────────────────
    // RECONSTRUCTION ERROR
    // ──────────────────────────────────────────────
    errors: {
      reconstructionFailure: "Spatial AI Reconstruction Failure",
      loadDefaultPreset: "← Load Default Preset (Delhi T3)",
      retryReconstruction: "Retry Reconstruction ↻",
      invalidFormat:
        "Invalid format: Please provide architectural layout blueprints (PNG, JPEG, TIFF).",
      tourInProgress:
        "AI Reconstruction is in progress. Please wait until the digital twin has been successfully generated before starting the tour.",
      noModelLoaded:
        "No active airport digital twin model loaded. Please upload a blueprint or select a preset layout first.",
    },

    // ──────────────────────────────────────────────
    // AI STAGING
    // ──────────────────────────────────────────────
    staging: {
      analyzingTopology:
        "Analyzing airport topology, passenger capacity, and security lanes...",
      completed: "AI Airport Staging completed successfully!",
      overallScore: "OVERALL STAGING SCORE",
      totalAssets: "TOTAL ASSETS DEPLOYED",
      comfortScore: "Comfort Score",
      accessibilityScore: "Accessibility Score",
      safetyScore: "Safety Score",
      spaceUtilization: "Space Utilization",
      passengerFlow: "Passenger Flow Rate",
      meetsStandards:
        "Staging meets international safety regulations & passenger transit optimizations.",
    },

    // ──────────────────────────────────────────────
    // COMPLIANCE AUDIT
    // ──────────────────────────────────────────────
    compliance: {
      title: "AI SPATIAL COMPLIANCE AUDIT RULES & HEURISTICS MATRIX",
      badge: "94.2% ARCHITECTURAL COMPLIANCIES",
      leg01Title: "Parallel seat configuration",
      leg01Desc:
        "Lounge wait row modules face away from fast walk corridors. Recommended seating pitch metrics stand at exactly 1.8m spacing parameters, ensuring maximum wheeling thoroughfare.",
      leg02Title: "Anticipated queue curves",
      leg02Desc:
        "Check-in counter interfaces integrate sinuous queuing lanes in front to eliminate sudden bottlenecks, elevating boarding speed optimizations by 22.4% during peak departures.",
      leg03Title: "Power charging nodes",
      leg03Desc:
        "Places battery charging pedestals directly in core waiting zones to keep standing groups centered away from aircraft sliding doors, upholding clear fire egress lines.",
      leg04Title: "Fire escape pathways",
      leg04Desc:
        "Matches international terminal standards: maximum 52m runs to adjacent emergency bypasses. Recommends adding secondary security safety valves near left concourse exit.",
    },

    // ──────────────────────────────────────────────
    // FOOTER
    // ──────────────────────────────────────────────
    footer: {
      copyright:
        "ARCHIVERSE AI © 2026 — SECURING INTEGRAL RECONSTRUCTION NETWORKS. ALL TECHNICAL RIGHTS PERSISTED.",
      coreSolver: "CORE COGNITIVE SOLVER: V3.5-PRO",
      cloudSuite: "ENTERPRISE CLOUD SUITE",
    },

    // ──────────────────────────────────────────────
    // SYSTEM ADAPTATION
    // ──────────────────────────────────────────────
    system: {
      adaptation: "SYSTEM ADAPTATION",
    },

    // ──────────────────────────────────────────────
    // SUSPENSE FALLBACKS
    // ──────────────────────────────────────────────
    loading: {
      pipeline: "Loading pipeline...",
      thesis: "Loading thesis view...",
      aetherAi: "Loading Aether AI...",
      atlasAi: "Loading Atlas AI...",
      aegisX: "Loading AEGIS-X...",
      aeroGuide: "Loading Aero Guide...",
      dataCenter: "Loading Data Center...",
      testLab: "Loading Test Lab...",
    },

    // ──────────────────────────────────────────────
    // LANGUAGE SELECTOR
    // ──────────────────────────────────────────────
    languageSelector: {
      title: "Language",
      searchPlaceholder: "Search languages...",
      currentLanguage: "Current language",
    },

    // ──────────────────────────────────────────────
    // COMMON / SHARED
    // ──────────────────────────────────────────────
    common: {
      close: "Close",
      cancel: "Cancel",
      confirm: "Confirm",
      save: "Save",
      delete: "Delete",
      edit: "Edit",
      search: "Search",
      filter: "Filter",
      reset: "Reset",
      apply: "Apply",
      loading: "Loading...",
      error: "Error",
      success: "Success",
      warning: "Warning",
      info: "Info",
      yes: "Yes",
      no: "No",
      on: "ON",
      off: "OFF",
      enabled: "Enabled",
      disabled: "Disabled",
      airports: "Airports",
    },
  },
};

export default en;
