import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AirportPreset, Wall, AirportComponent } from '../presets.ts';
import { StagedObject } from '../types/staging.ts';
import { Maximize2, RotateCcw, Lightbulb, Play, Eye, Compass, Layers, ShieldAlert, Cpu } from 'lucide-react';

interface ThreeSceneProps {
  data: AirportPreset;
  heightMultiplier: number;
  showLabels: boolean;
  showPaths: boolean;
  showGrid: boolean;
  lightingMode: 'morning' | 'sunset' | 'cyberpunk';
  walkthroughActive: boolean;
  onHoverComponent: (component: AirportComponent | null) => void;
  selectedComponentId: string | null;
  explodedOffset: number;
  sectionCutPlane: number;
  showHeatmap: boolean;
  showEvacRoutes: boolean;
  activeFloorLevel: 'all' | 'ground' | 'upper';
  // Advanced Cinematic modes
  xRayMode: boolean;
  furnitureOptMode: boolean;
  landingMode: boolean;
  isTourActive?: boolean;
  tourStepIndex?: number;
  tourCameraTarget?: { x: number; y: number; z: number } | null;
  tourCameraPos?: { x: number; y: number; z: number } | null;
  onTourCameraArrived?: (stepIndex: number) => void;
  atlasRoute?: {
    pathPoints: Array<{ x: number; y: number }>;
    color?: string;
  } | null;
  atlasFocusedComponentId?: string | null;
  // AEGIS-X simulated emergency properties
  aegisSimulationActive?: boolean;
  aegisDisasterType?: 'fire' | 'flood' | 'security' | 'power' | 'smoke' | 'chemical' | 'runway' | 'structural' | null;
  aegisOriginX?: number;
  aegisOriginZ?: number;
  aegisSpreadRadius?: number;
  aegisPassengers?: Array<{ id: string; x: number; y: number; state: string }>;
  aegisSafeZones?: Array<{ x: number; y: number; radius: number }>;
  // AI Stage My Airport properties
  stagedObjects?: StagedObject[];
  stagingActive?: boolean;
  stagingProgressCount?: number;
  selectedStagedObjectId?: string | null;
  // Reconstruction Pipeline Reset & Layer Toggles
  pipelineReset?: boolean;
  showWalls?: boolean;
  showDoors?: boolean;
  showWindows?: boolean;
  showFloor?: boolean;
  showGlass?: boolean;
  showFurniture?: boolean;
  showLighting?: boolean;
  showAnimations?: boolean;
  showTour?: boolean;
  onClickComponent?: (component: AirportComponent | null) => void;
  onClickStagedObject?: (obj: StagedObject | null) => void;
  onHoverStagedObject?: (obj: StagedObject | null) => void;
}

function ThreeScene({
  data,
  heightMultiplier,
  showLabels,
  showPaths,
  showGrid,
  lightingMode,
  walkthroughActive,
  onHoverComponent,
  selectedComponentId,
  explodedOffset,
  sectionCutPlane,
  showHeatmap,
  showEvacRoutes,
  activeFloorLevel,
  xRayMode,
  furnitureOptMode,
  landingMode,
  pipelineReset = false,
  showWalls = true,
  showDoors = true,
  showWindows = true,
  showFloor = true,
  showGlass = true,
  showFurniture = true,
  showLighting = true,
  showAnimations = true,
  showTour = true,
  isTourActive = false,
  tourStepIndex = 0,
  tourCameraTarget = null,
  tourCameraPos = null,
  onTourCameraArrived = undefined,
  atlasRoute = null,
  atlasFocusedComponentId = null,
  aegisSimulationActive = false,
  aegisDisasterType = null,
  aegisOriginX = 0,
  aegisOriginZ = 0,
  aegisSpreadRadius = 0,
  aegisPassengers = [],
  aegisSafeZones = [],
  stagedObjects = [],
  stagingActive = false,
  stagingProgressCount = 0,
  selectedStagedObjectId = null,
  onClickComponent = undefined,
  onClickStagedObject = undefined,
  onHoverStagedObject = undefined
}: ThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const requestRef = useRef<number | null>(null);
  const raycasterRef = useRef<THREE.Raycaster | null>(null);
  const mouseRef = useRef<THREE.Vector2 | null>(null);
  const componentsGroupRef = useRef<THREE.Group | null>(null);
  
  // Custom groupings for sequential cinematic assembly scaling
  const wallsListRef = useRef<THREE.Mesh[]>([]);
  const componentsListRef = useRef<THREE.Group[]>([]);
  const detailsListRef = useRef<THREE.Object3D[]>([]);
  
  // Atmospheric particles and Neural matrix
  const particlesRef = useRef<THREE.Points | null>(null);
  const starfieldRef = useRef<THREE.Points | null>(null);
  const neuralGroupRef = useRef<THREE.Group | null>(null);
  
  // Simulation and animation progressive clock timers
  const constructionProgressRef = useRef<number>(0);
  const lastPresetIdRef = useRef<string | null>(null);
  const lastInteractionSignatureRef = useRef<string>('');
  const lastCameraNameRef = useRef<string>('Orbit Perspective');
  const lastUiUpdateTimeRef = useRef<number>(0);
  const mouseDirtyRef = useRef<boolean>(false);
  // Refs for props consumed inside the animate loop — avoids scene rebuild on prop change
  const walkthroughActiveRef = useRef<boolean>(walkthroughActive);
  const landingModeRef = useRef<boolean>(landingMode);
  // Track last render time for idle throttling
  const lastRenderTimeRef = useRef<number>(0);
  
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [activeCamName, setActiveCamName] = useState<string>("Orbit Perspective");
  const [autoCamActive, setAutoCamActive] = useState<boolean>(true);
  const autoCamActiveRef = useRef<boolean>(true);

  // Synchronized state & ref update helpers for keeping state current in animation closure
  const isTourActiveRef = useRef<boolean>(isTourActive);
  const tourStepIndexRef = useRef<number>(tourStepIndex);
  const tourCameraTargetRef = useRef<{ x: number; y: number; z: number } | null>(tourCameraTarget);
  const tourCameraPosRef = useRef<{ x: number; y: number; z: number } | null>(tourCameraPos);
  const onTourCameraArrivedRef = useRef<((stepIndex: number) => void) | undefined>(onTourCameraArrived);
  const lastArrivedStepRef = useRef<number>(-1);
  const stepStartTimeRef = useRef<number>(0);

  // Camera navigation & smooth interaction state refs
  const isUserInteractingRef = useRef<boolean>(false);
  const animatingCameraRef = useRef<boolean>(false);
  const targetCameraPosRef = useRef<THREE.Vector3>(new THREE.Vector3(40, 110, 160));
  const targetControlsTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  const hoveredLabelRef = useRef<string | null>(null);
  const selectedComponentIdRef = useRef<string | null>(selectedComponentId);
  const selectedStagedObjectIdRef = useRef<string | null>(selectedStagedObjectId);
  const atlasFocusedComponentIdRef = useRef<string | null>(atlasFocusedComponentId);
  const explodedOffsetRef = useRef<number>(explodedOffset);
  const onHoverComponentRef = useRef(onHoverComponent);
  const onHoverStagedObjectRef = useRef(onHoverStagedObject);
  const onClickComponentRef = useRef(onClickComponent);
  const onClickStagedObjectRef = useRef(onClickStagedObject);

  useEffect(() => { 
    isTourActiveRef.current = isTourActive; 
    if (isTourActive) {
      lastArrivedStepRef.current = -1;
    }
  }, [isTourActive]);
  useEffect(() => { tourStepIndexRef.current = tourStepIndex; }, [tourStepIndex]);
  useEffect(() => { tourCameraTargetRef.current = tourCameraTarget; }, [tourCameraTarget]);
  useEffect(() => { tourCameraPosRef.current = tourCameraPos; }, [tourCameraPos]);
  useEffect(() => { onTourCameraArrivedRef.current = onTourCameraArrived; }, [onTourCameraArrived]);
  useEffect(() => { stepStartTimeRef.current = Date.now(); }, [tourStepIndex]);
  useEffect(() => { selectedComponentIdRef.current = selectedComponentId; }, [selectedComponentId]);
  useEffect(() => { selectedStagedObjectIdRef.current = selectedStagedObjectId; }, [selectedStagedObjectId]);
  useEffect(() => { atlasFocusedComponentIdRef.current = atlasFocusedComponentId; }, [atlasFocusedComponentId]);
  useEffect(() => { explodedOffsetRef.current = explodedOffset; }, [explodedOffset]);
  useEffect(() => { onHoverComponentRef.current = onHoverComponent; }, [onHoverComponent]);
  useEffect(() => { onHoverStagedObjectRef.current = onHoverStagedObject; }, [onHoverStagedObject]);
  useEffect(() => { onClickComponentRef.current = onClickComponent; }, [onClickComponent]);
  useEffect(() => { onClickStagedObjectRef.current = onClickStagedObject; }, [onClickStagedObject]);
  // Keep animate-loop refs in sync without triggering scene rebuild
  useEffect(() => { walkthroughActiveRef.current = walkthroughActive; }, [walkthroughActive]);
  useEffect(() => { landingModeRef.current = landingMode; }, [landingMode]);

  const changeHoveredLabel = (val: string | null) => {
    setHoveredLabel(val);
    hoveredLabelRef.current = val;
  };

  // Synchronized state & ref update helper for cinematic auto-cam
  const changeAutoCam = (val: boolean) => {
    setAutoCamActive(val);
    autoCamActiveRef.current = val;
  };

  // Re-engage auto-cam smoothly when landingMode (flight simulation) is turned on
  useEffect(() => {
    if (landingMode) {
      changeAutoCam(true);
    } else {
      changeAutoCam(false);
    }
  }, [landingMode]);

  // Track standard window-level mouse variables for Apple Vision Pro style parallax
  useEffect(() => {
    raycasterRef.current = new THREE.Raycaster();
    mouseRef.current = new THREE.Vector2();

    const handleMouseMove = (event: MouseEvent) => {
      if (!containerRef.current || !cameraRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouseRef.current!.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current!.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      mouseDirtyRef.current = true;
    };

    containerRef.current?.addEventListener('mousemove', handleMouseMove);
    return () => {
      containerRef.current?.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Dedicated click interaction handler for both Zones and AI Staged furniture
  useEffect(() => {
    const handleCanvasClick = (event: MouseEvent) => {
      if (!containerRef.current || !cameraRef.current || !sceneRef.current) return;
      
      const rect = containerRef.current.getBoundingClientRect();
      const clickX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const clickY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      
      const raycaster = raycasterRef.current || new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(clickX, clickY), cameraRef.current);
      
      const hitGroup: THREE.Object3D[] = [];
      if (componentsGroupRef.current) {
        componentsGroupRef.current.children.forEach(child => hitGroup.push(child));
      }
      const activeReconstruction = sceneRef.current.getObjectByName('ai-reconstruction');
      if (activeReconstruction) {
        const stagedGroup = activeReconstruction.getObjectByName('staged-objects-group');
        if (stagedGroup) {
          stagedGroup.children.forEach(child => hitGroup.push(child));
        }
      }

      const hits = raycaster.intersectObjects(hitGroup, true);
      if (hits.length > 0) {
        let rootMesh: THREE.Object3D | null = hits[0].object;
        while (rootMesh && !rootMesh.userData.componentData && !rootMesh.userData.stagedData) {
          rootMesh = rootMesh.parent;
        }
        
        if (rootMesh) {
          if (rootMesh.userData.componentData) {
            const comp = rootMesh.userData.componentData;
            if (onClickComponentRef.current) onClickComponentRef.current(comp);
            if (onClickStagedObjectRef.current) onClickStagedObjectRef.current(null);
          } else if (rootMesh.userData.stagedData) {
            const stagedObj = rootMesh.userData.stagedData;
            if (onClickStagedObjectRef.current) onClickStagedObjectRef.current(stagedObj);
            if (onClickComponentRef.current) onClickComponentRef.current(null);
          }
        }
      } else {
        if (onClickComponentRef.current) onClickComponentRef.current(null);
        if (onClickStagedObjectRef.current) onClickStagedObjectRef.current(null);
      }
    };

    const container = containerRef.current;
    container?.addEventListener('click', handleCanvasClick);
    return () => {
      container?.removeEventListener('click', handleCanvasClick);
    };
  }, []);

  // Double-click handler: smoothly fly camera toward clicked location on wall or floor
  useEffect(() => {
    const handleCanvasDblClick = (event: MouseEvent) => {
      if (!containerRef.current || !cameraRef.current || !sceneRef.current || !controlsRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const clickX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const clickY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(clickX, clickY), cameraRef.current);

      const activeReconstruction = sceneRef.current.getObjectByName('ai-reconstruction');
      if (!activeReconstruction) return;

      const hits = raycaster.intersectObject(activeReconstruction, true);
      if (hits.length > 0) {
        const hitPoint = hits[0].point.clone();

        const targetTarget = new THREE.Vector3(
          hitPoint.x,
          Math.max(0, hitPoint.y),
          hitPoint.z
        );

        const currentCamPos = cameraRef.current.position.clone();
        const currentTarget = controlsRef.current.target.clone();

        let offset = new THREE.Vector3().subVectors(currentCamPos, currentTarget);
        if (offset.length() < 1) {
          offset.set(20, 25, 30);
        }

        const flyDist = Math.max(25, Math.min(80, offset.length() * 0.55));
        offset.normalize().multiplyScalar(flyDist);

        const targetCamPos = targetTarget.clone().add(offset);
        if (targetCamPos.y < 3.0) {
          targetCamPos.y = 3.0;
        }

        targetCameraPosRef.current = targetCamPos;
        targetControlsTargetRef.current = targetTarget;
        animatingCameraRef.current = true;

        changeAutoCam(false);
      }
    };

    const container = containerRef.current;
    container?.addEventListener('dblclick', handleCanvasDblClick);
    return () => {
      container?.removeEventListener('dblclick', handleCanvasDblClick);
    };
  }, []);

  // Monitor dataset shifts to trigger the progressive holographic construction delay
  useEffect(() => {
    if (data && data.id !== lastPresetIdRef.current) {
      lastPresetIdRef.current = data.id;
      constructionProgressRef.current = 0.0; // Reset timer for cinematic construction entry
    }
  }, [data]);

  // Main Scene Constructor & Render Engine
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 500;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1200);
    // Position camera dynamically further back for larger preview
    camera.position.set(40, 110, 160);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = showLighting && !xRayMode;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    
    // Mount to absolute DOM Container
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.DOLLY
    };
    controls.minDistance = 20;
    controls.maxDistance = 1200;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minPolarAngle = 0.15;
    controls.zoomToCursor = true;
    controlsRef.current = controls;

    const onControlsStart = () => {
      isUserInteractingRef.current = true;
      animatingCameraRef.current = false;
      changeAutoCam(false);
    };
    const onControlsEnd = () => {
      isUserInteractingRef.current = false;
    };

    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);

    // Apply lighting configs
    applyLighting(scene, lightingMode, showLighting && !xRayMode);

    // Create central parent element
    const mainGroup = new THREE.Group();
    mainGroup.name = "ai-reconstruction";
    scene.add(mainGroup);

    // ResizeObserver setup for mobile & split page layouts
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: entryWidth, height: entryHeight } = entry.contentRect;
        if (rendererRef.current && cameraRef.current) {
          cameraRef.current.aspect = entryWidth / entryHeight;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(entryWidth, entryHeight);
        }
      }
    });
    resizeObserver.observe(containerRef.current);

    // Animation variables
    let lastTime = 0;
    let cameraAngle = 0;
    let frameId = 0;

    const animate = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;

      // Slowly increment cinematic assembly timer and apply scaling ONLY while building
      if (constructionProgressRef.current < 1.0) {
        constructionProgressRef.current = Math.min(1.0, constructionProgressRef.current + 0.012); // ~80 frames build cycle
        const buildProgress = constructionProgressRef.current;

        // Apply dynamic layout sequential assembly scaling inside render loop
        wallsListRef.current.forEach(mesh => {
          const elementStart = 0.0;
          const elementEnd = 0.40;
          if (buildProgress < elementStart) {
            mesh.scale.set(1, 0.0001, 1);
          } else if (buildProgress >= elementEnd) {
            mesh.scale.set(1, 1, 1);
          } else {
            const rawPct = (buildProgress - elementStart) / (elementEnd - elementStart);
            const easedPct = Math.sin(rawPct * Math.PI / 2);
            mesh.scale.set(1, easedPct, 1);
          }
        });

        componentsListRef.current.forEach((compGroup, idx) => {
          const startOffset = 0.25 + (idx % 8) * 0.03;
          const endOffset = startOffset + 0.35;
          if (buildProgress < startOffset) {
            compGroup.scale.set(0.0001, 0.0001, 0.0001);
          } else if (buildProgress >= endOffset) {
            compGroup.scale.set(1, 1, 1);
          } else {
            const rawPct = (buildProgress - startOffset) / (endOffset - startOffset);
            const easedPct = Math.pow(rawPct, 2);
            compGroup.scale.set(easedPct, easedPct, easedPct);
          }
        });

        detailsListRef.current.forEach((detail, idx) => {
          const startOffset = 0.55 + (idx % 12) * 0.02;
          const endOffset = Math.min(startOffset + 0.25, 1.0);
          if (buildProgress < startOffset) {
            detail.visible = false;
          } else {
            detail.visible = true;
            if (buildProgress < endOffset) {
              const rawPct = (buildProgress - startOffset) / (endOffset - startOffset);
              detail.scale.setScalar(rawPct);
            } else {
              detail.scale.setScalar(1);
            }
          }
        });
      }

      // Animate flight paths holographic elements
      if (sceneRef.current) {
        const hPlane = sceneRef.current.getObjectByName('holographic-airplane-group');
        if (hPlane) {
          const timeSec = time * 0.00015;
          const progress = timeSec % 1.0;
          
          const startX = -120, endX = 0;
          const startZ = -80, endZ = 0;
          const startY = 65, endY = 0;

          const currentX = startX + (endX - startX) * progress;
          const currentZ = startZ + (endZ - startZ) * progress;
          const currentY = startY * Math.pow(1 - progress, 1.8) + Math.sin(progress * Math.PI) * 12;

          hPlane.position.set(currentX, currentY + (explodedOffset * 0.3), currentZ);
          hPlane.rotation.y = -Math.atan2(endZ - startZ, endX - startX) + Math.PI / 2;
          hPlane.rotation.x = -0.1 + (0.28 * progress);
          
          const thruster = hPlane.getObjectByName('thruster-fire');
          if (thruster) {
            thruster.scale.set(1.0 + Math.sin(time * 0.015) * 0.2, 1.0, 1.0 + Math.cos(time * 0.015) * 0.2);
          }
        }
      }

      // Camera orbital path logic
      if (isTourActiveRef.current && cameraRef.current && controlsRef.current && tourCameraTargetRef.current && tourCameraPosRef.current) {
        const targetPos = tourCameraPosRef.current;
        const targetLook = tourCameraTargetRef.current;

        cameraRef.current.position.x += (targetPos.x - cameraRef.current.position.x) * 0.08;
        cameraRef.current.position.y += (targetPos.y - cameraRef.current.position.y) * 0.08;
        cameraRef.current.position.z += (targetPos.z - cameraRef.current.position.z) * 0.08;

        controlsRef.current.target.x += (targetLook.x - controlsRef.current.target.x) * 0.08;
        controlsRef.current.target.y += (targetLook.y - controlsRef.current.target.y) * 0.08;
        controlsRef.current.target.z += (targetLook.z - controlsRef.current.target.z) * 0.08;

        const distPos = cameraRef.current.position.distanceTo(new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z));
        const distTarget = controlsRef.current.target.distanceTo(new THREE.Vector3(targetLook.x, targetLook.y, targetLook.z));
        const timeInStep = Date.now() - stepStartTimeRef.current;

        if ((distPos < 1.0 && distTarget < 1.0) || timeInStep > 3500) {
          if (lastArrivedStepRef.current !== tourStepIndexRef.current) {
            lastArrivedStepRef.current = tourStepIndexRef.current;
            if (onTourCameraArrivedRef.current) {
              onTourCameraArrivedRef.current(tourStepIndexRef.current);
            }
          }
        }

        const nextCamName = `AI Spatial Guide Step ${tourStepIndexRef.current + 1}`;
        const now = performance.now();
        if (now - lastUiUpdateTimeRef.current > 200 && nextCamName !== lastCameraNameRef.current) {
          lastCameraNameRef.current = nextCamName;
          lastUiUpdateTimeRef.current = now;
          setActiveCamName(nextCamName);
        }
      } else if (landingModeRef.current && autoCamActiveRef.current && cameraRef.current && controlsRef.current && !isUserInteractingRef.current) {
        cameraAngle += 0.0012;
        const orbitRadius = 135;
        
        let baseCamX = Math.sin(cameraAngle) * orbitRadius;
        let baseCamZ = Math.cos(cameraAngle) * orbitRadius;
        let baseCamY = 55 + Math.sin(cameraAngle * 1.5) * 15;

        if (mouseRef.current) {
          baseCamX += mouseRef.current.x * 20;
          baseCamY += mouseRef.current.y * 12;
          baseCamZ += mouseRef.current.x * 12;
        }

        cameraRef.current.position.set(baseCamX, baseCamY, baseCamZ);
        controlsRef.current.target.set(0, -6, 0);
        const nextCamName = "Ambient Cinematic Scan";
        const now = performance.now();
        if (now - lastUiUpdateTimeRef.current > 200 && nextCamName !== lastCameraNameRef.current) {
          lastCameraNameRef.current = nextCamName;
          lastUiUpdateTimeRef.current = now;
          setActiveCamName(nextCamName);
        }
      } else if (walkthroughActiveRef.current && cameraRef.current && controlsRef.current && !isUserInteractingRef.current) {
        cameraAngle += 0.0042;
        const walkthroughRadius = 85;
        cameraRef.current.position.x = Math.sin(cameraAngle) * walkthroughRadius;
        cameraRef.current.position.z = Math.cos(cameraAngle * 0.8) * walkthroughRadius;
        cameraRef.current.position.y = 16 + Math.sin(cameraAngle) * 4;
        controlsRef.current.target.set(Math.sin(cameraAngle + 0.5) * 20, 2, Math.cos(cameraAngle) * 10);
        const nextCamName = "Neural Path walkthrough";
        const now = performance.now();
        if (now - lastUiUpdateTimeRef.current > 200 && nextCamName !== lastCameraNameRef.current) {
          lastCameraNameRef.current = nextCamName;
          lastUiUpdateTimeRef.current = now;
          setActiveCamName(nextCamName);
        }
      } else if (animatingCameraRef.current && cameraRef.current && controlsRef.current && targetCameraPosRef.current && targetControlsTargetRef.current && !isUserInteractingRef.current) {
        cameraRef.current.position.lerp(targetCameraPosRef.current, 0.08);
        controlsRef.current.target.lerp(targetControlsTargetRef.current, 0.08);

        const distPos = cameraRef.current.position.distanceTo(targetCameraPosRef.current);
        const distTarget = controlsRef.current.target.distanceTo(targetControlsTargetRef.current);

        if (distPos < 0.1 && distTarget < 0.1) {
          cameraRef.current.position.copy(targetCameraPosRef.current);
          controlsRef.current.target.copy(targetControlsTargetRef.current);
          animatingCameraRef.current = false;
        }
        const nextCamName = "Orbit Perspective";
        const now = performance.now();
        if (now - lastUiUpdateTimeRef.current > 200 && nextCamName !== lastCameraNameRef.current) {
          lastCameraNameRef.current = nextCamName;
          lastUiUpdateTimeRef.current = now;
          setActiveCamName(nextCamName);
        }
      } else {
        const nextCamName = "Orbit Perspective";
        const now = performance.now();
        if (now - lastUiUpdateTimeRef.current > 200 && nextCamName !== lastCameraNameRef.current) {
          lastCameraNameRef.current = nextCamName;
          lastUiUpdateTimeRef.current = now;
          setActiveCamName(nextCamName);
        }
      }

      const interactionSignature = `${hoveredLabelRef.current ?? 'none'}:${selectedComponentIdRef.current ?? 'none'}:${explodedOffsetRef.current.toFixed(2)}`;
      const needsHighlightPass = interactionSignature !== lastInteractionSignatureRef.current;
      const isLedBlinkPhase = (Math.floor(time / 450) % 2) === 0;

      // Rotate detailed moving features (moving walkways, escalators, baggage claim belts)
      if (componentsGroupRef.current) {
        componentsGroupRef.current.children.forEach(mesh => {
          if (mesh.userData?.componentData) {
            const comp = mesh.userData.componentData;
            const isHovered = comp.label === hoveredLabelRef.current;
            const isSelected = comp.id === selectedComponentIdRef.current;
            
            const baseY = explodedOffsetRef.current * 0.6;
            let targetY = baseY;
            let targetScale = 1.0;
            
            if (isHovered) {
              targetY = baseY + 2.2;
              targetScale = 1.08;
            } else if (isSelected) {
              targetY = baseY + 1.2;
              targetScale = 1.04;
            }
            
            if (Math.abs(mesh.position.y - targetY) > 0.01) {
              mesh.position.y += (targetY - mesh.position.y) * 0.12;
            }
            const currentScale = mesh.scale.x;
            if (Math.abs(currentScale - targetScale) > 0.005) {
              const nextScale = currentScale + (targetScale - currentScale) * 0.12;
              mesh.scale.set(nextScale, nextScale, nextScale);
            }

            if (needsHighlightPass) {
              mesh.traverse(child => {
                if (child instanceof THREE.Mesh && child.material) {
                  const mat = child.material as any;
                  if (isHovered) {
                    if (mat.emissive) {
                      mat.emissive.setHex(comp.type === 'security' ? 0xef4444 : 0x06b6d4);
                      mat.emissiveIntensity = 0.85;
                    }
                  } else if (!isSelected) {
                    if (mat.emissive) {
                      mat.emissive.setHex(0x000000);
                      mat.emissiveIntensity = 0;
                    }
                  }
                }
              });
            }
          }

          if (mesh.name.startsWith('baggage-claim')) {
            mesh.rotation.y += 0.012;
          }
          if (mesh.name === 'moving-walkway') {
            const bands = mesh.getObjectByName('walkways-band');
            if (bands) {
              bands.position.x += 0.05;
              if (bands.position.x > 5) bands.position.x = -5;
            }
          }
          if (mesh.name.startsWith('scanner')) {
            const pulseFactor = 1 + Math.sin(time * 0.008) * 0.15;
            const cyberLaser = mesh.getObjectByName('cyber-laser-curtain');
            if (cyberLaser) {
              cyberLaser.scale.set(pulseFactor, 1, pulseFactor);
            }
          }
        });
      }

      // Animate staged objects
      const activeRecon = sceneRef.current?.getObjectByName('ai-reconstruction');
      if (activeRecon) {
        const stagedGroup = activeRecon.getObjectByName('staged-objects-group');
        if (stagedGroup) {
          stagedGroup.children.forEach(mesh => {
            if (mesh.userData?.stagedData) {
              const obj = mesh.userData.stagedData;
              const isAssembling = mesh.name.startsWith('staged-assembling-');
              const isSelected = obj.id === selectedStagedObjectIdRef.current;
              const isHovered = obj.name === hoveredLabelRef.current;
              
              let targetScaleX = obj.scale.x;
              let targetScaleY = obj.scale.y;
              let targetScaleZ = obj.scale.z;
              let targetY = obj.y + (explodedOffsetRef.current * 0.6);
              
              if (isAssembling) {
                const step = 0.15;
                const newScaleX = mesh.scale.x + (obj.scale.x - mesh.scale.x) * step;
                const newScaleY = mesh.scale.y + (obj.scale.y - mesh.scale.y) * step;
                const newScaleZ = mesh.scale.z + (obj.scale.z - mesh.scale.z) * step;
                mesh.scale.set(newScaleX, newScaleY, newScaleZ);
                
                if (mesh.scale.x >= obj.scale.x * 0.95) {
                  mesh.name = `staged-object-${obj.id}`;
                }
                
                targetScaleX = mesh.scale.x;
                targetScaleY = mesh.scale.y;
                targetScaleZ = mesh.scale.z;
              }

              if (isHovered) {
                targetY += 0.8;
                targetScaleX *= 1.1;
                targetScaleY *= 1.1;
                targetScaleZ *= 1.1;
              } else if (isSelected) {
                targetY += 0.4;
                targetScaleX *= 1.05;
                targetScaleY *= 1.05;
                targetScaleZ *= 1.05;
              }

              mesh.position.y += (targetY - mesh.position.y) * 0.15;
              if (!isAssembling) {
                mesh.scale.x += (targetScaleX - mesh.scale.x) * 0.15;
                mesh.scale.y += (targetScaleY - mesh.scale.y) * 0.15;
                mesh.scale.z += (targetScaleZ - mesh.scale.z) * 0.15;
              }
            }
          });
        }
      }

      // Slowly float background starfield particles
      if (starfieldRef.current) {
        starfieldRef.current.rotation.y += 0.0003;
        starfieldRef.current.rotation.x += 0.0001;
      }

      // Slowly pulse AI neural net constellation mesh beneath the floor
      if (neuralGroupRef.current) {
        neuralGroupRef.current.rotation.y += 0.0015;
        const breathingFactor = 1 + Math.sin(time * 0.0015) * 0.04;
        neuralGroupRef.current.scale.set(breathingFactor, 1, breathingFactor);
      }

      // Animate passenger stream dots with deterministic precomputed step
      if (particlesRef.current) {
        const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
        const count = positions.length / 3;
        const tStep = (frameId % 100) * 0.01;
        
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          positions[idx + 2] += 0.38;
          
          if (positions[idx + 2] > 55) {
            positions[idx] = (((i * 37) % 115) - 57.5);
            positions[idx + 1] = 0.5 + (explodedOffsetRef.current * 0.3);
            positions[idx + 2] = -55;
          }
        }
        particlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      if (needsHighlightPass) {
        lastInteractionSignatureRef.current = interactionSignature;
      }

      frameId++;

      // Raycasting for object inspections (throttled)
      if ((frameId % 6 === 0 || mouseDirtyRef.current) && raycasterRef.current && mouseRef.current && cameraRef.current && sceneRef.current) {
        raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
        const hitGroup: THREE.Object3D[] = [];
        if (componentsGroupRef.current) {
          componentsGroupRef.current.children.forEach(child => hitGroup.push(child));
        }
        
        const activeReconstruction = sceneRef.current.getObjectByName('ai-reconstruction');
        if (activeReconstruction) {
          const stagedGroup = activeReconstruction.getObjectByName('staged-objects-group');
          if (stagedGroup) {
            stagedGroup.children.forEach(child => hitGroup.push(child));
          }
        }

        const hits = raycasterRef.current.intersectObjects(hitGroup, true);
        if (hits.length > 0) {
          let rootMesh: THREE.Object3D | null = hits[0].object;
          while (rootMesh && !rootMesh.userData.componentData && !rootMesh.userData.stagedData) {
            rootMesh = rootMesh.parent;
          }
          if (rootMesh) {
            if (rootMesh.userData.componentData) {
              const compObj: AirportComponent = rootMesh.userData.componentData;
              changeHoveredLabel(compObj.label);
              if (onHoverComponentRef.current) onHoverComponentRef.current(compObj);
              if (onHoverStagedObjectRef.current) onHoverStagedObjectRef.current(null);
            } else if (rootMesh.userData.stagedData) {
              const stagedObj: StagedObject = rootMesh.userData.stagedData;
              changeHoveredLabel(stagedObj.name);
              if (onHoverComponentRef.current) onHoverComponentRef.current(null);
              if (onHoverStagedObjectRef.current) onHoverStagedObjectRef.current(stagedObj);
            }
          }
        } else {
          changeHoveredLabel(null);
          if (onHoverComponentRef.current) onHoverComponentRef.current(null);
          if (onHoverStagedObjectRef.current) onHoverStagedObjectRef.current(null);
        }
      }

      mouseDirtyRef.current = false;
      controlsRef.current?.update();

      // Throttle rendering when scene is completely idle (nothing animating, no user interaction)
      const hasActiveAnimation = constructionProgressRef.current < 1.0 ||
        isTourActiveRef.current ||
        (landingModeRef.current && autoCamActiveRef.current) ||
        walkthroughActiveRef.current ||
        animatingCameraRef.current ||
        isUserInteractingRef.current ||
        !!particlesRef.current ||
        !!neuralGroupRef.current ||
        mouseDirtyRef.current;

      const now = performance.now();
      const timeSinceLastRender = now - lastRenderTimeRef.current;
      // Render at full speed when active; cap at ~20 fps when fully idle
      if (hasActiveAnimation || timeSinceLastRender > 50) {
        rendererRef.current?.render(scene, camera);
        lastRenderTimeRef.current = now;
      }
      requestRef.current = requestAnimationFrame(animate);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toUpperCase();
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (cameraRef.current && controlsRef.current) {
          const center = targetControlsTargetRef.current || new THREE.Vector3(0, 0, 0);
          const camPos = targetCameraPosRef.current || new THREE.Vector3(0, 160, 225);
          controlsRef.current.target.copy(center);
          cameraRef.current.position.copy(camPos);
          controlsRef.current.update();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (cameraRef.current && controlsRef.current) {
          targetControlsTargetRef.current = new THREE.Vector3(0, 0, 0);
          targetCameraPosRef.current = new THREE.Vector3(0, 160, 225);
          controlsRef.current.target.set(0, 0, 0);
          cameraRef.current.position.set(0, 160, 225);
          controlsRef.current.update();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      resizeObserver.disconnect();
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.dispose();

      // Clean up WebGL resources to prevent memory leaks and context crashes
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
      
      // Traverse scene to dispose geometries and materials
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        
        if (object.geometry) {
          object.geometry.dispose();
        }
        
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach((material) => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });
      
      // Clear DOM
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dynamic light rig setup
  const applyLighting = (scene: THREE.Scene, mode: string, enableShadows: boolean) => {
    const lightsToRemove: THREE.Object3D[] = [];
    scene.traverse(node => {
      if (node instanceof THREE.Light || node.name.includes("LightHelper")) {
        lightsToRemove.push(node);
      }
    });
    lightsToRemove.forEach(l => scene.remove(l));

    let ambientColor = 0xffffff;
    let ambientIntensity = 1.0;
    let directionalColor = 0xffffff;
    let directionalIntensity = 2.2;
    let colorTop = 0xffffff; // sky glow
    let colorBottom = 0xe2e8f0; // light grey floor bounce

    if (aegisSimulationActive) {
      if (aegisDisasterType === 'power') {
        ambientColor = 0xef4444;
        ambientIntensity = 0.25;
        directionalColor = 0x334155;
        directionalIntensity = 0.3;
        colorTop = 0x1e1b4b;
        colorBottom = 0x010103;
        scene.background = new THREE.Color(0x0f172a);
        scene.fog = new THREE.FogExp2(0x0f172a, 0.005);
      } else {
        ambientColor = 0xfecaca;
        ambientIntensity = 1.0;
        directionalColor = 0xef4444;
        directionalIntensity = 1.8;
        colorTop = 0xfca5a5;
        colorBottom = 0x0c0a09;
        scene.background = new THREE.Color(0xfef2f2);
        scene.fog = new THREE.FogExp2(0xfef2f2, 0.0015);
      }
    } else if (mode === 'morning') {
      ambientColor = 0xffffff; // Bright full ambient
      ambientIntensity = 1.0;
      directionalColor = 0xfffcf0; // Crisp warm morning sun
      directionalIntensity = 2.4;
      colorTop = 0xfff7e6; // Warm golden top sky
      colorBottom = 0xe2e8f0; // Cool grey floor bounce
      scene.background = new THREE.Color(0xfbfbfc); // Crisp, high-contrast studio white
      scene.fog = new THREE.FogExp2(0xfbfbfc, 0.0008); // Soft depth compression
    } else if (mode === 'sunset') {
      ambientColor = 0xfffcf8;
      ambientIntensity = 1.1;
      directionalColor = 0xffedd5; // Golden sunset sun
      directionalIntensity = 2.2;
      colorTop = 0xfeb080; // Warm coral peach top
      colorBottom = 0xcbd5e1; // Cool blue-slate ground bounce
      scene.background = new THREE.Color(0xfaf5f0); // Soft peach-tinted white studio
      scene.fog = new THREE.FogExp2(0xfaf5f0, 0.001);
    } else { 
      // Deep Cinematic Cyberpunk (High-contrast, next-gen smart city midnight render)
      ambientColor = 0x090b16;     // Cybernetic deep-blue ambient light
      ambientIntensity = 0.55;
      directionalColor = 0x38bdf8; // Electrifying cyan primary directional sun
      directionalIntensity = 2.8;
      colorTop = 0x070e24;         // Atmospheric midnight blue sky glow
      colorBottom = 0x020204;      // Deep reflective tarmac ground bounce
      scene.background = new THREE.Color(0x040409); // Dark cinematic cosmic studio sky
      scene.fog = new THREE.FogExp2(0x040409, 0.0035); // Dramatic volumetric-style depth fog
    }

    // Hemisphere light representing overhead sky dome and floor ground bounce
    const hemiLight = new THREE.HemisphereLight(colorTop, colorBottom, ambientIntensity);
    hemiLight.name = "hemilight";
    scene.add(hemiLight);

    // Primary directional sun light with smooth soft shadows
    const dirLight = new THREE.DirectionalLight(directionalColor, directionalIntensity);
    dirLight.position.set(75, 140, 75);
    dirLight.castShadow = enableShadows;
    dirLight.shadow.mapSize.width = enableShadows ? 1024 : 256;
    dirLight.shadow.mapSize.height = enableShadows ? 1024 : 256;
    dirLight.shadow.camera.near = 15;
    dirLight.shadow.camera.far = 340;
    
    const offset = 110;
    dirLight.shadow.camera.left = -offset;
    dirLight.shadow.camera.right = offset;
    dirLight.shadow.camera.top = offset;
    dirLight.shadow.camera.bottom = -offset;
    dirLight.shadow.bias = -0.00015; // anti-shimmer bias
    dirLight.name = "directionalLight";
    scene.add(dirLight);

    // Balanced soft fill light from opposite angle to brighten all dark crevices
    const fillLight = new THREE.DirectionalLight(0xffffff, 1.25);
    fillLight.position.set(-75, 90, -75);
    fillLight.name = "fillLight";
    scene.add(fillLight);

    // Two warm & cool architectural interior spotlights for structural highlights
    const accentSpotlight1 = new THREE.PointLight(0xfffbeb, 4.0, 160, 1.5);
    accentSpotlight1.position.set(-65, 45, -45);
    accentSpotlight1.name = "spotlight1";
    scene.add(accentSpotlight1);

    const accentSpotlight2 = new THREE.PointLight(0xe0f2fe, 4.0, 160, 1.5);
    accentSpotlight2.position.set(65, 45, 45);
    accentSpotlight2.name = "spotlight2";
    scene.add(accentSpotlight2);
  };

  // Re-build all digital twin meshes dynamically
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Flush old custom geometries
    const oldGroup = scene.getObjectByName('ai-reconstruction');
    if (oldGroup) scene.remove(oldGroup);

    const reconstructionGroup = new THREE.Group();
    reconstructionGroup.name = "ai-reconstruction";
    scene.add(reconstructionGroup);

    // Setup interactive cutting plane clipping early so all materials can reference it
    const clippingPlanes: THREE.Plane[] = [];
    if (sectionCutPlane < 100) {
      const cutX = -85 + (sectionCutPlane / 100) * 170;
      clippingPlanes.push(new THREE.Plane(new THREE.Vector3(-1, 0, 0), cutX));
      if (rendererRef.current) rendererRef.current.localClippingEnabled = true;
    } else {
      if (rendererRef.current) rendererRef.current.localClippingEnabled = false;
    }

    // 1. CREATE DIGITAL TWIN HIGH-FIDELITY ARCHITECTURAL FLOORING SYSTEM
    // Measure dynamic bounding box of the building to size the elevated terminal base plate
    let minX = -65, maxX = 65;
    let minZ = -30, maxZ = 30;
    if (data.walls && data.walls.length > 0) {
      minX = Math.min(...data.walls.flatMap(w => [w.x1, w.x2]));
      maxX = Math.max(...data.walls.flatMap(w => [w.x1, w.x2]));
      minZ = Math.min(...data.walls.flatMap(w => [w.y1, w.y2]));
      maxZ = Math.max(...data.walls.flatMap(w => [w.y1, w.y2]));
    }
    const termWidth = maxX - minX;
    const termDepth = maxZ - minZ;
    const termCenterX = (maxX + minX) / 2;
    const termCenterZ = (maxZ + minZ) / 2;

    // A. Elegant procedural polished terrazzo tile grid texture
    const createTileTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // High-end bright bone/warm-white marble base
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, 512, 512);

        // Add subtle organic marble veining
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(Math.random() * 512, 0);
          ctx.bezierCurveTo(
            Math.random() * 512, Math.random() * 250,
            Math.random() * 512, Math.random() * 250,
            Math.random() * 512, 512
          );
          ctx.stroke();
        }

        // Draw crisp fine-line ceramic tiles layout
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.0;
        const tileSize = 64; // 8x8 grid on 512px canvas
        for (let x = 0; x <= 512; x += tileSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 512);
          ctx.stroke();
        }
        for (let y = 0; y <= 512; y += tileSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(512, y);
          ctx.stroke();
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(16, 16);
      return tex;
    };

    const tileTexture = createTileTexture();

    // B. Elevated interior terminal floor slab with clean PBR marble tile material
    if (showFloor) {
      const baseFloorGeo = new THREE.BoxGeometry(termWidth + 6, 0.10, termDepth + 6);
      const baseFloorMaterial = new THREE.MeshPhysicalMaterial({
        map: tileTexture,
        roughness: 0.15,
        metalness: 0.02,
        clearcoat: 0.6,
        clearcoatRoughness: 0.1,
        side: THREE.FrontSide,
        depthWrite: true,
        depthTest: true,
        clippingPlanes: clippingPlanes
      });
      const baseFloor = new THREE.Mesh(baseFloorGeo, baseFloorMaterial);
      // Top surface of base slab sits exactly at Y = 0.000
      baseFloor.position.set(termCenterX, -0.05, termCenterZ);
      baseFloor.receiveShadow = true;
      baseFloor.name = "base-digital-floor";
      reconstructionGroup.add(baseFloor);

      // B2. Render exact extracted 2D/3D Room Polygons from Computer Vision Extracted Blueprint
      if (data.rooms && Array.isArray(data.rooms) && data.rooms.length > 0) {
        data.rooms.forEach((room, roomIdx) => {
          if (room.polygon && room.polygon.length >= 3) {
            const shape = new THREE.Shape();
            shape.moveTo(room.polygon[0].x, -room.polygon[0].y);
            for (let k = 1; k < room.polygon.length; k++) {
              shape.lineTo(room.polygon[k].x, -room.polygon[k].y);
            }
            shape.closePath();

            const roomFloorGeo = new THREE.ShapeGeometry(shape);
            const roomColors = [0x1e293b, 0x0f172a, 0x111827, 0x1e1b4b, 0x064e3b, 0x312e81];
            const roomMat = new THREE.MeshPhysicalMaterial({
              color: roomColors[roomIdx % roomColors.length],
              roughness: 0.25,
              metalness: 0.05,
              clearcoat: 0.5,
              side: THREE.DoubleSide,
              depthWrite: true,
              depthTest: true,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
              clippingPlanes: clippingPlanes
            });
            const roomFloorMesh = new THREE.Mesh(roomFloorGeo, roomMat);
            roomFloorMesh.rotation.x = -Math.PI / 2;
            roomFloorMesh.position.y = 0.002; // Positioned 2mm above base slab Y=0.000
            roomFloorMesh.renderOrder = 1;
            roomFloorMesh.receiveShadow = true;
            roomFloorMesh.name = `room-polygon-${room.id}`;
            reconstructionGroup.add(roomFloorMesh);
          }
        });
      }
    }

    // C. Exterior Airport Apron / Tarmac Floor
    const tarmacGeo = new THREE.PlaneGeometry(600, 450);
    const tarmacMat = new THREE.MeshPhysicalMaterial({
      color: 0x090a0f, // Deep graphite asphalt
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      side: THREE.FrontSide,
      depthWrite: true,
      depthTest: true,
      clippingPlanes: clippingPlanes
    });
    const tarmac = new THREE.Mesh(tarmacGeo, tarmacMat);
    tarmac.rotation.x = -Math.PI / 2;
    tarmac.position.y = -0.10; // 10cm step down from terminal slab
    tarmac.receiveShadow = true;
    tarmac.name = "airport-apron";
    reconstructionGroup.add(tarmac);

    // D. PAINTED AIRPORT TARMAC GROUND SYSTEM & GLOWING AIRFIELD GUIDANCE LIGHTS
    const yellowPaintMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
    const whitePaintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Main taxiway line running left to right on Airside (Z > 0)
    const mainTaxiwayLine = new THREE.Mesh(new THREE.PlaneGeometry(550, 0.4), yellowPaintMat);
    mainTaxiwayLine.rotation.x = -Math.PI / 2;
    mainTaxiwayLine.position.set(0, -0.14, 110);
    reconstructionGroup.add(mainTaxiwayLine);

    // Active glowing airfield centerline and edge guide systems (Cyberpunk/CS2 style)
    // Use InstancedMesh for airfield lights — dramatically reduces draw calls from 100+ to 3
    const airfieldCylinderGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.35, 8);
    const cyanNeonGlow = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const amberNeonGlow = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const deepBlueNeonGlow = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    const borderDashGeo = new THREE.PlaneGeometry(6, 0.18);
    const centerSphereGeo = new THREE.SphereGeometry(0.16, 6, 6);

    // Count iterations: x from -270 to 269 step 20 = 27 iterations
    const lightSteps: number[] = [];
    for (let x = -270; x < 270; x += 20) lightSteps.push(x);
    const nLights = lightSteps.length;

    const iAmber = new THREE.InstancedMesh(airfieldCylinderGeo, amberNeonGlow, nLights);
    const iCyan  = new THREE.InstancedMesh(airfieldCylinderGeo, cyanNeonGlow,  nLights);
    const iCenter= new THREE.InstancedMesh(centerSphereGeo,    deepBlueNeonGlow, nLights);
    const iBorderL = new THREE.InstancedMesh(borderDashGeo, whitePaintMat, nLights);
    const iBorderR = new THREE.InstancedMesh(borderDashGeo, whitePaintMat, nLights);
    // PlaneGeometry needs rotation baked via matrix
    const dashRotQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const dummy = new THREE.Matrix4();
    lightSteps.forEach((x, i) => {
      dummy.compose(new THREE.Vector3(x, -0.05, 120), new THREE.Quaternion(), new THREE.Vector3(1,1,1));
      iAmber.setMatrixAt(i, dummy);
      dummy.compose(new THREE.Vector3(x, -0.05, 100), new THREE.Quaternion(), new THREE.Vector3(1,1,1));
      iCyan.setMatrixAt(i, dummy);
      dummy.compose(new THREE.Vector3(x + 10, -0.12, 110), new THREE.Quaternion(), new THREE.Vector3(1,1,1));
      iCenter.setMatrixAt(i, dummy);
      dummy.compose(new THREE.Vector3(x, -0.14, 118), dashRotQ, new THREE.Vector3(1,1,1));
      iBorderL.setMatrixAt(i, dummy);
      dummy.compose(new THREE.Vector3(x, -0.14, 102), dashRotQ, new THREE.Vector3(1,1,1));
      iBorderR.setMatrixAt(i, dummy);
    });
    [iAmber, iCyan, iCenter, iBorderL, iBorderR].forEach(im => {
      im.instanceMatrix.needsUpdate = true;
      reconstructionGroup.add(im);
    });

    // Connect yellow guidelines and draw white parking markings at each gate
    data.components.forEach(comp => {
      if (comp.type === 'gate') {
        const lineLen = 110 - (comp.y + 5);
        if (lineLen > 0) {
          const guideLine = new THREE.Mesh(new THREE.PlaneGeometry(0.3, lineLen), yellowPaintMat);
          guideLine.rotation.x = -Math.PI / 2;
          guideLine.position.set(comp.x, -0.14, comp.y + 5 + lineLen / 2);
          reconstructionGroup.add(guideLine);

          const standLineL = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.2), whitePaintMat);
          standLineL.rotation.x = -Math.PI / 2;
          standLineL.position.set(comp.x - 4, -0.14, comp.y + 15);
          reconstructionGroup.add(standLineL);

          const standLineR = standLineL.clone();
          standLineR.position.x = comp.x + 4;
          reconstructionGroup.add(standLineR);

          const standBack = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.2), whitePaintMat);
          standBack.rotation.x = -Math.PI / 2;
          standBack.position.set(comp.x, -0.14, comp.y + 15);
          reconstructionGroup.add(standBack);
        }
      }
    });

    // E. LANDSIDE SURROUNDINGS & LANDSCAPED GARDENS
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x115e59, roughness: 0.9 }); // Darker, lush biophilic moss green
    // Grassy park beds flanking the terminal entrance
    const leftPark = new THREE.Mesh(new THREE.BoxGeometry(120, 0.1, 40), grassMat);
    leftPark.position.set(-130, -0.14, -75);
    leftPark.receiveShadow = true;
    reconstructionGroup.add(leftPark);

    const rightPark = new THREE.Mesh(new THREE.BoxGeometry(120, 0.1, 40), grassMat);
    rightPark.position.set(130, -0.14, -75);
    rightPark.receiveShadow = true;
    reconstructionGroup.add(rightPark);

    // 3D Tree generator
    const createTree = (x: number, z: number) => {
      const treeGroup = new THREE.Group();
      treeGroup.position.set(x, -0.1, z);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 3.5, 8), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
      trunk.position.y = 1.75;
      trunk.castShadow = true;
      treeGroup.add(trunk);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.8 });
      const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.0, 8), leafMat);
      leaf1.position.y = 4.0;
      leaf1.castShadow = true;
      treeGroup.add(leaf1);

      const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 8), leafMat);
      leaf2.position.y = 5.4;
      leaf2.castShadow = true;
      treeGroup.add(leaf2);

      reconstructionGroup.add(treeGroup);
    };

    // Spawn a row of trees in the gardens
    for (let i = 0; i < 4; i++) {
      createTree(-150 + i * 15, -75);
      createTree(110 + i * 15, -75);
    }

    // Solar Panel Installation arrays (Clean energy theme)
    const createSolarPanelArray = (x: number, z: number) => {
      const solarGroup = new THREE.Group();
      solarGroup.position.set(x, -0.14, z);

      // Stand
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9 }));
      stand.position.y = 0.9;
      solarGroup.add(stand);

      // Frame & Panel
      const panelBack = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 2.0), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
      const panelFace = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 1.9), new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.08,
        metalness: 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05
      }));
      panelFace.position.y = 0.05;

      const gridLines = new THREE.GridHelper(3.4, 10, 0x22d3ee, 0x334155);
      gridLines.position.y = 0.065;
      gridLines.rotation.x = Math.PI / 2;

      const pivot = new THREE.Group();
      pivot.position.y = 1.8;
      pivot.rotation.x = Math.PI / 6; // Angled skywards
      pivot.rotation.y = Math.PI / 4;
      pivot.add(panelBack);
      pivot.add(panelFace);
      pivot.add(gridLines);

      solarGroup.add(pivot);
      reconstructionGroup.add(solarGroup);
    };

    // Spawn multiple solar panels in the biophilic beds
    createSolarPanelArray(-95, -78);
    createSolarPanelArray(-75, -78);
    createSolarPanelArray(130, -78);
    createSolarPanelArray(150, -78);

    // F. FRONT DROP-OFF ASPHALT ROAD & VEHICLES
    const roadSlab = new THREE.Mesh(new THREE.PlaneGeometry(600, 20), new THREE.MeshPhysicalMaterial({
      color: 0x111115,
      roughness: 0.22,
      metalness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.15
    }));
    roadSlab.rotation.x = -Math.PI / 2;
    roadSlab.position.set(0, -0.14, -50);
    roadSlab.receiveShadow = true;
    reconstructionGroup.add(roadSlab);

    for (let x = -280; x < 280; x += 15) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.15), whitePaintMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, -0.13, -50);
      reconstructionGroup.add(dash);
    }

    // Smart Lighting Poles along roads (Sleek aerodynamic architecture)
    const createSmartLightPole = (x: number, z: number) => {
      const poleGroup = new THREE.Group();
      poleGroup.position.set(x, -0.14, z);

      // Base cylinder
      const poleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
      poleBase.position.y = 0.25;
      poleGroup.add(poleBase);

      // Upright aerodynamic column
      const poleCol = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 7.5, 8), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.15 }));
      poleCol.position.y = 3.75;
      poleGroup.add(poleCol);

      // Futuristic smart cantilever console
      const poleHead = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.3), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 }));
      poleHead.position.set(0.6, 7.5, 0);
      poleGroup.add(poleHead);

      // Vertical neon light stripe
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 5.0, 0.11), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      strip.position.set(-0.08, 4.0, 0);
      poleGroup.add(strip);

      // White LED main fixture
      const mainLed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      mainLed.position.set(0.6, 7.41, 0);
      poleGroup.add(mainLed);

      // Volumetric emission cone representation
      const coneGeo = new THREE.CylinderGeometry(0.1, 3.5, 7.4, 16, 1, true);
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide
      });
      const coneMesh = new THREE.Mesh(coneGeo, coneMat);
      coneMesh.position.set(0.6, 3.7, 0);
      poleGroup.add(coneMesh);

      reconstructionGroup.add(poleGroup);
    };

    // Instantiate smart light poles along the highway
    for (let x = -260; x <= 260; x += 65) {
      createSmartLightPole(x, -61);
    }

    // Low-poly car generator
    const createCar = (x: number, z: number, color: number) => {
      const car = new THREE.Group();
      car.position.set(x, -0.1, z);

      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.8), new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0.8 }));
      body.position.y = 0.55;
      car.add(body);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.7, 1.6), new THREE.MeshPhysicalMaterial({ color: 0x1e293b, transparent: true, opacity: 0.7 }));
      cabin.position.set(-0.2, 1.25, 0);
      car.add(cabin);

      const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 });
      for (let i = 0; i < 4; i++) {
        const wh = new THREE.Mesh(wheelGeo, wheelMat);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(i < 2 ? -1.2 : 1.2, 0.35, i % 2 === 0 ? -0.95 : 0.95);
        car.add(wh);
      }

      reconstructionGroup.add(car);
    };

    // Spawn cars on road
    createCar(-80, -48, 0xef4444); // red
    createCar(-20, -52, 0x3b82f6); // blue
    createCar(50, -48, 0xffffff);  // white

    // G. ENTRANCE PATHWAY CANOPY
    const canopyGroup = new THREE.Group();
    canopyGroup.position.set(termCenterX, -0.1, minZ - 5);

    const columnGeo = new THREE.CylinderGeometry(0.12, 0.12, 4.5, 8);
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.95, roughness: 0.1 });

    const pillL1 = new THREE.Mesh(columnGeo, metalMat);
    pillL1.position.set(-4, 2.25, -5);
    canopyGroup.add(pillL1);

    const pillR1 = pillL1.clone();
    pillR1.position.x = 4;
    canopyGroup.add(pillR1);

    const pillL2 = pillL1.clone();
    pillL2.position.z = 0;
    canopyGroup.add(pillL2);

    const pillR2 = pillR1.clone();
    pillR2.position.z = 0;
    canopyGroup.add(pillR2);

    const roofArchGeo = new THREE.BoxGeometry(9, 0.1, 6.5);
    const glassRoofMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.4,
      roughness: 0.05,
      transmission: 0.95,
      side: THREE.DoubleSide
    });
    const roofArch = new THREE.Mesh(roofArchGeo, glassRoofMat);
    roofArch.position.set(0, 4.5, -2.5);
    canopyGroup.add(roofArch);

    reconstructionGroup.add(canopyGroup);

    // H. AIRPORT AUTOMATIC SLIDING GLASS ENTRANCE DOORS
    const createAutomaticDoor = (dx: number, dz: number, rotY: number) => {
      const doorGroup = new THREE.Group();
      doorGroup.position.set(dx, 0, dz);
      doorGroup.rotation.y = rotY;

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.2 });
      const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.8, 0.15), frameMat);
      leftFrame.position.set(-2.4, 1.9, 0);
      doorGroup.add(leftFrame);

      const rightFrame = leftFrame.clone();
      rightFrame.position.x = 2.4;
      doorGroup.add(rightFrame);

      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.2, 0.15), frameMat);
      topFrame.position.set(0, 3.8, 0);
      doorGroup.add(topFrame);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.25,
        roughness: 0.05,
        transmission: 0.9,
        side: THREE.DoubleSide
      });

      const glassPaneL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.6, 0.04), glassMat);
      glassPaneL.position.set(-1.4, 1.8, 0); // open slightly
      doorGroup.add(glassPaneL);

      const glassPaneR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.6, 0.04), glassMat);
      glassPaneR.position.set(1.4, 1.8, 0); // open slightly
      doorGroup.add(glassPaneR);

      reconstructionGroup.add(doorGroup);
    };

    createAutomaticDoor(termCenterX, minZ, 0);

    // 2. ARCHITECTURAL PRESENTATION STUDIO FLOOR (PBR PLANE MESH)
    if (showGrid) {
      // Create a solid, high-fidelity plane mesh with a neutral light-grey PBR material
      // to simulate a professional architectural presentation studio floor (Keyshot/UE5 style).
      const studioFloorGeo = new THREE.PlaneGeometry(1000, 1000);
      const studioFloorMat = new THREE.MeshPhysicalMaterial({
        color: 0xdedede,          // Neutral light-grey architectural studio color
        roughness: 0.35,          // Matte-satin surface finish for smooth, soft light diffusion
        metalness: 0.05,          // Non-metallic dielectric behavior
        clearcoat: 0.4,           // Subtle polish coat to catch elegant directional highlights
        clearcoatRoughness: 0.25,
        side: THREE.DoubleSide
      });
      const studioFloor = new THREE.Mesh(studioFloorGeo, studioFloorMat);
      studioFloor.rotation.x = -Math.PI / 2;
      // Slightly elevated to sit gracefully above the tarmac ground (Y = -0.15)
      // and right under internal elements
      studioFloor.position.y = 0.02;
      studioFloor.receiveShadow = true;
      studioFloor.name = "architectural-studio-floor";
      reconstructionGroup.add(studioFloor);

      // Add a clean, very subtle accent border or soft ring to establish the presentation bounds
      const boundsGeo = new THREE.RingGeometry(180, 181, 64);
      const boundsMat = new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide
      });
      const boundsRing = new THREE.Mesh(boundsGeo, boundsMat);
      boundsRing.rotation.x = -Math.PI / 2;
      boundsRing.position.y = 0.03;
      reconstructionGroup.add(boundsRing);
    }

    applyLighting(scene, lightingMode, showLighting && !xRayMode);

    // Reset loop reference arrays for sequential assembly
    wallsListRef.current = [];
    componentsListRef.current = [];
    detailsListRef.current = [];

    // 3. DUST & SPECTRAL PARTICLES SYSTEM
    if (showAnimations && !pipelineReset) {
      const starsCount = 550;
      const starsGeo = new THREE.BufferGeometry();
      const starsPos = new Float32Array(starsCount * 3);
      for (let i = 0; i < starsCount; i++) {
        starsPos[i*3] = (Math.random() - 0.5) * 380;
        starsPos[i*3+1] = 2 + Math.random() * 110; // distributed from ground height up to sky limits
        starsPos[i*3+2] = (Math.random() - 0.5) * 380;
      }
      starsGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3));
      const starsMat = new THREE.PointsMaterial({
        color: lightingMode === 'cyberpunk' ? 0x22d3ee : (lightingMode === 'sunset' ? 0xf97316 : 0xfef08a),
        size: 1.1,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending
      });
      const starfield = new THREE.Points(starsGeo, starsMat);
      starfieldRef.current = starfield;
      reconstructionGroup.add(starfield);

      // 2. CYBER COGNITIVE NEURAL MATRIX UNDERNEATH FLAT CONCOURSE FLOOR
      const neuralGroup = new THREE.Group();
      neuralGroup.name = "neural-network-beneath";
      neuralGroup.position.y = -18; // Place deep underneath
      neuralGroupRef.current = neuralGroup;
      reconstructionGroup.add(neuralGroup);

    // Create 16 floating computational constellation nodes
    const neuralNodes: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const radius = 35 + Math.random() * 30;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const y = (Math.random() - 0.5) * 15;
      const nPos = new THREE.Vector3(x, y, z);
      neuralNodes.push(nPos);

      // Node Mesh
      const nodeGeo = new THREE.SphereGeometry(1.2, 8, 8);
      const nodeMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x06b6d4 : 0xec4899,
        transparent: true,
        opacity: 0.75,
        wireframe: true
      });
      const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
      nodeMesh.position.copy(nPos);
      neuralGroup.add(nodeMesh);
    }

    // Connect computational paths representing data analysis pathways
    for (let i = 0; i < neuralNodes.length; i++) {
      const targetIndices = [(i + 1) % neuralNodes.length, (i + 4) % neuralNodes.length];
      targetIndices.forEach(tIdx => {
        const from = neuralNodes[i];
        const to = neuralNodes[tIdx];
        const distance = from.distanceTo(to);
        const cylinderGeo = new THREE.CylinderGeometry(0.12, 0.12, distance, 4);
        const cylinderMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x0891b2 : 0xdb2777,
          transparent: true,
          opacity: 0.25
        });
        const cylinder = new THREE.Mesh(cylinderGeo, cylinderMat);
        
        // Align cylinder between endpoints
        const midPoint = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
        cylinder.position.copy(midPoint);
        const direction = new THREE.Vector3().subVectors(to, from).normalize();
        const arrow = new THREE.ArrowHelper(direction, from);
        cylinder.quaternion.copy(arrow.quaternion);
        cylinder.rotation.x += Math.PI / 2;
        neuralGroup.add(cylinder);
      });
    }
    }

    // 3. GENERATE ALL RECONSTRUCTED FLOOR PLAN WALLS
    const isExteriorWall = (w: Wall) => {
      const epsilon = 1.5;
      const onLeft = Math.abs(w.x1 - minX) < epsilon && Math.abs(w.x2 - minX) < epsilon;
      const onRight = Math.abs(w.x1 - maxX) < epsilon && Math.abs(w.x2 - maxX) < epsilon;
      const onTop = Math.abs(w.y1 - minZ) < epsilon && Math.abs(w.y2 - minZ) < epsilon;
      const onBottom = Math.abs(w.y1 - maxZ) < epsilon && Math.abs(w.y2 - maxZ) < epsilon;
      return onLeft || onRight || onTop || onBottom;
    };

    // Shared wall materials — created ONCE per scene rebuild, not once per wall
    // This reduces GPU program switches from N_walls to ~5 total
    const sharedMats = {
      xray_interior: new THREE.MeshBasicMaterial({
        color: 0x06b6d4, wireframe: true, transparent: true, opacity: 0.45,
        clippingPlanes: clippingPlanes
      }),
      xray_exterior: new THREE.MeshBasicMaterial({
        color: 0x3b82f6, wireframe: true, transparent: true, opacity: 0.45,
        clippingPlanes: clippingPlanes
      }),
      glassInterior: new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe, transparent: true, opacity: 0.35, transmission: 0.95,
        roughness: 0.02, metalness: 0.0, thickness: 0.15, clearcoat: 1.0, ior: 1.52,
        depthWrite: false, depthTest: true, side: THREE.DoubleSide,
        clippingPlanes: clippingPlanes
      }),
      solidInterior: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, roughness: 0.5, metalness: 0.05,
        clippingPlanes: clippingPlanes
      }),
      divider: new THREE.MeshStandardMaterial({
        color: 0xd97706, roughness: 0.6, metalness: 0.1,
        clippingPlanes: clippingPlanes
      }),
      concrete: new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc, roughness: 0.45, metalness: 0.05,
        clearcoat: 0.1, clearcoatRoughness: 0.9,
        clippingPlanes: clippingPlanes
      }),
    };

    if (showWalls) {
      data.walls.forEach((wall: Wall) => {
        // Respect level isolation selectors
        if (activeFloorLevel === 'ground' && wall.height > 6) return;
        if (activeFloorLevel === 'upper' && wall.height <= 6) return;

        // Boundary validation: Ensure walls do not extend beyond the detected blueprint boundaries
        const wx1 = Math.max(minX, Math.min(maxX, wall.x1));
        const wx2 = Math.max(minX, Math.min(maxX, wall.x2));
        const wy1 = Math.max(minZ, Math.min(maxZ, wall.y1));
        const wy2 = Math.max(minZ, Math.min(maxZ, wall.y2));

        const dx = wx2 - wx1;
        const dz = wy2 - wy1;
        const length = Math.sqrt(dx * dx + dz * dz);
        const angle = Math.atan2(dz, dx);
        
        const midX = (wx1 + wx2) / 2;
        const midZ = (wy1 + wy2) / 2;
        const finalHt = wall.height * heightMultiplier;

        const geometry = new THREE.BoxGeometry(length, finalHt, wall.thickness);
        
        const isExterior = isExteriorWall(wall);
        let wallMat: THREE.Material;

        // Use shared material instances (keyed by type) to avoid per-wall GPU state switches
        if (xRayMode) {
          wallMat = sharedMats.xray_interior;
          if (isExterior && wall.type !== 'glass') wallMat = sharedMats.xray_exterior;
        } else if (!isExterior && showGlass && !pipelineReset) {
          wallMat = sharedMats.glassInterior;
        } else if (!isExterior) {
          wallMat = sharedMats.solidInterior;
        } else if (wall.type === 'divider') {
          wallMat = sharedMats.divider;
        } else {
          wallMat = sharedMats.concrete;
        }

      const wallMesh = new THREE.Mesh(geometry, wallMat);
      const explodedY = (finalHt / 2) + (explodedOffset * 1.5);
      wallMesh.position.set(midX, explodedY, midZ);
      wallMesh.rotation.y = -angle;
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      reconstructionGroup.add(wallMesh);
      wallsListRef.current.push(wallMesh);

      // Render vertical structural metallic framing for non-wireframe glass facade panels
      if (!xRayMode && (wall.type === 'glass' || !isExterior)) {
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.95, roughness: 0.2, clippingPlanes: clippingPlanes });
        const pillGeo = new THREE.CylinderGeometry(0.08, 0.08, finalHt, 8);
        
        // Start pillar
        const pill1 = new THREE.Mesh(pillGeo, pillarMat);
        pill1.position.set(wx1, explodedY, wy1);
        reconstructionGroup.add(pill1);
        detailsListRef.current.push(pill1);

        // End pillar
        const pill2 = new THREE.Mesh(pillGeo, pillarMat);
        pill2.position.set(wx2, explodedY, wy2);
        reconstructionGroup.add(pill2);
        detailsListRef.current.push(pill2);

        // Mid support columns for longer spans
        if (length > 8) {
          const pillMid = new THREE.Mesh(pillGeo, pillarMat);
          pillMid.position.set(midX, explodedY, midZ);
          reconstructionGroup.add(pillMid);
          detailsListRef.current.push(pillMid);
        }
      }

      // Render thin golden fluorescent laser cap line along the roof of non-X-ray walls
      if (!xRayMode && isExterior && wall.type !== 'glass') {
        const lineGeo = new THREE.BoxGeometry(length, 0.08, wall.thickness * 1.05);
        const lineMat = new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          clippingPlanes: clippingPlanes
        });
        const roofCap = new THREE.Mesh(lineGeo, lineMat);
        roofCap.position.set(midX, finalHt + (explodedOffset * 1.5) + 0.04, midZ);
        roofCap.rotation.y = -angle;
        reconstructionGroup.add(roofCap);
        detailsListRef.current.push(roofCap);
      }
    });
    }

    // 3.b MODERN SPACE-FRAME ROOF STRUCTURE
    if (!xRayMode) {
      const roofHt = 8.0 * heightMultiplier; // ceiling sitting nicely above walls
      const roofGroup = new THREE.Group();
      roofGroup.name = "architectural-roof";
      // Exploded offset multiplier keeps it beautifully aligned in vertical assembly
      roofGroup.position.set(termCenterX, roofHt + (explodedOffset * 2.2), termCenterZ);
      
      // Elegant space-frame roof slab (semi-translucent white with glass skylight voids)
      const roofSlabGeo = new THREE.BoxGeometry(termWidth + 6, 0.3, termDepth + 6);
      const roofSlabMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.15, // Let light pass and allow users to see inside, but still represent the roof surface!
        roughness: 0.3,
        metalness: 0.1,
        clearcoat: 0.6,
        side: THREE.DoubleSide,
        clippingPlanes: clippingPlanes
      });
      const mainRoofSlab = new THREE.Mesh(roofSlabGeo, roofSlabMat);
      roofGroup.add(mainRoofSlab);
      
      // Curved steel structural roof trusses
      const trussMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2, clippingPlanes: clippingPlanes });
      const numTrusses = Math.max(5, Math.floor(termWidth / 15));
      for (let t = 0; t < numTrusses; t++) {
        const tx = minX + 3 + t * ((termWidth - 6) / (numTrusses - 1 || 1));
        
        // Truss support bar
        const trussBar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, termDepth + 4), trussMat);
        trussBar.position.set(tx - termCenterX, -0.2, 0);
        roofGroup.add(trussBar);
        
        // Curved lattice nodes (represented as a series of small diagonal struts)
        const numStruts = 12;
        for (let s = 0; s < numStruts; s++) {
          const sz = -termDepth/2 + s * (termDepth / numStruts);
          const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 4), trussMat);
          strut.rotation.x = Math.PI / 4 * (s % 2 === 0 ? 1 : -1);
          strut.position.set(tx - termCenterX, -0.6, sz + (termDepth / numStruts / 2));
          roofGroup.add(strut);
        }
      }
      
      reconstructionGroup.add(roofGroup);
      detailsListRef.current.push(roofGroup);
    }

    // 4. GENERATE CRITICAL TERMINAL CONSTELLATION NODES
    const componentsGroup = new THREE.Group();
    componentsGroupRef.current = componentsGroup;
    reconstructionGroup.add(componentsGroup);

    data.components.forEach((comp: AirportComponent) => {
      // Filter out elements based on floor isolated view
      if (activeFloorLevel === 'ground' && (comp.type === 'gate' || comp.type === 'lounge')) return;
      if (activeFloorLevel === 'upper' && (comp.type === 'baggage' || comp.type === 'checkin')) return;

      const compGroup = new THREE.Group();
      const explodedCompY = explodedOffset * 0.6;

      // Task 3: Boundary validation - Ensure the functional zone stays completely within the footprint boundaries
      const halfW = comp.width / 2;
      const halfH = comp.height / 2;
      const maxRadius = Math.sqrt(halfW * halfW + halfH * halfH);
      const margin = maxRadius + 1.2; // 1.2m wall clearance
      
      let cx = comp.x;
      let cy = comp.y; // comp.y is Z in the 3D scene
      
      if (cx < minX + margin) cx = minX + margin;
      if (cx > maxX - margin) cx = maxX - margin;
      if (cy < minZ + margin) cy = minZ + margin;
      if (cy > maxZ - margin) cy = maxZ - margin;

      compGroup.position.set(cx, explodedCompY, cy);
      compGroup.rotation.y = comp.rotation;
      compGroup.userData = { componentData: { ...comp, x: cx, y: cy } };

      const isSelected = selectedComponentId === comp.id;

      let compColor = 0x3b82f6; 
      if (comp.type === 'gate') compColor = 0x10b981; 
      if (comp.type === 'security') compColor = 0xef4444; 
      if (comp.type === 'waiting' || comp.type === 'chair') compColor = 0xf59e0b; 
      if (comp.type === 'retail') compColor = 0xec4899; 
      if (comp.type === 'baggage') compColor = 0x8b5cf6; 
      if (comp.type === 'lounge') compColor = 0x06b6d4; 
      if (comp.type === 'elevator') compColor = 0x38bdf8;
      if (comp.type === 'steps') compColor = 0xa855f7;
      if (comp.type === 'tv' || comp.type === 'board') compColor = 0x06b6d4;

      if (comp.type === 'gate') {
        // High-Fidelity Boarding Lobby Platform with steel bevel trim
        const platformGeo = new THREE.BoxGeometry(comp.width, 0.15, comp.height);
        const platformMat = new THREE.MeshStandardMaterial({ 
          color: 0xf1f5f9, // Beautiful neutral light slate gray
          roughness: 0.15, 
          metalness: 0.1,
          clippingPlanes: clippingPlanes 
        });
        const plat = new THREE.Mesh(platformGeo, platformMat);
        plat.receiveShadow = true;
        compGroup.add(plat);

        const trimGeo = new THREE.BoxGeometry(comp.width * 1.02, 0.05, comp.height * 1.02);
        const trimMat = new THREE.MeshStandardMaterial({ 
          color: 0xf1f5f9, // Bright high-polish chrome steel
          metalness: 0.98, 
          roughness: 0.08 
        });
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.y = -0.06;
        compGroup.add(trim);

        // Core gate terminal lobby: structural column frame with glass partition walls
        const frameHeight = 3.8;
        const columnMat = new THREE.MeshStandardMaterial({ 
          color: 0xe2e8f0, // Polished brushed steel support columns
          metalness: 0.95, 
          roughness: 0.2, 
          clippingPlanes: clippingPlanes 
        });
        
        // 4 structural corner columns
        for (let cx of [-0.48, 0.48]) {
          for (let cz of [-0.48, 0.48]) {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.2, frameHeight, 0.2), columnMat);
            col.position.set(comp.width * cx, frameHeight / 2, comp.height * cz);
            col.castShadow = true;
            compGroup.add(col);
          }
        }

        // Elegant glass partitions
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.15,
          transmission: 0.95,
          roughness: 0.02,
          thickness: 0.5,
          side: THREE.DoubleSide,
          clippingPlanes: clippingPlanes
        });
        const backGlass = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.94, frameHeight - 0.4, 0.05), glassMat);
        backGlass.position.set(0, frameHeight / 2, -comp.height * 0.48);
        compGroup.add(backGlass);

        // Boarding Gate Desk (Realistic Counter with dual terminals)
        const deskGeo = new THREE.BoxGeometry(2.2, 1.1, 0.9);
        const deskMat = new THREE.MeshStandardMaterial({ 
          color: 0xd97706, // Rich warm oak wood front panel
          roughness: 0.4, 
          metalness: 0.1, 
          clippingPlanes: clippingPlanes 
        });
        const desk = new THREE.Mesh(deskGeo, deskMat);
        desk.position.set(-comp.width * 0.2, 0.55, -comp.height * 0.1);
        desk.castShadow = true;
        compGroup.add(desk);

        // Desktop boarding scanner & passport reader
        const scannerBase = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.35), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        scannerBase.position.set(-comp.width * 0.2 - 0.6, 1.15, -comp.height * 0.1);
        compGroup.add(scannerBase);

        const scannerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.28), new THREE.MeshBasicMaterial({ color: 0x10b981 })); // Green scanning target
        scannerGlow.position.set(-comp.width * 0.2 - 0.6, 1.23, -comp.height * 0.1);
        compGroup.add(scannerGlow);

        // PC Monitor for gate agent
        const pcStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4), new THREE.MeshStandardMaterial({ color: 0x020617 }));
        pcStand.position.set(-comp.width * 0.2 + 0.3, 1.3, -comp.height * 0.1);
        compGroup.add(pcStand);

        const pcMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.06), new THREE.MeshStandardMaterial({ color: 0x020617 }));
        pcMonitor.position.set(-comp.width * 0.2 + 0.3, 1.5, -comp.height * 0.1);
        pcMonitor.rotation.y = -Math.PI / 12;
        compGroup.add(pcMonitor);

        const pcScreen = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.41, 0.01), new THREE.MeshBasicMaterial({ color: 0x00f2ff }));
        pcScreen.position.set(-comp.width * 0.2 + 0.3 + 0.01, 1.5, -comp.height * 0.1 + 0.032);
        pcScreen.rotation.y = -Math.PI / 12;
        compGroup.add(pcScreen);

        // Double telescopic Jetway Walkway (Steel structure with windows and tires)
        const jetwayGroup = new THREE.Group();
        jetwayGroup.position.set(comp.width * 0.25, 0, comp.height * 0.1);

        // Segment 1 (Root sleeve)
        const sleeve1Geo = new THREE.BoxGeometry(1.5, 1.9, comp.height * 0.7);
        const sleeve1Mat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.6, clippingPlanes: clippingPlanes });
        const sleeve1 = new THREE.Mesh(sleeve1Geo, sleeve1Mat);
        sleeve1.position.set(0, 1.35, comp.height * 0.35);
        sleeve1.castShadow = true;
        jetwayGroup.add(sleeve1);

        // Glass side slits for sleeve 1
        const jetGlass1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, comp.height * 0.6), glassMat);
        jetGlass1.position.set(-0.76, 1.35, comp.height * 0.35);
        jetwayGroup.add(jetGlass1);

        const jetGlass2 = jetGlass1.clone();
        jetGlass2.position.x = 0.76;
        jetwayGroup.add(jetGlass2);

        // Segment 2 (Inner extending sleeve)
        const sleeve2Geo = new THREE.BoxGeometry(1.3, 1.7, comp.height * 0.75);
        const sleeve2 = new THREE.Mesh(sleeve2Geo, sleeve1Mat);
        sleeve2.position.set(0, 1.35, comp.height * 0.72);
        sleeve2.castShadow = true;
        jetwayGroup.add(sleeve2);

        // Accordion Bellows joining section
        const bellowsGeo = new THREE.BoxGeometry(1.6, 2.0, 0.25);
        const bellowsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, clippingPlanes: clippingPlanes });
        const bellows = new THREE.Mesh(bellowsGeo, bellowsMat);
        bellows.position.set(0, 1.35, comp.height * 1.05);
        jetwayGroup.add(bellows);

        // Jetway cabin hood connection
        const cabinGeo = new THREE.BoxGeometry(1.9, 2.1, 1.2);
        const cabin = new THREE.Mesh(cabinGeo, bellowsMat);
        cabin.position.set(0, 1.35, comp.height * 1.35);
        cabin.castShadow = true;
        jetwayGroup.add(cabin);

        // Ground Support Wheels for Jetway
        const supportLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2), columnMat);
        supportLeg.position.set(0, 0.6, comp.height * 1.05);
        jetwayGroup.add(supportLeg);

        const wheelAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8), columnMat);
        wheelAxle.rotation.z = Math.PI / 2;
        wheelAxle.position.set(0, 0.15, comp.height * 1.05);
        jetwayGroup.add(wheelAxle);

        const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
        const tireGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 12);
        
        const leftTire = new THREE.Mesh(tireGeo, tireMat);
        leftTire.rotation.z = Math.PI / 2;
        leftTire.position.set(-0.4, 0.15, comp.height * 1.05);
        jetwayGroup.add(leftTire);

        const rightTire = leftTire.clone();
        rightTire.position.x = 0.4;
        jetwayGroup.add(rightTire);

        compGroup.add(jetwayGroup);

        // Neon boarding status HUD beacon pylon
        const beaconGeo = new THREE.CylinderGeometry(0.08, 0.08, 4.8, 8);
        const beaconMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, clippingPlanes: clippingPlanes });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.set(-comp.width * 0.4, 2.4, -comp.height * 0.3);
        compGroup.add(beacon);

        const beaconLight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
        beaconLight.position.set(-comp.width * 0.4, 4.8, -comp.height * 0.3);
        compGroup.add(beaconLight);

        // Floating digital neon billboard displaying flight parameters
        const boardGeo = new THREE.BoxGeometry(2.8, 1.3, 0.25);
        const boardMat = new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.7, roughness: 0.2, clippingPlanes: clippingPlanes });
        const board = new THREE.Mesh(boardGeo, boardMat);
        board.position.set(0, 4.2, -comp.height * 0.2);
        compGroup.add(board);

        // Glowing fluorescent destination text bar (FIDS panel)
        const destinationBarGeo = new THREE.BoxGeometry(2.5, 0.9, 0.05);
        const destinationBarMat = new THREE.MeshBasicMaterial({ color: 0x10b981, clippingPlanes: clippingPlanes });
        const desBar = new THREE.Mesh(destinationBarGeo, destinationBarMat);
        desBar.position.set(0, 4.2, -comp.height * 0.2 + 0.13);
        compGroup.add(desBar);

        // Detailed Airplane silhouette
        const planeGroup = new THREE.Group();
        planeGroup.position.set(0, 0.4, comp.height * 2.2);

        // 1. Central fuselage cylinder
        const bodyGeo = new THREE.CylinderGeometry(1.1, 1.1, 8.5, 12);
        const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.15, clippingPlanes: clippingPlanes });
        const bodyMesh = new THREE.Mesh(bodyGeo, aluminumMat);
        bodyMesh.rotation.x = Math.PI / 2;
        planeGroup.add(bodyMesh);

        // 2. Pointy nose cone
        const noseGeo = new THREE.ConeGeometry(1.1, 2.2, 12);
        const noseMesh = new THREE.Mesh(noseGeo, aluminumMat);
        noseMesh.rotation.x = -Math.PI / 2;
        noseMesh.position.set(0, 0, 5.35);
        planeGroup.add(noseMesh);

        // Cockpit window wrap
        const cockpitGlassGeo = new THREE.BoxGeometry(1.4, 0.4, 0.6);
        const cockpitGlassMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
        const cockpit = new THREE.Mesh(cockpitGlassGeo, cockpitGlassMat);
        cockpit.position.set(0, 0.4, 4.8);
        planeGroup.add(cockpit);

        // 3. Tapered tail section
        const tailSectionGeo = new THREE.ConeGeometry(1.1, 3.2, 12);
        const tailSection = new THREE.Mesh(tailSectionGeo, aluminumMat);
        tailSection.rotation.x = Math.PI / 2;
        tailSection.position.set(0, 0, -5.85);
        planeGroup.add(tailSection);

        // Vertical stabilizer
        const finGeo = new THREE.BoxGeometry(0.12, 2.2, 1.8);
        const fin = new THREE.Mesh(finGeo, aluminumMat);
        fin.position.set(0, 1.6, -6.5);
        fin.rotation.x = -Math.PI / 12;
        planeGroup.add(fin);

        // Horizontal stabilizers
        const stabGeo = new THREE.BoxGeometry(3.6, 0.08, 0.9);
        const stab = new THREE.Mesh(stabGeo, aluminumMat);
        stab.position.set(0, 0.1, -6.5);
        planeGroup.add(stab);

        // 4. Swept-back wings with winglets
        const wingLeftGeo = new THREE.BoxGeometry(6.5, 0.12, 1.8);
        const wingLeft = new THREE.Mesh(wingLeftGeo, aluminumMat);
        wingLeft.position.set(-3.8, -0.15, -0.8);
        wingLeft.rotation.y = -Math.PI / 8; // sweep back
        wingLeft.rotation.z = Math.PI / 24; // dihedral tilt
        planeGroup.add(wingLeft);

        const wingRightGeo = new THREE.BoxGeometry(6.5, 0.12, 1.8);
        const wingRight = new THREE.Mesh(wingRightGeo, aluminumMat);
        wingRight.position.set(3.8, -0.15, -0.8);
        wingRight.rotation.y = Math.PI / 8; // sweep back
        wingRight.rotation.z = -Math.PI / 24;
        planeGroup.add(wingRight);

        // Winglets
        const wingletLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.5), aluminumMat);
        wingletLeft.position.set(-6.8, 0.15, -1.8);
        wingletLeft.rotation.y = -Math.PI / 8;
        planeGroup.add(wingletLeft);

        const wingletRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.5), aluminumMat);
        wingletRight.position.set(6.8, 0.15, -1.8);
        wingletRight.rotation.y = Math.PI / 8;
        planeGroup.add(wingletRight);

        // 5. Twin underwing Jet Engines with glowing core
        const engineMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
        const engineGeo = new THREE.CylinderGeometry(0.48, 0.42, 1.4, 12);
        
        const engineL = new THREE.Mesh(engineGeo, engineMat);
        engineL.rotation.x = Math.PI / 2;
        engineL.position.set(-1.9, -0.6, 0.6);
        planeGroup.add(engineL);

        const exhaustGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 8), new THREE.MeshBasicMaterial({ color: 0xff4f00 }));
        exhaustGlow.rotation.x = Math.PI / 2;
        exhaustGlow.position.set(-1.9, -0.6, -0.12);
        planeGroup.add(exhaustGlow);

        const engineR = engineL.clone();
        engineR.position.x = 1.9;
        planeGroup.add(engineR);

        const exhaustGlowR = exhaustGlow.clone();
        exhaustGlowR.position.x = 1.9;
        planeGroup.add(exhaustGlowR);

        // 6. Rows of tiny passenger windows
        const winGeo = new THREE.BoxGeometry(0.1, 0.18, 0.04);
        const winMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
        for (let w = -7; w <= 7; w++) {
          if (w === 0) continue;
          const leftWin = new THREE.Mesh(winGeo, winMat);
          leftWin.position.set(-1.08, 0.15, w * 0.5);
          leftWin.rotation.y = -Math.PI / 2;
          planeGroup.add(leftWin);

          const rightWin = leftWin.clone();
          rightWin.position.x = 1.08;
          rightWin.rotation.y = Math.PI / 2;
          planeGroup.add(rightWin);
        }

        compGroup.add(planeGroup);

        // Dual Overhead flight info screen arrays (TVs)
        const tvBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8), new THREE.MeshStandardMaterial({ color: 0x334155, clippingPlanes: clippingPlanes }));
        tvBar.position.set(comp.width * 0.15, 3.2, -comp.height * 0.25);
        compGroup.add(tvBar);
        
        const tvBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.15), new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.8, clippingPlanes: clippingPlanes }));
        tvBox.position.set(comp.width * 0.15, 2.4, -comp.height * 0.25);
        tvBox.rotation.y = -Math.PI / 6;
        tvBox.rotation.x = Math.PI / 18; // tilt slight down
        compGroup.add(tvBox);

        const tvScreenMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, clippingPlanes: clippingPlanes }); // cyan glowing schedule display
        const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, 0.02), tvScreenMat);
        tvScreen.position.set(0, 0, 0.076);
        tvBox.add(tvScreen);

        // Detailed CCTV Security Camera
        const camBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2), new THREE.MeshStandardMaterial({ color: 0x475569, clippingPlanes: clippingPlanes }));
        camBase.position.set(-comp.width * 0.35, 3.8, -comp.height * 0.3);
        camBase.rotation.x = Math.PI / 2;
        compGroup.add(camBase);
        
        const camArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.4), new THREE.MeshStandardMaterial({ color: 0x334155, clippingPlanes: clippingPlanes }));
        camArm.position.set(-comp.width * 0.35, 3.8, -comp.height * 0.3 + 0.15);
        compGroup.add(camArm);
        
        const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.45), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.1, clippingPlanes: clippingPlanes }));
        camBody.position.set(-comp.width * 0.35, 3.65, -comp.height * 0.3 + 0.35);
        camBody.rotation.x = Math.PI / 6; // tilt down
        compGroup.add(camBody);

        const redLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        redLed.name = 'cctv-red-led';
        redLed.position.set(0, 0.07, 0.2);
        camBody.add(redLed);

        // Premium Gate Lobby Waiting sofa row
        const sofaS1 = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.45, 0.48, 1.0), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.1, clippingPlanes: clippingPlanes }));
        sofaS1.position.set(-comp.width * 0.22, 0.24, -comp.height * 0.28);
        compGroup.add(sofaS1);
        
        const sofaS1Back = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.45, 0.65, 0.2), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.1, clippingPlanes: clippingPlanes }));
        sofaS1Back.position.set(-comp.width * 0.22, 0.55, -comp.height * 0.28 - 0.4);
        compGroup.add(sofaS1Back);

        // 4. EMBEDDED HOLOGRAPHIC DOWN-LIGHTS (lights)
        const downLight1 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
        downLight1.position.set(-comp.width * 0.2, 1.5 + 0.901, comp.height * 0.85);
        compGroup.add(downLight1);
      } else if (comp.type === 'security') {
        // High-Fidelity Security Inspection Portal Node
        const platformGeo = new THREE.BoxGeometry(comp.width, 0.1, comp.height);
        const platformMat = new THREE.MeshStandardMaterial({ 
          color: 0xe0f2fe, // Subtle premium light blue
          roughness: 0.2, 
          metalness: 0.1, 
          clippingPlanes: clippingPlanes 
        });
        const plat = new THREE.Mesh(platformGeo, platformMat);
        plat.receiveShadow = true;
        compGroup.add(plat);

        // 1. Conveyor rollers and X-Ray luggage scanner housing
        const conveyorHeight = 0.75;
        const beltLength = comp.height * 0.45;
        const beltWidth = 1.2;

        for (let side of [-1, 1]) {
          const zOffset = side * comp.height * 0.22;
          
          // Conveyor Frame Base
          const rollerFrame = new THREE.Mesh(
            new THREE.BoxGeometry(comp.width * 0.9, conveyorHeight, beltWidth),
            new THREE.MeshStandardMaterial({ 
              color: 0xe2e8f0, // Brushed aluminum conveyor frame
              metalness: 0.95, 
              roughness: 0.2, 
              clippingPlanes: clippingPlanes 
            })
          );
          rollerFrame.position.set(0, conveyorHeight / 2, zOffset);
          rollerFrame.castShadow = true;
          compGroup.add(rollerFrame);

          // Individual rolling cylinders
          const numRollers = 16;
          const rollerGeo = new THREE.CylinderGeometry(0.04, 0.04, beltWidth * 0.98, 8);
          const rollerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.98, roughness: 0.1 });
          
          for (let r = 0; r < numRollers; r++) {
            const rx = -comp.width * 0.4 + r * (comp.width * 0.8 / (numRollers - 1));
            const roller = new THREE.Mesh(rollerGeo, rollerMat);
            roller.rotation.x = Math.PI / 2;
            roller.position.set(rx, conveyorHeight + 0.05, zOffset);
            compGroup.add(roller);
          }

          // X-Ray Screening Tunnel Chamber (Heavy enclosure in center of conveyor)
          const tunnelGeo = new THREE.BoxGeometry(2.4, 1.4, beltWidth * 1.1);
          const tunnelMat = new THREE.MeshStandardMaterial({ 
            color: 0xf8fafc, // Pristine matte-white scanner enclosure
            metalness: 0.1, 
            roughness: 0.15, 
            clippingPlanes: clippingPlanes 
          });
          const tunnel = new THREE.Mesh(tunnelGeo, tunnelMat);
          tunnel.position.set(0, conveyorHeight + 0.7, zOffset);
          tunnel.castShadow = true;
          compGroup.add(tunnel);

          // Dark Segmented Protective Lead Curtains (accordion flaps)
          const flapMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
          const numFlaps = 5;
          for (let f = 0; f < numFlaps; f++) {
            const flapZ = zOffset - (beltWidth * 0.5) + (f * beltWidth / (numFlaps - 1 || 1));
            const flapL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.18), flapMat);
            flapL.position.set(-1.21, conveyorHeight + 0.45, flapZ);
            compGroup.add(flapL);

            const flapR = flapL.clone();
            flapR.position.x = 1.21;
            compGroup.add(flapR);
          }

          // Glowing scan-chamber active indicator strip on tunnel
          const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
          lightStrip.position.set(0, conveyorHeight + 1.35, zOffset + (beltWidth * 0.551));
          compGroup.add(lightStrip);
        }

        // 2. High-Tech Millimeter-wave Body Scanners (Walkthrough)
        const archWidth = comp.width * 0.28;
        const archMat = new THREE.MeshStandardMaterial({
          color: xRayMode ? 0xef4444 : 0xf1f5f9, // Matte powder-coated white casing
          metalness: 0.85,
          roughness: 0.2,
          clippingPlanes: clippingPlanes
        });

        // Glowing glass and light columns
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.28,
          transmission: 0.75,
          roughness: 0.1,
          thickness: 0.3,
          side: THREE.DoubleSide,
          clippingPlanes: clippingPlanes
        });

        for (let j = 0; j < 2; j++) {
          const xOffset = -comp.width * 0.24 + j * (comp.width * 0.48);
          
          // Outer casing structures
          const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(archWidth * 0.5, archWidth * 0.5, 0.12, 16), archMat);
          baseRing.position.set(xOffset, 0.06, 0);
          compGroup.add(baseRing);

          const leftPill = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.4, 0.8), archMat);
          leftPill.position.set(xOffset - archWidth * 0.45, 1.2, 0);
          leftPill.castShadow = true;
          compGroup.add(leftPill);

          const rightPill = leftPill.clone();
          rightPill.position.x = xOffset + archWidth * 0.45;
          compGroup.add(rightPill);

          // Curved translucent body shield panels
          const shieldGeo = new THREE.CylinderGeometry(archWidth * 0.42, archWidth * 0.42, 2.0, 12, 1, true, -Math.PI / 3, Math.PI * 2 / 3);
          const shieldL = new THREE.Mesh(shieldGeo, glassMat);
          shieldL.position.set(xOffset, 1.1, 0);
          compGroup.add(shieldL);

          // Green scanned footprint decals inside
          const footprintL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.35), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
          footprintL.position.set(xOffset - 0.18, 0.12, 0);
          compGroup.add(footprintL);

          const footprintR = footprintL.clone();
          footprintR.position.x = xOffset + 0.18;
          compGroup.add(footprintR);

          // Status diagnostic beacon top bar
          const topBar = new THREE.Mesh(new THREE.BoxGeometry(archWidth * 1.05, 0.22, 0.82), archMat);
          topBar.position.set(xOffset, 2.4, 0);
          compGroup.add(topBar);

          const alertSiren = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16), new THREE.MeshBasicMaterial({ color: 0x10b981, clippingPlanes: clippingPlanes }));
          alertSiren.position.set(xOffset, 2.52, 0);
          compGroup.add(alertSiren);
        }

        // 3. Polished Queue barriers serpentine queue dividers
        const barrierMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.15 });
        const beltDividerMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 }); // high-contrast blue barrier
        
        const qPositions = [
          { x: -comp.width * 0.45, z: -comp.height * 0.38 },
          { x: -comp.width * 0.15, z: -comp.height * 0.38 },
          { x: comp.width * 0.15, z: -comp.height * 0.38 },
          { x: comp.width * 0.45, z: -comp.height * 0.38 },
          { x: -comp.width * 0.45, z: comp.height * 0.38 },
          { x: -comp.width * 0.15, z: comp.height * 0.38 },
          { x: comp.width * 0.15, z: comp.height * 0.38 },
          { x: comp.width * 0.45, z: comp.height * 0.38 },
        ];

        qPositions.forEach((pos) => {
          // Base
          const qBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 12), barrierMat);
          qBase.position.set(pos.x, 0.02, pos.z);
          compGroup.add(qBase);

          // Post
          const qPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8), barrierMat);
          qPost.position.set(pos.x, 0.52, pos.z);
          qPost.castShadow = true;
          compGroup.add(qPost);

          // Retractable strap tape sleeve
          const qSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
          qSleeve.position.set(pos.x, 0.92, pos.z);
          compGroup.add(qSleeve);
        });

        // Interconnect queue straps
        for (let s = 0; s < 3; s++) {
          const from = qPositions[s];
          const to = qPositions[s + 1];
          const dist = Math.abs(to.x - from.x);
          const strap = new THREE.Mesh(new THREE.BoxGeometry(dist * 0.94, 0.06, 0.01), beltDividerMat);
          strap.position.set((from.x + to.x) / 2, 0.92, from.z);
          compGroup.add(strap);

          const fromB = qPositions[s + 4];
          const toB = qPositions[s + 5];
          const strapB = new THREE.Mesh(new THREE.BoxGeometry(dist * 0.94, 0.06, 0.01), beltDividerMat);
          strapB.position.set((fromB.x + toB.x) / 2, 0.92, fromB.z);
          compGroup.add(strapB);
        }

        // 4. Operator dispatch desk (Highly Detailed wood and glass executive desk)
        const opDesk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.9), new THREE.MeshStandardMaterial({ 
          color: 0x7c2d12, // Rich mahogany wood grain frame
          roughness: 0.4, 
          metalness: 0.1,
          clippingPlanes: clippingPlanes 
        }));
        opDesk.position.set(-comp.width * 0.3, 0.5, comp.height * 0.22);
        opDesk.castShadow = true;
        compGroup.add(opDesk);

        const opDeskTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.0), new THREE.MeshPhysicalMaterial({ 
          color: 0xf8fafc, // Polished white quartz countertop
          metalness: 0.1, 
          roughness: 0.08,
          clearcoat: 1.0 
        }));
        opDeskTop.position.set(-comp.width * 0.3, 1.04, comp.height * 0.22);
        compGroup.add(opDeskTop);

        // Security monitoring TV arrays (Double diagnostic screen console)
        const monitorConsole = new THREE.Group();
        monitorConsole.position.set(-comp.width * 0.3, 1.08, comp.height * 0.22);

        for (let m = -1; m <= 1; m += 2) {
          const pcCol = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35), new THREE.MeshStandardMaterial({ 
            color: 0xe2e8f0, // Brushed chrome monitor stand 
            metalness: 0.95 
          }));
          pcCol.position.set(m * 0.4, 0.175, 0);
          monitorConsole.add(pcCol);

          const displayUnit = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.08), new THREE.MeshStandardMaterial({ 
            color: 0x1e293b, // Matte dark powder-coated frame
            roughness: 0.4 
          }));
          displayUnit.position.set(m * 0.4, 0.4, 0);
          displayUnit.rotation.y = -m * Math.PI / 16; // angled inward
          monitorConsole.add(displayUnit);

          const glScreen = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 0.01), new THREE.MeshBasicMaterial({ color: m === -1 ? 0xf43f5e : 0x00ffcc })); // telemetry screens
          glScreen.position.set(m * 0.4, 0.4, 0.041);
          glScreen.rotation.y = -m * Math.PI / 16;
          monitorConsole.add(glScreen);
        }
        compGroup.add(monitorConsole);
        
        // 5. Ergonomic Officer Swivel Chair
        const opChairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12), new THREE.MeshStandardMaterial({ 
          color: 0xf1f5f9, // Polished chrome base legs
          metalness: 0.98,
          roughness: 0.08,
          clippingPlanes: clippingPlanes 
        }));
        opChairBase.position.set(-comp.width * 0.3, 0.08, comp.height * 0.35);
        compGroup.add(opChairBase);
        
        const opChairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), new THREE.MeshStandardMaterial({ 
          color: 0xf1f5f9, 
          metalness: 0.98, 
          roughness: 0.08,
          clippingPlanes: clippingPlanes 
        }));
        opChairStem.position.set(-comp.width * 0.3, 0.28, comp.height * 0.35);
        compGroup.add(opChairStem);
        
        const opChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.65), new THREE.MeshStandardMaterial({ 
          color: 0x18181b, // Premium luxury charcoal leather seat
          roughness: 0.35, 
          clippingPlanes: clippingPlanes 
        }));
        opChairSeat.position.set(-comp.width * 0.3, 0.48, comp.height * 0.35);
        compGroup.add(opChairSeat);

        const opChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.6, 0.08), new THREE.MeshStandardMaterial({ 
          color: 0x18181b, 
          roughness: 0.35, 
          clippingPlanes: clippingPlanes 
        }));
        opChairBack.position.set(-comp.width * 0.3, 0.78, comp.height * 0.35 + 0.285);
        opChairBack.rotation.x = -Math.PI / 24;
        compGroup.add(opChairBack);

        // Adjustable headrest
        const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
        headrest.position.set(-comp.width * 0.3, 1.15, comp.height * 0.35 + 0.25);
        compGroup.add(headrest);

        // 6. Security dome monitoring camera
        const cctvDome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.95, clippingPlanes: clippingPlanes }));
        cctvDome.position.set(0, 3.8, -comp.height * 0.42);
        cctvDome.rotation.x = Math.PI; // flip lens downward
        compGroup.add(cctvDome);

        const cctvLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        cctvLed.name = 'cctv-red-led';
        cctvLed.position.set(0, 0.12, 0);
        cctvDome.add(cctvLed);

      } else if (comp.type === 'baggage') {
        // High-Fidelity Stainless Steel baggage claim carousel structure
        const platformGeo = new THREE.BoxGeometry(comp.width, 0.1, comp.height);
        const platformMat = new THREE.MeshStandardMaterial({ 
          color: 0x94a3b8, // Subtle premium slate grey
          roughness: 0.2, 
          metalness: 0.1, 
          clippingPlanes: clippingPlanes 
        });
        const plat = new THREE.Mesh(platformGeo, platformMat);
        plat.receiveShadow = true;
        compGroup.add(plat);

        // Stainless steel outer bumper shroud and slanted slide walls
        const shroudGeo = new THREE.BoxGeometry(comp.width * 1.02, 0.45, comp.height * 1.02);
        const shroudMat = new THREE.MeshStandardMaterial({ 
          color: 0xf1f5f9, // Polished bright chrome steel bumper
          metalness: 0.98, 
          roughness: 0.12, 
          clippingPlanes: clippingPlanes 
        });
        const shroud = new THREE.Mesh(shroudGeo, shroudMat);
        shroud.position.y = 0.225;
        compGroup.add(shroud);

        // Slanted interior metal slider tray
        const trayGeo = new THREE.CylinderGeometry(comp.width * 0.42, comp.width * 0.46, 0.3, 32);
        const trayMat = new THREE.MeshStandardMaterial({ 
          color: 0xe2e8f0, // Brushed stainless steel slide walls
          metalness: 0.95, 
          roughness: 0.22 
        });
        const tray = new THREE.Mesh(trayGeo, trayMat);
        tray.position.y = 0.45;
        compGroup.add(tray);

        // Segmented Slatted conveyor belt loop
        const revolvingBelt = new THREE.Group();
        revolvingBelt.name = `baggage-claim-${comp.id}`;
        revolvingBelt.position.y = 0.4;
        compGroup.add(revolvingBelt);

        // Draw individual slatted rubber/steel tiles along the perimeter
        const numSlats = 36;
        const slatGeo = new THREE.BoxGeometry(0.55, 0.05, 1.25);
        const slatMat = new THREE.MeshStandardMaterial({ 
          color: 0x1e293b, // Realistic dark slatted conveyor rubber
          roughness: 0.8, 
          metalness: 0.2 
        });
        for (let s = 0; s < numSlats; s++) {
          const angle = (s * Math.PI * 2) / numSlats;
          const radialX = Math.sin(angle) * (comp.width * 0.38);
          const radialZ = Math.cos(angle) * (comp.height * 0.38);
          
          const slat = new THREE.Mesh(slatGeo, slatMat);
          slat.position.set(radialX, 0.125, radialZ);
          slat.rotation.y = angle + Math.PI / 2;
          revolvingBelt.add(slat);
        }

        // Sloped Luggage Slide-in Delivery Chute from the wall/ceiling
        const chuteGroup = new THREE.Group();
        chuteGroup.position.set(-comp.width * 0.38, 0, -comp.height * 0.38);

        // Diagonal polished metal slider sheet
        const slideBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 4.2), shroudMat);
        slideBase.rotation.x = Math.PI / 6; // angled down
        slideBase.position.set(1.1, 1.4, 1.1);
        chuteGroup.add(slideBase);

        // Side safety guardrails for the chute
        const guardRailGeo = new THREE.BoxGeometry(0.08, 0.4, 4.2);
        const railL = new THREE.Mesh(guardRailGeo, shroudMat);
        railL.position.set(0.26, 1.5, 1.1);
        railL.rotation.x = Math.PI / 6;
        chuteGroup.add(railL);

        const railR = railL.clone();
        railR.position.x = 1.94;
        chuteGroup.add(railR);

        // Rubbery black strip exit curtain at top of chute
        const exitCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.15), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }));
        exitCurtain.position.set(1.1, 2.3, 0.1);
        chuteGroup.add(exitCurtain);

        compGroup.add(chuteGroup);

        // Add 6 highly detailed suitcases rotating on the belt
        for (let k = 0; k < 6; k++) {
          const suitcaseGeo = new THREE.BoxGeometry(1.2, 0.75, 0.5);
          const colorsList = [0xef4444, 0x0ea5e9, 0x10b981, 0xf59e0b, 0x6366f1, 0x475569];
          const suitcaseMat = new THREE.MeshStandardMaterial({ color: colorsList[k % colorsList.length], roughness: 0.4, metalness: 0.1, clippingPlanes: clippingPlanes });
          const suitcase = new THREE.Mesh(suitcaseGeo, suitcaseMat);
          suitcase.name = 'suitcase';
          suitcase.castShadow = true;
          
          const angle = (k * Math.PI * 2) / 6;
          const radialX = Math.sin(angle) * (comp.width * 0.38);
          const radialZ = Math.cos(angle) * (comp.height * 0.38);
          
          suitcase.position.set(radialX, 0.25, radialZ);
          suitcase.rotation.y = angle + Math.PI / 2;
          
          // Luggage corner bumpers
          const bumperGeo = new THREE.BoxGeometry(1.24, 0.12, 0.54);
          const bumperMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
          const bumper = new THREE.Mesh(bumperGeo, bumperMat);
          suitcase.add(bumper);

          // Luggage handle strap
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.3), bumperMat);
          handle.position.set(0, 0.4, 0);
          suitcase.add(handle);

          // Neon baggage check barcode tag loop
          const tag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.28), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          tag.position.set(0.2, 0.38, 0.2);
          suitcase.add(tag);

          revolvingBelt.add(suitcase);
        }

        // Massive multi-screen steel wireframe support structure holding dual arrivals flight boards
        const trussGroup = new THREE.Group();
        trussGroup.position.set(0, 3.2, 0);

        // Structural legs
        const legGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.2), legMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.95 });
        const leftTrussLeg = new THREE.Mesh(legGeo, legMat);
        leftTrussLeg.position.set(-2.2, -1.0, 0);
        trussGroup.add(leftTrussLeg);

        const rightTrussLeg = leftTrussLeg.clone();
        rightTrussLeg.position.x = 2.2;
        trussGroup.add(rightTrussLeg);

        // Horizontal truss bar
        const crossTruss = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4), legMat);
        crossTruss.rotation.z = Math.PI / 2;
        trussGroup.add(crossTruss);

        // Dual Arrivals flight screens
        for (let sSide of [-1, 1]) {
          const bTv = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.25, 0.2), new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.8, clippingPlanes: clippingPlanes }));
          bTv.position.set(0, 0.4, sSide * 0.18);
          bTv.rotation.x = sSide * Math.PI / 18; // tilt down toward arrivals floor
          trussGroup.add(bTv);

          // Screen display (purple glowing schedule lists)
          const bTvScr = new THREE.Mesh(new THREE.BoxGeometry(2.28, 1.12, 0.02), new THREE.MeshBasicMaterial({ color: 0xa855f7, clippingPlanes: clippingPlanes }));
          bTvScr.position.set(0, 0, sSide * 0.101);
          bTv.add(bTvScr);
        }
        compGroup.add(trussGroup);

        // Premium Lounge sofas near baggage carousel (Baggage waiting benches)
        const sofaWidth = comp.width * 0.38;
        const bSofa = new THREE.Mesh(new THREE.BoxGeometry(sofaWidth, 0.48, 1.0), new THREE.MeshStandardMaterial({ 
          color: 0xe4e4e7, // Premium cozy warm grey boucle fabric
          roughness: 0.8, 
          metalness: 0.05, 
          clippingPlanes: clippingPlanes 
        }));
        bSofa.position.set(-comp.width * 0.3, 0.24, comp.height * 0.33);
        bSofa.castShadow = true;
        compGroup.add(bSofa);

        const bSofaBack = new THREE.Mesh(new THREE.BoxGeometry(sofaWidth, 0.65, 0.2), new THREE.MeshStandardMaterial({ 
          color: 0xe4e4e7, 
          roughness: 0.8, 
          metalness: 0.05, 
          clippingPlanes: clippingPlanes 
        }));
        bSofaBack.position.set(-comp.width * 0.3, 0.55, comp.height * 0.33 + 0.4);
        compGroup.add(bSofaBack);

        // CCTV Camera
        const bCam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.38), new THREE.MeshStandardMaterial({ color: 0x334155, clippingPlanes: clippingPlanes }));
        bCam.position.set(comp.width * 0.45, 2.2, comp.height * 0.45);
        bCam.rotation.y = -Math.PI / 4;
        bCam.rotation.x = Math.PI / 8;
        compGroup.add(bCam);

        const bLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        bLed.name = 'cctv-red-led';
        bLed.position.set(0, 0.06, 0.18);
        bCam.add(bLed);

        // Flasher Signal Beacon (Purple warning strobe)
        const rotBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.24, 16), new THREE.MeshBasicMaterial({ color: 0xa855f7, clippingPlanes: clippingPlanes }));
        rotBeacon.position.set(0, 0.7, 0);
        compGroup.add(rotBeacon);

      } else if (comp.type === 'waiting' || comp.type === 'lounge') {
        const loungeColor = comp.type === 'lounge' ? 0xd0e0d5 : 0xf2ebe1; // Lounge -> Soft Green, Waiting -> Soft Beige
        const platformLounge = new THREE.Mesh(
          new THREE.BoxGeometry(comp.width, 0.1, comp.height),
          new THREE.MeshStandardMaterial({ 
            color: loungeColor, 
            roughness: 0.3, 
            metalness: 0.1, 
            clippingPlanes: clippingPlanes 
          })
        );
        compGroup.add(platformLounge);

        // Modular parallel airport wait chairs rows (only render primitive seats if staged furniture is not active)
        const hasStagedFurniture = Boolean(stagedObjects && stagedObjects.length > 0 && showFurniture);
        if (!hasStagedFurniture) {
          const seatsRowsCount = Math.max(1, Math.floor(comp.height / 3.2));
          const chairsPerRow = Math.max(2, Math.floor(comp.width / 1.3));

        for (let r = 0; r < seatsRowsCount; r++) {
          const zPos = -comp.height / 2 + (r + 0.5) * (comp.height / seatsRowsCount);
          
          // Render highly-polished metallic support crossbar
          const crossBar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, comp.width * 0.94, 8),
            new THREE.MeshStandardMaterial({ 
              color: 0xf1f5f9, // Beautiful high-polish chrome steel crossbar
              metalness: 0.98, 
              roughness: 0.08, 
              clippingPlanes: clippingPlanes 
            })
          );
          crossBar.rotation.z = Math.PI / 2;
          crossBar.position.set(0, 0.45, zPos);
          compGroup.add(crossBar);

          // Seat supporting legs with clean metal shoes
          const numLegs = comp.width > 6 ? 4 : 2;
          for (let legIdx = 0; legIdx < numLegs; legIdx++) {
            const xOffset = -comp.width * 0.44 + legIdx * (comp.width * 0.88 / (numLegs - 1 || 1));
            
            const legLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), new THREE.MeshStandardMaterial({ 
              color: 0xf1f5f9, // Polished chrome support legs
              metalness: 0.98, 
              roughness: 0.08 
            }));
            legLeg.position.set(xOffset, 0.225, zPos);
            legLeg.castShadow = true;
            compGroup.add(legLeg);

            const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.05, 8), new THREE.MeshStandardMaterial({ 
              color: 0x0c0a09, // Matte black protective rubber base shoes
              metalness: 0.1, 
              roughness: 0.9 
            }));
            shoe.position.set(xOffset, 0.025, zPos);
            compGroup.add(shoe);
          }

          // Individual modular high-back leather seats with chrome armrests
          for (let sitIdx = 0; sitIdx < chairsPerRow; sitIdx++) {
            const xPos = -comp.width * 0.44 + (sitIdx + 0.5) * (comp.width * 0.88 / chairsPerRow);
            
            // Seat bucket (curved base)
            const seatCushionGeo = new THREE.BoxGeometry(0.68, 0.08, 0.65);
            const seatCushionMat = new THREE.MeshStandardMaterial({ 
              color: isSelected ? 0x60a5fa : compColor, 
              roughness: 0.45, // Natural leather texture
              metalness: 0.05,
              clippingPlanes: clippingPlanes 
            });
            const cushion = new THREE.Mesh(seatCushionGeo, seatCushionMat);
            cushion.position.set(xPos, 0.5, zPos + 0.05);
            compGroup.add(cushion);

            // Back rest with head cushion bulge
            const backRestGeo = new THREE.BoxGeometry(0.68, 0.72, 0.08);
            const back = new THREE.Mesh(backRestGeo, seatCushionMat);
            back.position.set(xPos, 0.82, zPos - 0.24);
            back.rotation.x = -Math.PI / 18; // lean back
            compGroup.add(back);

            const headCushion = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.06), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }));
            headCushion.position.set(xPos, 1.15, zPos - 0.28);
            headCushion.rotation.x = -Math.PI / 18;
            compGroup.add(headCushion);

            // Chrome armrests flanking each seat
            const armMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.1 });
            for (let armSide of [-1, 1]) {
              const armX = xPos + armSide * 0.36;
              const armFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.45), armMat);
              armFrame.position.set(armX, 0.66, zPos - 0.02);
              compGroup.add(armFrame);

              const armCap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.48), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
              armCap.position.set(armX, 0.825, zPos - 0.02);
              compGroup.add(armCap);
            }
          }

          // Integrated Phone charging poles directly in the rows
          if (comp.width > 4) {
            const chargerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9 }));
            chargerPole.position.set(-comp.width * 0.25, 0.7, zPos + 0.4);
            compGroup.add(chargerPole);

            const usbBox = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
            usbBox.position.set(-comp.width * 0.25, 1.4, zPos + 0.4);
            compGroup.add(usbBox);

            const greenGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.21), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
            greenGlow.position.set(-comp.width * 0.25, 1.4, zPos + 0.501);
            compGroup.add(greenGlow);
          }
        }
        }

        // 1. MASSIVE FLIGHT INFORMATION & LIVE ENTERTAINMENT POLE DISPLAY (TVS)
        const loungeTvPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.0), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, clippingPlanes: clippingPlanes }));
        loungeTvPole.position.set(0, 3.0, comp.height * 0.28);
        compGroup.add(loungeTvPole);

        const loungeTv = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 0.15), new THREE.MeshStandardMaterial({ color: 0x020617, clippingPlanes: clippingPlanes }));
        loungeTv.position.set(0, 4.5, comp.height * 0.28 + 0.1);
        loungeTv.rotation.x = Math.PI / 18;
        compGroup.add(loungeTv);

        const loungeTvScr = new THREE.Mesh(new THREE.BoxGeometry(3.40, 1.6, 0.02), new THREE.MeshBasicMaterial({ color: 0xf59e0b, clippingPlanes: clippingPlanes })); // glowing yellow display
        loungeTvScr.position.set(0, 0, 0.076);
        loungeTv.add(loungeTvScr);

        // 2. CHIC COUPE CIRCULAR PREMIUM SOFAS (Sofa)
        const circularSofaGroup = new THREE.Group();
        circularSofaGroup.position.set(comp.width * 0.28, 0.1, -comp.height * 0.28);
        
        for (let cS = 0; cS < 4; cS++) {
          const angle = (cS * Math.PI * 2) / 4;
          const cushionGroup = new THREE.Group();
          cushionGroup.position.set(Math.sin(angle) * 1.5, 0.225, Math.cos(angle) * 1.5);
          cushionGroup.rotation.y = angle;

          const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.8), new THREE.MeshStandardMaterial({ 
            color: 0xfef3c7, // Premium warm cream leather
            roughness: 0.5, 
            clippingPlanes: clippingPlanes 
          }));
          cushionGroup.add(cushion);

          const armRight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.8), new THREE.MeshStandardMaterial({ 
            color: 0x78350f, // Premium polished walnut armrest
            roughness: 0.3, 
            metalness: 0.1,
            clippingPlanes: clippingPlanes 
          }));
          armRight.position.set(0.8, 0.125, 0);
          cushionGroup.add(armRight);

          const backSect = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.2), new THREE.MeshStandardMaterial({ 
            color: 0xfef3c7, // Matching luxury warm cream leather
            roughness: 0.5, 
            clippingPlanes: clippingPlanes 
          }));
          backSect.position.set(0, 0.5, -0.4);
          cushionGroup.add(backSect);

          circularSofaGroup.add(cushionGroup);
        }

        // Circular luxury glass coffee table in center
        const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 12), new THREE.MeshStandardMaterial({ 
          color: 0xd97706, // Polished high-gloss golden brass base
          metalness: 0.95, 
          roughness: 0.15,
          clippingPlanes: clippingPlanes 
        }));
        tableBase.position.y = 0.25;
        circularSofaGroup.add(tableBase);

        const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 16), new THREE.MeshPhysicalMaterial({ 
          color: 0xffffff, 
          transparent: true, 
          opacity: 0.12, 
          transmission: 0.96, 
          roughness: 0.02, 
          ior: 1.52,
          thickness: 1.0,
          clippingPlanes: clippingPlanes 
        }));
        tableTop.position.y = 0.525;
        circularSofaGroup.add(tableTop);

        // Add a small potted decorative plant on center of table
        const potGeo = new THREE.CylinderGeometry(0.12, 0.08, 0.14, 8);
        const potMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
        const pot = new THREE.Mesh(potGeo, potMat);
        pot.position.y = 0.62;
        circularSofaGroup.add(pot);

        const plantLeaves = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 }));
        plantLeaves.position.y = 0.75;
        circularSofaGroup.add(plantLeaves);

        compGroup.add(circularSofaGroup);

        // 3. PRIVATE COWORKING DESK WORKSPACE (Desks)
        const workDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.8), new THREE.MeshStandardMaterial({ 
          color: 0x7c2d12, // Rich mahogany/walnut wood table
          roughness: 0.35, 
          metalness: 0.1,
          clippingPlanes: clippingPlanes 
        }));
        workDesk.position.set(-comp.width * 0.3, 0.5, -comp.height * 0.15);
        compGroup.add(workDesk);

        const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.3), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.2 }));
        laptopBase.position.set(-comp.width * 0.3, 1.01, -comp.height * 0.15);
        compGroup.add(laptopBase);

        const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.02), new THREE.MeshBasicMaterial({ color: 0x06b6d4, clippingPlanes: clippingPlanes }));
        laptopScreen.position.set(-comp.width * 0.3, 1.15, -comp.height * 0.15 - 0.14);
        laptopScreen.rotation.x = Math.PI / 12;
        compGroup.add(laptopScreen);

        // 4. CHIC HIGH-BACK WORK SWIVEL CHAIR (Chairs)
        const focusChair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.65), new THREE.MeshStandardMaterial({ 
          color: 0x18181b, // Elegant charcoal black seat cushion
          roughness: 0.45,
          clippingPlanes: clippingPlanes 
        }));
        focusChair.position.set(-comp.width * 0.3, 0.62, -comp.height * 0.15 + 0.65);
        compGroup.add(focusChair);

        const focusChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 0.1), new THREE.MeshStandardMaterial({ 
          color: 0x18181b, 
          roughness: 0.45,
          clippingPlanes: clippingPlanes 
        }));
        focusChairBack.position.set(-comp.width * 0.3, 1.0, -comp.height * 0.15 + 0.955);
        compGroup.add(focusChairBack);

        // 5. ARTISTIC SPHERICAL DOWN-LIGHTS BULB (lights)
        const lightLine = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.0), new THREE.MeshStandardMaterial({ color: 0x111827 }));
        lightLine.position.set(-comp.width * 0.3, 4.0, -comp.height * 0.15);
        compGroup.add(lightLine);

        const lightBulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a, clippingPlanes: clippingPlanes }));
        lightBulb.position.set(-comp.width * 0.3, 2.5, -comp.height * 0.15);
        compGroup.add(lightBulb);

        const bulbSpot = new THREE.PointLight(0xfef9c3, 0.8, 15);
        bulbSpot.position.set(-comp.width * 0.3, 2.3, -comp.height * 0.15);
        compGroup.add(bulbSpot);

        // 6. AREA OVERLOOK CCTV SECURITY RECORDER (CCTVS)
        const lCam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.4), new THREE.MeshStandardMaterial({ color: 0x475569, clippingPlanes: clippingPlanes }));
        lCam.position.set(comp.width * 0.48, 3.8, comp.height * 0.48);
        lCam.rotation.y = -Math.PI / 4;
        lCam.rotation.x = Math.PI / 6;
        compGroup.add(lCam);

        const lCamLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
        lCamLed.name = 'cctv-red-led';
        lCamLed.position.set(0, 0.05, 0.18);
        lCam.add(lCamLed);

      } else if (comp.type === 'retail') {
        // High-Fidelity Luxury Duty-Free Retail Plaza
        const labelLower = (comp.label || '').toLowerCase();
        const isFoodCourt = labelLower.includes('food') || labelLower.includes('dine') || labelLower.includes('dining') || labelLower.includes('cafe') || labelLower.includes('coffee') || labelLower.includes('bar') || labelLower.includes('restaurant') || labelLower.includes('bistro') || labelLower.includes('grill');
        const retailColor = isFoodCourt ? 0xeacdc3 : 0xe8d0b5; // Soft Terracotta vs Warm Wood
        const foundation = new THREE.Mesh(
          new THREE.BoxGeometry(comp.width, 0.1, comp.height),
          new THREE.MeshPhysicalMaterial({ 
            color: retailColor, 
            roughness: isFoodCourt ? 0.35 : 0.5, 
            metalness: 0.1, 
            clearcoat: isFoodCourt ? 0.5 : 0.2, 
            clearcoatRoughness: 0.2, 
            clippingPlanes: clippingPlanes 
          })
        );
        compGroup.add(foundation);

        // Luxury structural glass store enclosures (Front storefront glass)
        const shopHt = 4.2;
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff, // Pristine clear glass partition
          transparent: true,
          opacity: 0.12,
          roughness: 0.02,
          transmission: 0.96,
          thickness: 1.0,
          side: THREE.DoubleSide,
          clippingPlanes: clippingPlanes
        });

        // Left wall, right wall, back wall glass panels
        const backGlass = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.96, shopHt, 0.08), glassMat);
        backGlass.position.set(0, shopHt / 2 + 0.05, -comp.height * 0.48);
        compGroup.add(backGlass);

        const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, shopHt, comp.height * 0.96), glassMat);
        leftGlass.position.set(-comp.width * 0.48, shopHt / 2 + 0.05, 0);
        compGroup.add(leftGlass);

        const rightGlass = leftGlass.clone();
        rightGlass.position.x = comp.width * 0.48;
        compGroup.add(rightGlass);

        // Interior product merchandising shelves (Premium Backlit towers)
        const shelfsCount = 3;
        const woodMat = new THREE.MeshStandardMaterial({ 
          color: 0x7c2d12, // Luxury walnut wood shelving frames
          roughness: 0.35, 
          metalness: 0.1 
        });
        const shelfGlassMat = new THREE.MeshPhysicalMaterial({ 
          color: 0xffffff, 
          transparent: true, 
          opacity: 0.15, 
          transmission: 0.95, 
          roughness: 0.02 
        });

        for (let shIdx = 0; shIdx < shelfsCount; shIdx++) {
          const shelfZ = -comp.height * 0.24 + shIdx * (comp.height * 0.24);
          const shelfX = -comp.width * 0.2;
          
          // Outer structural side pillars
          const leftPill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.8), woodMat);
          leftPill.position.set(shelfX - 0.9, 1.2, shelfZ);
          compGroup.add(leftPill);

          const rightPill = leftPill.clone();
          rightPill.position.x = shelfX + 0.9;
          compGroup.add(rightPill);

          // Wood back panel
          const backWood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.4, 0.04), woodMat);
          backWood.position.set(shelfX, 1.2, shelfZ - 0.38);
          compGroup.add(backWood);

          // Glass shelves containing colored luxury merchandise boxes
          for (let sLevel = 1; sLevel <= 3; sLevel++) {
            const sHt = sLevel * 0.6;
            const glassSlab = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.04, 0.72), shelfGlassMat);
            glassSlab.position.set(shelfX, sHt, shelfZ);
            compGroup.add(glassSlab);

            // Merchandise packages (perfume bottles/watches)
            for (let itemIdx = 0; itemIdx < 4; itemIdx++) {
              const itemX = shelfX - 0.6 + itemIdx * 0.4;
              const itemColor = [0xdb2777, 0xf59e0b, 0x0ea5e9, 0x10b981][(shIdx + sLevel + itemIdx) % 4];
              const merch = new THREE.Mesh(
                new THREE.BoxGeometry(0.18, 0.24, 0.18),
                new THREE.MeshStandardMaterial({ color: itemColor, roughness: 0.1, metalness: 0.7 })
              );
              merch.position.set(itemX, sHt + 0.12, shelfZ);
              compGroup.add(merch);
            }
          }

          // Glowing shelf strip-lighting
          const shelfSpot = new THREE.PointLight(0xfcb6d0, 0.7, 8);
          shelfSpot.position.set(shelfX, 2.3, shelfZ);
          compGroup.add(shelfSpot);
        }

        // Glowing luxury brand fascia canopy overhead
        const brandCanopy = new THREE.Mesh(
          new THREE.BoxGeometry(comp.width * 0.85, 0.5, comp.height * 0.4),
          new THREE.MeshStandardMaterial({ 
            color: 0xe2e8f0, // Polished brushed steel/titanium canopy
            roughness: 0.15, 
            metalness: 0.95, 
            clippingPlanes: clippingPlanes 
          })
        );
        brandCanopy.position.set(0, shopHt, 0);
        compGroup.add(brandCanopy);

        const neonGlow = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.82, 0.05, comp.height * 0.38), new THREE.MeshBasicMaterial({ color: 0xdb2777 }));
        neonGlow.position.set(0, shopHt - 0.24, 0);
        compGroup.add(neonGlow);

        // 1. CHIC ADVERTISING PANELS / PROMO DISPLAY WALLS (TVS)
        const retailTv = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.1), new THREE.MeshStandardMaterial({ color: 0x020617, clippingPlanes: clippingPlanes }));
        retailTv.position.set(-comp.width * 0.32, 2.4, -comp.height * 0.32);
        retailTv.rotation.y = Math.PI / 4;
        compGroup.add(retailTv);

        const retailTvScr = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.88, 0.01), new THREE.MeshBasicMaterial({ color: 0xec4899, clippingPlanes: clippingPlanes })); // luxury pink ad screens
        retailTvScr.position.set(0, 0, 0.051);
        retailTv.add(retailTvScr);

        // 2. CENTRAL CASH REGISTER CONSOLE COUNTER (Desks)
        const checkDesk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 0.85, 1.0, 16), 
          new THREE.MeshStandardMaterial({ 
            color: 0x7c2d12, // Refined walnut wood grain chassis
            roughness: 0.4, 
            metalness: 0.1, 
            clippingPlanes: clippingPlanes 
          })
        );
        checkDesk.position.set(comp.width * 0.26, 0.5, comp.height * 0.2);
        checkDesk.castShadow = true;
        compGroup.add(checkDesk);

        const registerScreen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.04), new THREE.MeshBasicMaterial({ color: 0xf472b6, clippingPlanes: clippingPlanes }));
        registerScreen.position.set(comp.width * 0.26, 1.15, comp.height * 0.2);
        registerScreen.rotation.y = -Math.PI / 6;
        registerScreen.rotation.x = Math.PI / 12;
        compGroup.add(registerScreen);

        const receiptPrinter = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.2), new THREE.MeshStandardMaterial({ color: 0x1c1917 }));
        receiptPrinter.position.set(comp.width * 0.26 - 0.2, 1.08, comp.height * 0.2 + 0.2);
        compGroup.add(receiptPrinter);

        // 3. HEIGHT-ADJUSTABLE BAR STOOL CHAIR (Chairs)
        const stoolBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0x3b3f46 }));
        stoolBase.position.set(comp.width * 0.28, 0.06, comp.height * 0.35);
        compGroup.add(stoolBase);

        const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 8), new THREE.MeshStandardMaterial({ color: 0xd6d3d1, metalness: 0.95 }));
        stoolStem.position.set(comp.width * 0.28, 0.35, comp.height * 0.35);
        compGroup.add(stoolStem);

        const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4, clippingPlanes: clippingPlanes }));
        stoolSeat.position.set(comp.width * 0.28, 0.65, comp.height * 0.35);
        compGroup.add(stoolSeat);

        // 4. CEILING DOMED CCTV SYSTEM FOR ASSET PROTECTION (CCTVS)
        const rCam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.35), new THREE.MeshStandardMaterial({ color: 0x1c1917, clippingPlanes: clippingPlanes }));
        rCam.position.set(0, shopHt - 0.25, 0);
        rCam.rotation.x = Math.PI / 4;
        compGroup.add(rCam);

        const rLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        rLed.name = 'cctv-red-led';
        rLed.position.set(0, 0.05, 0.16);
        rCam.add(rLed);

        // 5. INTENSE NEON BRAND SPOTLIGHT STRIPS (lights)
        const trackSpot = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.8, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xec4899 }));
        trackSpot.position.set(0, shopHt - 0.15, -comp.height * 0.1);
        compGroup.add(trackSpot);

      } else if (comp.type === 'checkin') {
        // High-Fidelity Custom Wood Checkin Desks with Bag-Drop Scales and Queue Lines
        const platformGeo = new THREE.BoxGeometry(comp.width, 0.1, comp.height);
        const platformMat = new THREE.MeshStandardMaterial({ 
          color: 0xe2e8f0, // Subtle premium light grey
          roughness: 0.25, 
          metalness: 0.1, 
          clippingPlanes: clippingPlanes 
        });
        const plat = new THREE.Mesh(platformGeo, platformMat);
        plat.receiveShadow = true;
        compGroup.add(plat);

        // Warm wood-paneled counters with sleek silver trim
        const deskMain = new THREE.Mesh(
          new THREE.BoxGeometry(comp.width, 1.1, comp.height * 0.4),
          new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.4, metalness: 0.2, clippingPlanes: clippingPlanes })
        );
        deskMain.position.set(0, 0.55, -comp.height * 0.22);
        deskMain.castShadow = true;
        compGroup.add(deskMain);

        // Counter tops in premium solid surface Corian slate
        const deskTop = new THREE.Mesh(
          new THREE.BoxGeometry(comp.width * 1.02, 0.08, comp.height * 0.44),
          new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.1, metalness: 0.2 })
        );
        deskTop.position.set(0, 1.14, -comp.height * 0.22);
        compGroup.add(deskTop);

        // Visual check-in operator monitors
        const monitorCount = Math.max(2, Math.floor(comp.width / 2.5));
        for (let m = 0; m < monitorCount; m++) {
          const xMonitorOffset = -comp.width * 0.4 + (m + 0.5) * (comp.width * 0.8) / monitorCount;
          
          // 1. Baggage scales and conveyors next to each desk position
          const scaleX = xMonitorOffset + 0.55;
          if (scaleX < comp.width * 0.48) {
            // Low flat scale plate
            const scalePlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.85), new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.8, roughness: 0.2 }));
            scalePlate.position.set(scaleX, 0.025, -comp.height * 0.22);
            compGroup.add(scalePlate);

            // Miniature scale readout display pole
            const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65), new THREE.MeshStandardMaterial({ color: 0xd6d3d1, metalness: 0.9 }));
            sPole.position.set(scaleX + 0.2, 0.35, -comp.height * 0.36);
            compGroup.add(sPole);

            const sReadout = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.04), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
            sReadout.position.set(scaleX + 0.2, 0.68, -comp.height * 0.36);
            compGroup.add(sReadout);
          }

          // Agent Terminal Monitor
          const monitorCol = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32), new THREE.MeshStandardMaterial({ color: 0x1e1b4b }));
          monitorCol.position.set(xMonitorOffset, 1.34, -comp.height * 0.22);
          compGroup.add(monitorCol);

          const screenGeo = new THREE.BoxGeometry(0.55, 0.38, 0.04);
          const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ color: 0x00f2ff, clippingPlanes: clippingPlanes }));
          screen.position.set(xMonitorOffset, 1.53, -comp.height * 0.22);
          compGroup.add(screen);

          // Keyboards and Passport reader scanner widgets
          const kbGeo = new THREE.BoxGeometry(0.35, 0.02, 0.15);
          const kb = new THREE.Mesh(kbGeo, new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.8 }));
          kb.position.set(xMonitorOffset, 1.19, -comp.height * 0.15);
          compGroup.add(kb);

          // Ticket ticket stub printer
          const ticketBox = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.15), new THREE.MeshStandardMaterial({ color: 0x1c1917 }));
          ticketBox.position.set(xMonitorOffset - 0.25, 1.25, -comp.height * 0.22);
          compGroup.add(ticketBox);

          // 2. ERGONOMIC SWIVEL CHAIRS FOR DESK CLERKS (Chairs)
          const clerkChairSeat = new THREE.Mesh(
            new THREE.BoxGeometry(0.58, 0.08, 0.58),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, clippingPlanes: clippingPlanes })
          );
          clerkChairSeat.position.set(xMonitorOffset, 0.48, -comp.height * 0.42);
          compGroup.add(clerkChairSeat);

          const clerkChairBack = new THREE.Mesh(
            new THREE.BoxGeometry(0.58, 0.55, 0.08),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, clippingPlanes: clippingPlanes })
          );
          clerkChairBack.position.set(xMonitorOffset, 0.78, -comp.height * 0.42 - 0.25);
          compGroup.add(clerkChairBack);

          const clerkChairStem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, clippingPlanes: clippingPlanes })
          );
          clerkChairStem.position.set(xMonitorOffset, 0.225, -comp.height * 0.42);
          compGroup.add(clerkChairStem);

          // 3. SLEEK LIGHT EMITTERS OVER MONITORS (glowing informational airline headers)
          const infoHeader = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 0.1), new THREE.MeshStandardMaterial({ color: 0x020617 }));
          infoHeader.position.set(xMonitorOffset, 2.3, -comp.height * 0.35);
          compGroup.add(infoHeader);

          const infoGlow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.28, 0.02), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
          infoGlow.position.set(xMonitorOffset, 2.3, -comp.height * 0.35 + 0.051);
          infoHeader.add(infoGlow);

          const infoHanger = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8), new THREE.MeshStandardMaterial({ color: 0x475569 }));
          infoHanger.position.set(xMonitorOffset, 2.8, -comp.height * 0.35);
          compGroup.add(infoHanger);
        }

        // 4. POLE MOUNT CCTV SYSTEM OVERLOOKING QUEUES (CCTVS)
        const checkinCam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.45), new THREE.MeshStandardMaterial({ color: 0x1e293b, clippingPlanes: clippingPlanes }));
        checkinCam.position.set(-comp.width * 0.42, 2.8, comp.height * 0.42);
        checkinCam.rotation.y = Math.PI / 4;
        checkinCam.rotation.x = Math.PI / 10;
        compGroup.add(checkinCam);

        const checkinCamLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        checkinCamLed.name = 'cctv-red-led';
        checkinCamLed.position.set(0, 0.065, 0.2);
        checkinCam.add(checkinCamLed);

        // Chrome stanchion ropes serpentine queues
        const postMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.1 });
        const ropeMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 }); // elegant deep blue velvet ropes
        const partitionsCount = 3;

        for (let pIdx = 0; pIdx < partitionsCount; pIdx++) {
          const xRopePos = -comp.width * 0.4 + pIdx * (comp.width * 0.4);
          
          // Floor posts
          for (let postIdx = 0; postIdx < 3; postIdx++) {
            const zRopePos = 0.5 + postIdx * (comp.height * 0.35);
            
            // Heavy circular base
            const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 12), postMat);
            postBase.position.set(xRopePos, 0.015, zRopePos);
            compGroup.add(postBase);

            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8), postMat);
            post.position.set(xRopePos, 0.6, zRopePos);
            post.castShadow = true;
            compGroup.add(post);

            const crown = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), postMat);
            crown.position.set(xRopePos, 1.2, zRopePos);
            compGroup.add(crown);

            // Connect sagging velvet stanchion ropes
            if (postIdx > 0) {
              const previousZ = 0.5 + (postIdx - 1) * (comp.height * 0.35);
              const distance = zRopePos - previousZ;
              
              // Segmented slightly sagged path representing soft heavy rope loop
              const ropeSegs = 6;
              for (let s = 0; s < ropeSegs; s++) {
                const ratio = s / (ropeSegs - 1);
                const segZ = previousZ + ratio * distance;
                // Sag formula: y goes down slightly in the middle of stanchion span
                const sagFactor = Math.sin(ratio * Math.PI) * 0.15;
                const segY = 1.08 - sagFactor;

                const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, distance / (ropeSegs - 1 || 1) * 1.05, 8), ropeMat);
                seg.position.set(xRopePos, segY, segZ);
                seg.rotation.x = Math.PI / 2;
                compGroup.add(seg);
              }
            }
          }
        }

      } else if (comp.type === 'elevator') {
        // High-Fidelity Glass Elevator Tower with vertical car and frame
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.9, roughness: 0.2 });
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, roughness: 0.1, clippingPlanes: clippingPlanes });
        
        // 4 Corner vertical posts
        const postGeo = new THREE.BoxGeometry(0.2, 5.0, 0.2);
        const p1 = new THREE.Mesh(postGeo, frameMat); p1.position.set(-comp.width/2, 2.5, -comp.height/2); compGroup.add(p1);
        const p2 = new THREE.Mesh(postGeo, frameMat); p2.position.set(comp.width/2, 2.5, -comp.height/2); compGroup.add(p2);
        const p3 = new THREE.Mesh(postGeo, frameMat); p3.position.set(-comp.width/2, 2.5, comp.height/2); compGroup.add(p3);
        const p4 = new THREE.Mesh(postGeo, frameMat); p4.position.set(comp.width/2, 2.5, comp.height/2); compGroup.add(p4);

        // Glass walls
        const wallG = new THREE.BoxGeometry(comp.width, 5.0, 0.05);
        const gw1 = new THREE.Mesh(wallG, glassMat); gw1.position.set(0, 2.5, -comp.height/2); compGroup.add(gw1);
        const gw2 = new THREE.Mesh(wallG, glassMat); gw2.position.set(0, 2.5, comp.height/2); compGroup.add(gw2);
        const wallSide = new THREE.BoxGeometry(0.05, 5.0, comp.height);
        const gw3 = new THREE.Mesh(wallSide, glassMat); gw3.position.set(-comp.width/2, 2.5, 0); compGroup.add(gw3);

        // Elevator Car inside
        const carGeo = new THREE.BoxGeometry(comp.width * 0.7, 3.2, comp.height * 0.7);
        const carMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });
        const car = new THREE.Mesh(carGeo, carMat);
        car.position.set(0, 2.2, 0);
        compGroup.add(car);

        // Car ceiling LED
        const led = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.4, 0.05, comp.height * 0.4), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
        led.position.set(0, 3.82, 0);
        compGroup.add(led);

      } else if (comp.type === 'steps') {
        // Multi-tier staircase steps going up to mezzanine level with metal handrails
        const stairWidth = comp.width;
        const stairHeight = 2.8;
        const stepsCount = 12;
        const stairMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.2, clippingPlanes: clippingPlanes });
        
        for (let s = 0; s < stepsCount; s++) {
          const stepDepth = comp.height / stepsCount;
          const stepW = stairWidth;
          const stepH = (stairHeight / stepsCount) * (s + 1);
          const stepZ = -comp.height / 2 + s * stepDepth + stepDepth / 2;

          const stepBox = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH, stepDepth * 1.05), stairMat);
          stepBox.position.set(0, stepH / 2, stepZ);
          compGroup.add(stepBox);
        }

        // Handrails on both sides
        const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.95, roughness: 0.1 });
        const rail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, comp.height * 1.2, 8), railMat);
        rail1.position.set(-stairWidth / 2 + 0.1, 1.8, 0);
        rail1.rotation.x = -Math.PI / 6;
        compGroup.add(rail1);

        const rail2 = rail1.clone();
        rail2.position.set(stairWidth / 2 - 0.1, 1.8, 0);
        compGroup.add(rail2);

      } else if (comp.type === 'chair') {
        // High-End Airport Waiting Seating Array (Curved ergonomic cushions, chrome beam, rubber shoes)
        const hasStaged = Boolean(stagedObjects && stagedObjects.length > 0 && showFurniture);
        if (!hasStaged) {
          const rowCount = Math.max(1, Math.min(3, Math.floor(comp.height / 2.0)));
          const leatherMat = new THREE.MeshStandardMaterial({ 
            color: 0x1e293b, // Luxury dark charcoal airport leather
            roughness: 0.35, 
            metalness: 0.2, 
            clippingPlanes: clippingPlanes 
          });
          const chromeMat = new THREE.MeshStandardMaterial({ 
            color: 0x94a3b8, 
            metalness: 0.95, 
            roughness: 0.1 
          });

          for (let r = 0; r < rowCount; r++) {
            const rowZ = rowCount === 1 ? 0 : -comp.height * 0.3 + r * (comp.height * 0.6 / (rowCount - 1 || 1));
            
            // Continuous polished aluminum crossbeam
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, comp.width * 0.88, 8), chromeMat);
            beam.rotation.z = Math.PI / 2;
            beam.position.set(0, 0.44, rowZ);
            compGroup.add(beam);

            // Sturdy support legs
            const numLegs = comp.width > 5.0 ? 3 : 2;
            for (let l = 0; l < numLegs; l++) {
              const legX = -comp.width * 0.38 + l * (comp.width * 0.76 / (numLegs - 1 || 1));
              const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.55), chromeMat);
              leg.position.set(legX, 0.22, rowZ);
              compGroup.add(leg);
            }

            // Individual ergonomic contoured seats
            const seatsInRow = Math.max(2, Math.floor(comp.width / 1.3));
            for (let sc = 0; sc < seatsInRow; sc++) {
              const seatX = -comp.width * 0.4 + (sc + 0.5) * (comp.width * 0.8) / seatsInRow;

              const seatPad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.62), leatherMat);
              seatPad.position.set(seatX, 0.48, rowZ);
              compGroup.add(seatPad);

              const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.08), leatherMat);
              backrest.position.set(seatX, 0.74, rowZ - 0.28);
              backrest.rotation.x = -Math.PI / 18;
              compGroup.add(backrest);
            }
          }
        }

      } else if (comp.type === 'tv' || comp.type === 'board') {
        // Flight Information Display Boards / large LED screens with glowing text panels
        const isBoard = comp.type === 'board';
        const panelW = comp.width;
        const panelH = isBoard ? 2.2 : 1.4;
        
        // Mounting pole / brackets
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.2 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2), poleMat);
        pole.position.set(0, 2.6, 0);
        compGroup.add(pole);

        // Screen bezel
        const bezelGeo = new THREE.BoxGeometry(panelW, panelH, 0.12);
        const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
        const bezel = new THREE.Mesh(bezelGeo, bezelMat);
        bezel.position.set(0, 2.8, 0);
        compGroup.add(bezel);

        // Glowing screen face
        const screenGeo = new THREE.BoxGeometry(panelW * 0.94, panelH * 0.88, 0.04);
        const screenMat = new THREE.MeshBasicMaterial({ color: isBoard ? 0x0284c7 : 0x0ea5e9, clippingPlanes: clippingPlanes });
        const screenFace = new THREE.Mesh(screenGeo, screenMat);
        screenFace.position.set(0, 2.8, 0.07);
        compGroup.add(screenFace);

        // Information text indicator lines (simulated flight rows)
        const rowLinesCount = isBoard ? 5 : 2;
        for (let rl = 0; rl < rowLinesCount; rl++) {
          const lineY = 2.8 + (panelH * 0.32) - rl * (panelH * 0.22);
          const lineGeo = new THREE.BoxGeometry(panelW * 0.84, 0.08, 0.02);
          const lineMat = new THREE.MeshBasicMaterial({ color: rl === 0 ? 0xfacc15 : 0xf8fafc });
          const lineMesh = new THREE.Mesh(lineGeo, lineMat);
          lineMesh.position.set(0, lineY, 0.085);
          compGroup.add(lineMesh);
        }

      } else if (comp.type === 'restroom') {
        // High-end Architectural Airport Restroom Facility with privacy walls and illuminated entrance
        const tileBaseMat = new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          roughness: 0.2,
          metalness: 0.1,
          clippingPlanes: clippingPlanes
        });
        const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(comp.width, 0.1, comp.height), tileBaseMat);
        compGroup.add(floorMesh);

        // Privacy partition walls
        const wallMat = new THREE.MeshStandardMaterial({
          color: 0x334155,
          roughness: 0.35,
          metalness: 0.2,
          clippingPlanes: clippingPlanes
        });
        const wallH = 2.6;

        // Back wall
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(comp.width, wallH, 0.16), wallMat);
        backWall.position.set(0, wallH / 2, -comp.height / 2 + 0.08);
        compGroup.add(backWall);

        // Side walls
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, wallH, comp.height), wallMat);
        leftWall.position.set(-comp.width / 2 + 0.08, wallH / 2, 0);
        compGroup.add(leftWall);

        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, wallH, comp.height), wallMat);
        rightWall.position.set(comp.width / 2 - 0.08, wallH / 2, 0);
        compGroup.add(rightWall);

        // Front privacy baffle screen with central doorway opening
        const baffleW = (comp.width - 1.4) / 2;
        if (baffleW > 0.4) {
          const baffleL = new THREE.Mesh(new THREE.BoxGeometry(baffleW, wallH, 0.12), wallMat);
          baffleL.position.set(-comp.width / 2 + baffleW / 2, wallH / 2, comp.height / 2 - 0.06);
          compGroup.add(baffleL);

          const baffleR = new THREE.Mesh(new THREE.BoxGeometry(baffleW, wallH, 0.12), wallMat);
          baffleR.position.set(comp.width / 2 - baffleW / 2, wallH / 2, comp.height / 2 - 0.06);
          compGroup.add(baffleR);
        }

        // Illuminated cyan restroom indicator beacon cube above entrance
        const signMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
        const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.32, 0.1), signMat);
        signBox.position.set(0, wallH - 0.2, comp.height / 2 + 0.02);
        compGroup.add(signBox);

      } else {
        // Generic architectural components fallback: modern frosted glass pavilion plinth
        const genericMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.3,
          metalness: 0.6,
          clippingPlanes: clippingPlanes
        });
        const genericMesh = new THREE.Mesh(new THREE.BoxGeometry(comp.width, 0.15, comp.height), genericMat);
        genericMesh.position.y = 0.075;
        compGroup.add(genericMesh);

        // Translucent glass enclosure perimeter
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.25,
          roughness: 0.1,
          transmission: 0.85,
          clippingPlanes: clippingPlanes
        });
        const enclosure = new THREE.Mesh(new THREE.BoxGeometry(comp.width * 0.98, 1.6, comp.height * 0.98), glassMat);
        enclosure.position.y = 0.9;
        compGroup.add(enclosure);
      }

      // Render selection diagnostic glow orbital cylinder ring
      if (isSelected) {
        const cylinderRingGeo = new THREE.CylinderGeometry(comp.width * 0.8, comp.width * 0.8, 0.3, 32);
        const ringGlowMat = new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.75,
          wireframe: true,
          clippingPlanes: clippingPlanes
        });
        const glowGrid = new THREE.Mesh(cylinderRingGeo, ringGlowMat);
        glowGrid.position.y = 0.08;
        compGroup.add(glowGrid);
      }

      // Add modern fluorescent micro-coordinate markers at component corners
      const tagGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      const tagMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const tag1 = new THREE.Mesh(tagGeo, tagMat);
      tag1.position.set(-comp.width / 2, 0.1, -comp.height / 2);
      compGroup.add(tag1);
      
      const tag2 = tag1.clone();
      tag2.position.set(comp.width / 2, 0.1, comp.height / 2);
      compGroup.add(tag2);

      componentsGroup.add(compGroup);
      componentsListRef.current.push(compGroup);
    });

    // 5. GENERATE INTERACTIVE CHAIRSRows & EXTRA ESCALATORS IF FURNITURE OPT MODE IS ENABLED
    if (furnitureOptMode) {
      // Intelligently determine placement vectors of extra furniture pieces inside main walkway channels
      const extraFills = [
        { x: -35, y: 0, type: 'bench', label: 'Opt benches T1-01' },
        { x: 35, y: 0, type: 'bench', label: 'Opt benches T2-02' },
        { x: 0, y: -8, type: 'info', label: 'Neon Info Station Terminal' },
        { x: -18, y: 15, type: 'escalator', label: 'Interactive Fast Escalator North' },
        { x: 18, y: 15, type: 'escalator', label: 'Interactive Fast Escalator South' },
      ];

      extraFills.forEach((fill, fIdx) => {
        const itemGroup = new THREE.Group();
        itemGroup.position.set(fill.x, explodedOffset * 0.4, fill.y);

        if (fill.type === 'bench') {
          // Double-Sided central walk lounge row
          const baseBar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9 }));
          baseBar.rotation.z = Math.PI / 2;
          baseBar.position.y = 0.45;
          itemGroup.add(baseBar);

          for (let s = 0; s < 5; s++) {
            const sx = -4.0 + s * 2.0;
            const cushion1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 }));
            cushion1.position.set(sx, 0.5, -0.5);
            itemGroup.add(cushion1);

            const cushion1Back = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.1), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 }));
            cushion1Back.position.set(sx, 0.85, -0.9);
            itemGroup.add(cushion1Back);

            // opposing seat facing opposite direction
            const cushion2 = cushion1.clone();
            cushion2.position.z = 0.5;
            itemGroup.add(cushion2);

            const cushion2Back = cushion1Back.clone();
            cushion2Back.position.z = 0.9;
            itemGroup.add(cushion2Back);
          }
        } else if (fill.type === 'escalator') {
          // Spectacular Diagonal Escalator model with neon walk steps
          itemGroup.name = 'moving-walkway';
          const sideGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
          const stairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9 });

          // Structural escalator walls
          const stepBase = new THREE.Mesh(new THREE.BoxGeometry(12, 0.4, 2.2), stairMat);
          stepBase.rotation.z = -Math.PI / 6; // 30 degrees angle
          stepBase.position.set(0, 3.0, 0);
          itemGroup.add(stepBase);

          const leftGlassBalustrade = new THREE.Mesh(new THREE.BoxGeometry(12, 1.8, 0.08), sideGlassMat);
          leftGlassBalustrade.rotation.z = -Math.PI / 6;
          leftGlassBalustrade.position.set(0, 3.8, 1.15);
          itemGroup.add(leftGlassBalustrade);

          const rightGlassBalustrade = leftGlassBalustrade.clone();
          rightGlassBalustrade.position.z = -1.15;
          itemGroup.add(rightGlassBalustrade);

          // Moving step bands indicator
          const bandGeo = new THREE.BoxGeometry(1.2, 0.12, 1.95);
          const bandMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true });
          const walkwaysBand = new THREE.Mesh(bandGeo, bandMat);
          walkwaysBand.name = 'walkways-band';
          walkwaysBand.position.set(0, 3.3, 0);
          itemGroup.add(walkwaysBand);

        } else if (fill.type === 'info') {
          // Circular futuristic glowing information desk kiosk
          const circularCounter = new THREE.Mesh(
            new THREE.CylinderGeometry(4.0, 4.0, 1.4, 32, 1, true),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, side: THREE.DoubleSide })
          );
          circularCounter.position.y = 0.7;
          itemGroup.add(circularCounter);

          const centerPillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.8, 0.8, 8, 16),
            new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.9 })
          );
          centerPillar.position.y = 4.0;
          itemGroup.add(centerPillar);

          // Massive floating holographic halo sphere
          const haloGeo = new THREE.RingGeometry(3.5, 4.2, 32);
          const haloMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, side: THREE.DoubleSide, transparent: true, opacity: 0.75, wireframe: true });
          const halo = new THREE.Mesh(haloGeo, haloMat);
          halo.rotation.x = Math.PI / 2;
          halo.position.set(0, 4.5, 0);
          itemGroup.add(halo);
        }

        reconstructionGroup.add(itemGroup);
        componentsListRef.current.push(itemGroup);
      });
    }

    // 6. GENERATE CONNECTOR WAYPOINTS & PASSENGER ROUTES
    if (showPaths && data.nodes && data.edges) {
      const lineConnectionMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.60,
        linewidth: 2,
        clippingPlanes: clippingPlanes
      });

      // Render connected graph linkages
      data.edges.forEach(edge => {
        const fromNode = data.nodes.find(n => n.id === edge.from);
        const toNode = data.nodes.find(n => n.id === edge.to);

        if (fromNode && toNode) {
          const pathLineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(fromNode.x, 0.42 + (explodedOffset * 0.3), fromNode.y),
            new THREE.Vector3(toNode.x, 0.42 + (explodedOffset * 0.3), toNode.y),
          ]);
          const connectionLine = new THREE.Line(pathLineGeo, lineConnectionMat);
          reconstructionGroup.add(connectionLine);
          detailsListRef.current.push(connectionLine);
        }
      });

      // Render structural node markers
      data.nodes.forEach(node => {
        let nodeColor = 0x60a5fa;
        if (node.type === 'security') nodeColor = 0xef4444;
        if (node.type === 'gate') nodeColor = 0x10b981;

        const sphereMesh = new THREE.Mesh(
          new THREE.SphereGeometry(1.2, 16, 16),
          new THREE.MeshBasicMaterial({
            color: nodeColor,
            transparent: true,
            opacity: 0.85,
            clippingPlanes: clippingPlanes
          })
        );
        sphereMesh.position.set(node.x, 0.6 + (explodedOffset * 0.3), node.y);
        reconstructionGroup.add(sphereMesh);
        detailsListRef.current.push(sphereMesh);

        // Rotating ring indicating active waypoint calculation
        const ringTorus = new THREE.Mesh(
          new THREE.RingGeometry(1.9, 2.22, 16),
          new THREE.MeshBasicMaterial({ color: nodeColor, side: THREE.DoubleSide, clippingPlanes: clippingPlanes })
        );
        ringTorus.rotation.x = Math.PI / 2;
        ringTorus.position.set(node.x, 0.12 + (explodedOffset * 0.3), node.y);
        reconstructionGroup.add(ringTorus);
        detailsListRef.current.push(ringTorus);
      });
    }

    // 7. EMIT PASSENGER STREAM PARTICLES (Active crowd flow simulation)
    if (showPaths) {
      const densityCount = 110;
      const ptsGeometry = new THREE.BufferGeometry();
      const ptsPositions = new Float32Array(densityCount * 3);

      for (let i = 0; i < densityCount; i++) {
        ptsPositions[i * 3] = (Math.random() - 0.5) * 115;
        ptsPositions[i * 3 + 1] = 0.5 + (explodedOffset * 0.3);
        ptsPositions[i * 3 + 2] = (Math.random() - 0.5) * 65;
      }

      ptsGeometry.setAttribute('position', new THREE.BufferAttribute(ptsPositions, 3));
      const particlesMat = new THREE.PointsMaterial({
        color: 0xf59e0b, // Amber glowing passenger trajectories
        size: 1.1,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
      });
      const ptsCloud = new THREE.Points(ptsGeometry, particlesMat);
      particlesRef.current = ptsCloud;
      reconstructionGroup.add(ptsCloud);
    }

    // 8. COGNITIVE THERMAL DENSITY PASSENGER HEATMAP GRADIENTS
    if (showHeatmap) {
      const thermalZones = [
        { x: -45, z: -27, intensity: 1.8, radius: 12.5, color: 0xef4444 }, // Check-in Area Heavy Dwells
        { x: 0, z: -22, intensity: 2.1, radius: 17.5, color: 0xef4444 },  // Security bottleneck
        { x: 0, z: 5, intensity: 1.5, radius: 21, color: 0xf59e0b },    // Luxury Retail Atrium center
        { x: -50, z: -18, intensity: 1.3, radius: 11, color: 0x10b981 },  // Gate Wait Seating Pier West
        { x: 45, z: 18, intensity: 1.3, radius: 11.5, color: 0x10b981 }    // Gate Wait Seating Pier East
      ];

      thermalZones.forEach(zone => {
        const zonePlate = new THREE.Mesh(
          new THREE.CylinderGeometry(zone.radius, zone.radius, 0.45, 32),
          new THREE.MeshBasicMaterial({
            color: zone.color,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            clippingPlanes: clippingPlanes
          })
        );
        zonePlate.position.set(zone.x, 0.15 + (explodedOffset * 0.1), zone.z);
        reconstructionGroup.add(zonePlate);
        detailsListRef.current.push(zonePlate);

        const borderHalo = new THREE.Mesh(
          new THREE.RingGeometry(zone.radius - 1.2, zone.radius + 0.8, 32),
          new THREE.MeshBasicMaterial({
            color: zone.color,
            transparent: true,
            opacity: 0.48,
            side: THREE.DoubleSide,
            clippingPlanes: clippingPlanes
          })
        );
        borderHalo.rotation.x = Math.PI / 2;
        borderHalo.position.set(zone.x, 0.2 + (explodedOffset * 0.1), zone.z);
        reconstructionGroup.add(borderHalo);
        detailsListRef.current.push(borderHalo);
      });
    }

    // 9. COGNITIVE SAFETY EMERGENCY ESCAPE TUBE ROUTINGS
    if (showEvacRoutes) {
      const escapePointsArray1 = [
        new THREE.Vector3(-55, 0.38 + (explodedOffset * 0.2), 25),
        new THREE.Vector3(-38, 0.38 + (explodedOffset * 0.2), 25),
        new THREE.Vector3(-12, 0.38 + (explodedOffset * 0.2), 28),
        new THREE.Vector3(0, 0.38 + (explodedOffset * 0.2), 33), // West safety egress fire exit
      ];
      
      const escapePointsArray2 = [
        new THREE.Vector3(55, 0.38 + (explodedOffset * 0.2), -25),
        new THREE.Vector3(32, 0.38 + (explodedOffset * 0.2), -20),
        new THREE.Vector3(12, 0.38 + (explodedOffset * 0.2), -20),
        new THREE.Vector3(0, 0.38 + (explodedOffset * 0.2), -33), // East safety egress fire exit
      ];

      const drawLuminousSafetyTube = (coordinates: THREE.Vector3[], colorValue: number) => {
        const catmullCurve = new THREE.CatmullRomCurve3(coordinates);
        const tubeGeo = new THREE.TubeGeometry(catmullCurve, 32, 0.65, 8, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: colorValue,
          transparent: true,
          opacity: 0.78,
          wireframe: true,
          clippingPlanes: clippingPlanes
        });
        const safetyTubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        reconstructionGroup.add(safetyTubeMesh);
        detailsListRef.current.push(safetyTubeMesh);
        
        // Safety final beacon sphere
        const egressSphere = new THREE.Mesh(
          new THREE.SphereGeometry(2.8, 16, 16),
          new THREE.MeshBasicMaterial({
            color: colorValue,
            transparent: true,
            opacity: 0.85,
            wireframe: true,
            clippingPlanes: clippingPlanes
          })
        );
        egressSphere.position.copy(coordinates[coordinates.length - 1]);
        reconstructionGroup.add(egressSphere);
        detailsListRef.current.push(egressSphere);
      };

      drawLuminousSafetyTube(escapePointsArray1, 0x10b981); // western escape channel
      drawLuminousSafetyTube(escapePointsArray2, 0x10b981); // eastern escape channel
    }

    // 10. ADVANCED VOLUMETRIC SCATTERING LASERS AT VERTEX WAYPOINTS
    if (showPaths && data.nodes) {
      data.nodes.forEach((node, nIdx) => {
        const laserHt = 100;
        const beamGeo = new THREE.CylinderGeometry(0.08, 0.24, laserHt, 8, 1, true);
        
        let laserColor = 0x22d3ee; // default cyan
        if (node.type === 'security') laserColor = 0xf43f5e; // fuchsia
        if (node.type === 'gate') laserColor = 0x10b981; // emerald green

        const beamMat = new THREE.MeshBasicMaterial({
          color: laserColor,
          transparent: true,
          opacity: 0.14 + (Math.sin(nIdx) * 0.03),
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          clippingPlanes: clippingPlanes
        });
        const laserBeam = new THREE.Mesh(beamGeo, beamMat);
        laserBeam.position.set(node.x, (laserHt / 2) + (explodedOffset * 0.3), node.y);
        reconstructionGroup.add(laserBeam);
        detailsListRef.current.push(laserBeam);

        // Add small point light at the laser base for beautiful localized bounce light shadows
        const smallSpot = new THREE.PointLight(laserColor, 0.45, 15);
        smallSpot.position.set(node.x, 1.2 + (explodedOffset * 0.3), node.y);
        reconstructionGroup.add(smallSpot);
      });
    }

    // 11. DYNAMIC PARABOLIC RUNWAY LANDING FLIGHT ARCS & AIRCRAFT
    if (landingMode) {
      const arcPoints: THREE.Vector3[] = [];
      const startX = -120, endX = 0;
      const startZ = -80, endZ = 0;
      const startY = 65, endY = 0;

      // Draw the static glowing glide path line
      for (let step = 0; step <= 50; step++) {
        const t = step / 50;
        const curX = startX + (endX - startX) * t;
        const curZ = startZ + (endZ - startZ) * t;
        const curY = startY * Math.pow(1 - t, 1.8) + Math.sin(t * Math.PI) * 12;
        arcPoints.push(new THREE.Vector3(curX, curY + (explodedOffset * 0.3), curZ));
      }

      const catCurve = new THREE.CatmullRomCurve3(arcPoints);
      const glideTubeGeo = new THREE.TubeGeometry(catCurve, 64, 0.25, 8, false);
      const glideMat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.38,
        wireframe: true,
        clippingPlanes: clippingPlanes
      });
      const glideMesh = new THREE.Mesh(glideTubeGeo, glideMat);
      reconstructionGroup.add(glideMesh);
      detailsListRef.current.push(glideMesh);

      // Parent container group for airplane to be animated
      const airplaneGroup = new THREE.Group();
      airplaneGroup.name = 'holographic-airplane-group';
      
      // Fuselage (point cone)
      const fuselageGeo = new THREE.ConeGeometry(1.6, 6.0, 8);
      const fuselageMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.75,
        wireframe: true,
        clippingPlanes: clippingPlanes
      });
      const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
      fuselage.rotation.x = Math.PI / 2; // orient forward
      airplaneGroup.add(fuselage);

      // Wings
      const wingsGeo = new THREE.BoxGeometry(7.5, 0.15, 1.4);
      const wingsMain = new THREE.Mesh(wingsGeo, fuselageMat);
      airplaneGroup.add(wingsMain);

      // Tail fins
      const tailFinGeo = new THREE.BoxGeometry(0.15, 1.8, 1.0);
      const tailFin = new THREE.Mesh(tailFinGeo, fuselageMat);
      tailFin.position.set(0, 0.9, -2.4);
      airplaneGroup.add(tailFin);

      // Glowing Thruster Flame
      const flameGeo = new THREE.ConeGeometry(0.65, 1.8, 8);
      const flameMat = new THREE.MeshBasicMaterial({
        color: 0xf97316, // hot orange flame
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      });
      const thrusterFlame = new THREE.Mesh(flameGeo, flameMat);
      thrusterFlame.name = 'thruster-fire';
      thrusterFlame.position.set(0, 0, -3.4);
      thrusterFlame.rotation.x = -Math.PI / 2;
      airplaneGroup.add(thrusterFlame);

      reconstructionGroup.add(airplaneGroup);
      detailsListRef.current.push(airplaneGroup);
    }

    // 9. ATLAS AI NAVIGATION ROUTE DRAWING
    if (atlasRoute && atlasRoute.pathPoints && atlasRoute.pathPoints.length > 1) {
      const pointsArray = atlasRoute.pathPoints.map(p => new THREE.Vector3(p.x, 0.45 + (explodedOffset * 0.3), p.y));
      const curve = new THREE.CatmullRomCurve3(pointsArray);
      const curvePoints = curve.getPoints(80);
      const pathGeo = new THREE.BufferGeometry().setFromPoints(curvePoints);
      
      const routeColor = atlasRoute.color ? new THREE.Color(atlasRoute.color) : new THREE.Color(0x3b82f6);

      const lineMat = new THREE.LineBasicMaterial({
        color: routeColor,
        linewidth: 4,
        transparent: true,
        opacity: 0.95,
        clippingPlanes: clippingPlanes
      });

      const line = new THREE.Line(pathGeo, lineMat);
      line.name = "atlas-navigation-path";
      reconstructionGroup.add(line);
      detailsListRef.current.push(line);

      // Create glowing start and destination spatial markers
      pointsArray.forEach((pt, pIdx) => {
        if (pIdx === 0 || pIdx === pointsArray.length - 1) {
          const ringGeo = new THREE.RingGeometry(2.5, 3.2, 32);
          const ringMat = new THREE.MeshBasicMaterial({
            color: pIdx === 0 ? 0x818cf8 : 0xef4444, // Indigo start, red destination
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.82
          });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.copy(pt);
          ring.position.y += 0.05;
          reconstructionGroup.add(ring);
          detailsListRef.current.push(ring);

          if (pIdx === pointsArray.length - 1) {
            // High-contrast cone mesh pin pointing down at destination
            const coneGeo = new THREE.ConeGeometry(1.6, 5.0, 16);
            const coneMat = new THREE.MeshBasicMaterial({
              color: 0xef4444,
              wireframe: false
            });
            const cone = new THREE.Mesh(coneGeo, coneMat);
            cone.position.copy(pt);
            cone.position.y += 3.5;
            cone.rotation.x = Math.PI; // point downwards
            reconstructionGroup.add(cone);
            detailsListRef.current.push(cone);
          }
        }
      });
    }

    // 9.b AI STAGED FURNITURE AND OPERATIONAL INFRASTRUCTURE OBJECTS (Refactored to isolated useEffect below)
    if (false) {
      const oldStagedGroup = reconstructionGroup.getObjectByName('staged-objects-group');
      if (oldStagedGroup) reconstructionGroup.remove(oldStagedGroup);

      if (stagedObjects && stagedObjects.length > 0) {
      const stagedGroup = new THREE.Group();
      stagedGroup.name = "staged-objects-group";
      reconstructionGroup.add(stagedGroup);

      stagedObjects.forEach((obj, idx) => {
        // Is it visible according to staging progress?
        if (stagingActive && idx > (stagingProgressCount || 0)) {
          return; // not yet assembled
        }

        const objGroup = new THREE.Group();
        const explodedObjY = obj.y + (explodedOffset * 0.6);
        objGroup.position.set(obj.x, explodedObjY, obj.z);
        objGroup.rotation.y = obj.rotation;
        objGroup.userData = { stagedData: obj };
        
        const isSelected = selectedStagedObjectId === obj.id;

        // Give it an animated name if assembling, else normal scale
        if (stagingActive && idx === (stagingProgressCount || 0)) {
          objGroup.name = `staged-assembling-${obj.id}`;
          objGroup.scale.set(0.0001, 0.0001, 0.0001);
        } else {
          objGroup.name = `staged-object-${obj.id}`;
          objGroup.scale.set(obj.scale.x, obj.scale.y, obj.scale.z);
        }

        let geometryBuilt = false;
        
        if (obj.type === 'bench' || obj.type === 'gatebench' || obj.type === 'bagbench') {
          // PREMIUM AIRPORT BENCH: Multiple curved seat pads on a chrome crossbar
          const seatColor = obj.type === 'gatebench' ? 0x10b981 : (obj.type === 'bagbench' ? 0x4f46e5 : 0x06b6d4);
          
          // Crossbar
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, obj.dimensions.width * 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 }));
          bar.rotation.z = Math.PI / 2;
          bar.position.y = 0.45;
          objGroup.add(bar);
          
          // Legs
          for (let l = 0; l < 2; l++) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.6), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 }));
            leg.position.set(l === 0 ? -obj.dimensions.width * 0.4 : obj.dimensions.width * 0.4, 0.225, 0);
            objGroup.add(leg);
          }
          
          // Seat pads
          const numSeats = obj.capacity || 3;
          for (let s = 0; s < numSeats; s++) {
            const seatX = -obj.dimensions.width * 0.38 + s * (obj.dimensions.width * 0.76 / (numSeats - 1 || 1));
            
            const pad = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.5), new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.3 }));
            pad.position.set(seatX, 0.5, 0);
            objGroup.add(pad);
            
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.08), new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.3 }));
            back.position.set(seatX, 0.725, -0.21);
            back.rotation.x = -Math.PI / 18;
            objGroup.add(back);
          }
          geometryBuilt = true;
          
        } else if (obj.type === 'charging_station') {
          // CHARGING PILLAR: Slim column with glowing accent
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, obj.dimensions.height, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
          pillar.position.y = obj.dimensions.height / 2;
          objGroup.add(pillar);
          
          const glowCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
          glowCrown.position.y = obj.dimensions.height;
          objGroup.add(glowCrown);
          
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9 }));
          base.position.y = 0.025;
          objGroup.add(base);
          geometryBuilt = true;

        } else if (obj.type === 'plant') {
          // BIOPHILIC PLANT: Modern planter pot with green plant
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.55, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.1, metalness: 0.1 }));
          pot.position.y = 0.275;
          objGroup.add(pot);
          
          const leafGroup = new THREE.Group();
          leafGroup.position.y = 0.5;
          for (let l = 0; l < 3; l++) {
            const scale = 1.0 - l * 0.18;
            const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.38 * scale, 1.1 * scale, 8), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 }));
            leaves.position.y = 0.4 + l * 0.45;
            leaves.rotation.y = l * Math.PI / 4;
            leafGroup.add(leaves);
          }
          objGroup.add(leafGroup);
          geometryBuilt = true;

        } else if (obj.type === 'display') {
          // SUSPENDED FLIGHT HUD BOARD OR LED SIGN
          const frame = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 }));
          objGroup.add(frame);
          
          const screenColor = obj.category === 'Security Zones' ? 0xef4444 : (obj.category === 'Food Court' ? 0xeab308 : 0x06b6d4);
          const screen = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.95, obj.dimensions.height * 0.9, obj.dimensions.depth * 1.05), new THREE.MeshBasicMaterial({ color: screenColor }));
          screen.position.set(0, 0, 0);
          objGroup.add(screen);
          
          const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.0), new THREE.MeshStandardMaterial({ color: 0x334155 }));
          bar1.position.set(-obj.dimensions.width * 0.35, 1.5, 0);
          objGroup.add(bar1);
          
          const bar2 = bar1.clone();
          bar2.position.x = obj.dimensions.width * 0.35;
          objGroup.add(bar2);
          geometryBuilt = true;

        } else if (obj.type === 'bin') {
          // TRIPLE WASTE BIN: 3 colored compartments side by side
          const bins = [
            { color: 0xef4444, xOff: -0.28 },
            { color: 0x3b82f6, xOff: 0 },
            { color: 0x10b981, xOff: 0.28 }
          ];
          bins.forEach(b => {
            const compartment = new THREE.Mesh(new THREE.BoxGeometry(0.24, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.4 }));
            compartment.position.set(b.xOff, obj.dimensions.height / 2, 0);
            objGroup.add(compartment);
            
            const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, obj.dimensions.depth * 1.05), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8 }));
            cap.position.set(b.xOff, obj.dimensions.height + 0.03, 0);
            objGroup.add(cap);
          });
          geometryBuilt = true;

        } else if (obj.type === 'counter' || obj.type === 'cash_counter') {
          // CHECK-IN COUNTER OR CASH DESK
          const counterBase = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.6 }));
          counterBase.position.y = obj.dimensions.height / 2;
          objGroup.add(counterBase);
          
          const countertop = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 1.05, 0.08, obj.dimensions.depth * 1.05), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 }));
          countertop.position.y = obj.dimensions.height + 0.04;
          objGroup.add(countertop);
          
          const trim = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
          trim.position.set(0, obj.dimensions.height * 0.4, obj.dimensions.depth / 2 + 0.01);
          objGroup.add(trim);
          geometryBuilt = true;

        } else if (obj.type === 'scale') {
          // LOW-PROFILE SCALE
          const scaleMesh = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.4 }));
          scaleMesh.position.y = obj.dimensions.height / 2;
          objGroup.add(scaleMesh);
          
          const display = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
          display.position.set(0, obj.dimensions.height + 0.011, -obj.dimensions.depth * 0.35);
          objGroup.add(display);
          geometryBuilt = true;

        } else if (obj.type === 'kiosk') {
          // SELF-SERVICE TOUCH KIOSK: slim column with angled screen
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.25), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.1 }));
          body.position.y = 0.45;
          objGroup.add(body);
          
          const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.15), new THREE.MeshStandardMaterial({ color: 0x334155 }));
          neck.position.set(0, 0.95, -0.05);
          objGroup.add(neck);
          
          const screen = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.05), new THREE.MeshStandardMaterial({ color: 0x020617 }));
          screen.position.set(0, 1.15, 0.05);
          screen.rotation.x = -Math.PI / 6;
          objGroup.add(screen);
          
          const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.02), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
          monitor.position.set(0, 0, 0.03);
          screen.add(monitor);
          geometryBuilt = true;

        } else if (obj.type === 'barrier') {
          // RETRACTABLE STANCHION POST
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, obj.dimensions.height, 8), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.95, roughness: 0.1 }));
          post.position.y = obj.dimensions.height / 2;
          objGroup.add(post);
          
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.95, roughness: 0.1 }));
          base.position.y = 0.02;
          objGroup.add(base);
          
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.95 }));
          cap.position.y = obj.dimensions.height + 0.04;
          objGroup.add(cap);
          
          const belt = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 1.4), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
          belt.position.set(0, obj.dimensions.height * 0.85, 0.7);
          objGroup.add(belt);
          geometryBuilt = true;

        } else if (obj.type === 'scanner') {
          // MILLIMETER WAVE SECURITY SCANNER ARCH
          const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 });
          
          const left = new THREE.Mesh(new THREE.BoxGeometry(0.25, obj.dimensions.height, 0.8), wallMat);
          left.position.set(-obj.dimensions.width * 0.4, obj.dimensions.height / 2, 0);
          objGroup.add(left);
          
          const right = left.clone();
          right.position.x = obj.dimensions.width * 0.4;
          objGroup.add(right);
          
          const top = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, 0.25, 0.8), wallMat);
          top.position.set(0, obj.dimensions.height - 0.125, 0);
          objGroup.add(top);
          
          const curtain = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.7, obj.dimensions.height * 0.9, 0.05), new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending }));
          curtain.position.set(0, obj.dimensions.height / 2 - 0.125, 0);
          objGroup.add(curtain);
          geometryBuilt = true;

        } else if (obj.type === 'table') {
          // STAINLESS INSPECTION TABLE
          const tableTop = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, 0.06, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.1 }));
          tableTop.position.y = obj.dimensions.height;
          objGroup.add(tableTop);
          
          const legGeo = new THREE.CylinderGeometry(0.03, 0.03, obj.dimensions.height);
          const legMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 });
          for (let dx of [-1, 1]) {
            for (let dz of [-1, 1]) {
              const leg = new THREE.Mesh(legGeo, legMat);
              leg.position.set(dx * (obj.dimensions.width * 0.45), obj.dimensions.height / 2, dz * (obj.dimensions.depth * 0.45));
              objGroup.add(leg);
            }
          }
          geometryBuilt = true;

        } else if (obj.type === 'trolley') {
          // NESTED LUGGAGE TROLLEYS
          const baseColor = 0x94a3b8;
          for (let t = 0; t < 4; t++) {
            const zOff = -0.5 + t * 0.45;
            const basket = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.7), new THREE.MeshStandardMaterial({ color: baseColor, metalness: 0.9, roughness: 0.2, wireframe: true }));
            basket.position.set(0, 0.6, zOff);
            objGroup.add(basket);
            
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
            handle.rotation.z = Math.PI / 2;
            handle.position.set(0, 0.95, zOff - 0.35);
            objGroup.add(handle);
            
            const stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.8, 0.04), new THREE.MeshStandardMaterial({ color: baseColor, metalness: 0.9 }));
            stem.position.set(-0.25, 0.45, zOff - 0.2);
            objGroup.add(stem);
            
            const stem2 = stem.clone();
            stem2.position.x = 0.25;
            objGroup.add(stem2);
          }
          geometryBuilt = true;

        } else if (obj.type === 'dining_table') {
          // BISTRO ROUND TABLE AND CHAIRS
          const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(obj.dimensions.width / 2, obj.dimensions.width / 2, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4 }));
          tableTop.position.y = obj.dimensions.height;
          objGroup.add(tableTop);
          
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, obj.dimensions.height), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
          post.position.y = obj.dimensions.height / 2;
          objGroup.add(post);
          
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9 }));
          base.position.y = 0.02;
          objGroup.add(base);
          
          const chairColor = 0xf8fafc;
          for (let c = 0; c < 4; c++) {
            const angle = c * Math.PI / 2;
            const dist = 0.75;
            const cx = Math.sin(angle) * dist;
            const cz = Math.cos(angle) * dist;
            
            const chairGroup = new THREE.Group();
            chairGroup.position.set(cx, 0, cz);
            chairGroup.rotation.y = angle + Math.PI;
            
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.4), new THREE.MeshStandardMaterial({ color: chairColor, roughness: 0.5 }));
            seat.position.y = 0.45;
            chairGroup.add(seat);
            
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.05), new THREE.MeshStandardMaterial({ color: chairColor, roughness: 0.5 }));
            back.position.set(0, 0.675, 0.175);
            chairGroup.add(back);
            
            const chairLegGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.45);
            const chairLegMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 });
            for (let dx of [-0.17, 0.17]) {
              for (let dz of [-0.17, 0.17]) {
                const chairLeg = new THREE.Mesh(chairLegGeo, chairLegMat);
                chairLeg.position.set(dx, 0.225, dz);
                chairGroup.add(chairLeg);
              }
            }
            objGroup.add(chairGroup);
          }
          geometryBuilt = true;

        } else if (obj.type === 'shelf') {
          // GLASS RETAIL MERCHANDISER SHELVING
          const body = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.3 }));
          body.position.y = obj.dimensions.height / 2;
          objGroup.add(body);
          
          const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, transmission: 0.9, roughness: 0.1 });
          const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, obj.dimensions.height, obj.dimensions.depth), glassMat);
          leftGlass.position.set(-obj.dimensions.width / 2 + 0.01, obj.dimensions.height / 2, 0);
          objGroup.add(leftGlass);
          
          const rightGlass = leftGlass.clone();
          rightGlass.position.x = obj.dimensions.width / 2 - 0.01;
          objGroup.add(rightGlass);
          
          for (let s = 1; s <= 3; s++) {
            const shHt = (s / 4) * obj.dimensions.height;
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.95, 0.03, obj.dimensions.depth * 0.9), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.1 }));
            shelf.position.y = shHt;
            objGroup.add(shelf);
            
            const led = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.9, 0.01, 0.02), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
            led.position.set(0, shHt - 0.02, obj.dimensions.depth * 0.4);
            objGroup.add(led);
          }
          geometryBuilt = true;
        }

        if (!geometryBuilt) {
          const defaultMesh = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0x06b6d4 }));
          defaultMesh.position.y = obj.dimensions.height / 2;
          objGroup.add(defaultMesh);
        }

        // Highlight ring around selection
        if (isSelected) {
          const size = Math.max(obj.dimensions.width, obj.dimensions.depth);
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(size * 0.75 - 0.1, size * 0.75 + 0.1, 16),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.05;
          objGroup.add(ring);
          
          const cylinder = new THREE.Mesh(
            new THREE.CylinderGeometry(size * 0.75, size * 0.75, obj.dimensions.height * 1.5, 16, 1, true),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.15, side: THREE.DoubleSide, wireframe: true })
          );
          cylinder.position.y = obj.dimensions.height * 0.75;
          objGroup.add(cylinder);
        }

        stagedGroup.add(objGroup);
      });
    }
    }

    // Requirements 6, 7, 8, 13: Auto-target bounding box center and fit viewport after scene reconstruction
    if (cameraRef.current && controlsRef.current) {
      const box = new THREE.Box3();

      if (data.walls && data.walls.length > 0) {
        data.walls.forEach((w) => {
          box.expandByPoint(new THREE.Vector3(w.x1, 0, w.y1));
          box.expandByPoint(new THREE.Vector3(w.x2, w.height * heightMultiplier, w.y2));
        });
      }

      if (data.components && data.components.length > 0) {
        data.components.forEach((c) => {
          box.expandByPoint(new THREE.Vector3(c.x - c.width / 2, 0, c.y - c.height / 2));
          box.expandByPoint(new THREE.Vector3(c.x + c.width / 2, 6, c.y + c.height / 2));
        });
      }

      if (data.rooms && data.rooms.length > 0) {
        data.rooms.forEach((r) => {
          if (r.polygon) {
            r.polygon.forEach((pt) => {
              box.expandByPoint(new THREE.Vector3(pt.x, 0, pt.y));
            });
          }
        });
      }

      if (box.isEmpty()) {
        box.set(new THREE.Vector3(-60, 0, -40), new THREE.Vector3(60, 20, 40));
      }

      // Compute bounding box center
      const center = new THREE.Vector3();
      box.getCenter(center);

      const size = new THREE.Vector3();
      box.getSize(size);

      const camera = cameraRef.current;
      const controls = controlsRef.current;

      // Position camera automatically so entire airport fits inside viewport
      const maxDim = Math.max(size.x, size.y, size.z, 20);
      const fovRad = (camera.fov * Math.PI) / 180;
      let fitDist = (maxDim / 2) / Math.sin(fovRad / 2);

      if (camera.aspect < 1) {
        fitDist = fitDist / camera.aspect;
      }

      fitDist *= 1.35; // margin padding
      fitDist = Math.max(20, Math.min(1200, fitDist));

      const angleDir = new THREE.Vector3(0.45, 0.82, 0.95).normalize().multiplyScalar(fitDist);
      const targetCamPos = center.clone().add(angleDir);
      if (targetCamPos.y < 10) targetCamPos.y = 10;

      targetControlsTargetRef.current = center.clone();
      targetCameraPosRef.current = targetCamPos.clone();
      animatingCameraRef.current = true;

      controls.target.copy(center);
      camera.position.copy(targetCamPos);

      // Update OrbitControls after scene rebuild
      controls.update();
    }

    // 10. AEGIS-X EMERGENCY CRISIS VISUALIZATIONS
    // Refactored: Moved to a dedicated, high-performance useEffect below to prevent rebuilding the static airport meshes during real-time simulation ticks.

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    data,
    heightMultiplier,
    showPaths,
    showGrid,
    lightingMode,
    sectionCutPlane,
    showHeatmap,
    showEvacRoutes,
    activeFloorLevel,
    xRayMode,
    furnitureOptMode,
    atlasRoute,
    pipelineReset,
    showWalls,
    showDoors,
    showWindows,
    showFloor,
    showGlass,
    showFurniture,
    showLighting,
    showAnimations,
    showTour
  ]);

  // High-performance isolated rendering effect for AI Staged furniture
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Find the reconstruction group
    const reconstructionGroup = scene.getObjectByName("ai-reconstruction");
    if (!reconstructionGroup) return;

    // Remove previous staging group and dispose geometries/materials properly
    const oldStagedGroup = reconstructionGroup.getObjectByName('staged-objects-group');
    if (oldStagedGroup) {
      reconstructionGroup.remove(oldStagedGroup);
      oldStagedGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.geometry) child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else if (child.material) {
            child.material.dispose();
          }
        }
      });
    }

    if (stagedObjects && stagedObjects.length > 0 && showFurniture && !pipelineReset) {
      const stagedGroup = new THREE.Group();
      stagedGroup.name = "staged-objects-group";
      reconstructionGroup.add(stagedGroup);

      // --- BOUNDARY, CONTAINMENT & SCENE VALIDATION PASS ---
      // Measure dynamic bounding box of the building
      let minX = -65, maxX = 65;
      let minZ = -30, maxZ = 30;
      if (data.walls && data.walls.length > 0) {
        minX = Math.min(...data.walls.flatMap(w => [w.x1, w.x2]));
        maxX = Math.max(...data.walls.flatMap(w => [w.x1, w.x2]));
        minZ = Math.min(...data.walls.flatMap(w => [w.y1, w.y2]));
        maxZ = Math.max(...data.walls.flatMap(w => [w.y1, w.y2]));
      }

      // 1. Global Boundary Containment: Keep all furniture strictly inside building exterior bounds
      const validatedStagedObjects = stagedObjects.map((obj) => {
        let ox = obj.x;
        let oz = obj.z;
        const radius = Math.max(obj.dimensions?.width || 1.0, obj.dimensions?.depth || 1.0) / 2;
        const margin = radius + 0.4;

        // Clamp to global terminal bounds
        if (ox < minX + margin) ox = minX + margin;
        if (ox > maxX - margin) ox = maxX - margin;
        if (oz < minZ + margin) oz = minZ + margin;
        if (oz > maxZ - margin) oz = maxZ - margin;

        return { ...obj, x: ox, z: oz };
      });

      // 2. Intelligent Multi-Pass Collision & Overlap Relaxation
      // Preserves intentionally paired items (e.g. coffee table + armchair, counter + scale)
      // while preventing accidental stacking or clipping of identical or large objects.
      const isComplementaryPair = (t1: string, t2: string) => {
        const pair = `${t1}:${t2}`;
        const rev = `${t2}:${t1}`;
        const allowed = new Set([
          'coffee_table:lounge_chair',
          'checkin_counter:luggage_scale',
          'checkin_counter:queue_barrier',
          'scanner:table',
          'scanner:food_table',
          'bar_counter:chair',
          'food_table:chair'
        ]);
        return allowed.has(pair) || allowed.has(rev);
      };

      const finalStagedObjects = validatedStagedObjects.map(o => ({ ...o }));
      const relaxationPasses = 3;

      for (let pass = 0; pass < relaxationPasses; pass++) {
        for (let i = 0; i < finalStagedObjects.length; i++) {
          for (let j = i + 1; j < finalStagedObjects.length; j++) {
            const a = finalStagedObjects[i];
            const b = finalStagedObjects[j];

            if (isComplementaryPair(a.type, b.type)) continue;

            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            const rA = Math.min(a.dimensions?.width || 1.0, a.dimensions?.depth || 1.0) * 0.45;
            const rB = Math.min(b.dimensions?.width || 1.0, b.dimensions?.depth || 1.0) * 0.45;
            const requiredDist = Math.max(0.75, rA + rB + 0.15);

            if (dist < requiredDist) {
              const overlap = requiredDist - dist;
              const angle = dist > 0.01 ? Math.atan2(dz, dx) : ((i + j) * 1.618);
              const pushX = Math.cos(angle) * overlap * 0.4;
              const pushZ = Math.sin(angle) * overlap * 0.4;

              b.x += pushX;
              b.z += pushZ;
              a.x -= pushX;
              a.z -= pushZ;
            }
          }
        }
      }

      // Final boundary safety clamp
      for (const obj of finalStagedObjects) {
        const margin = 0.8;
        if (obj.x < minX + margin) obj.x = minX + margin;
        if (obj.x > maxX - margin) obj.x = maxX - margin;
        if (obj.z < minZ + margin) obj.z = minZ + margin;
        if (obj.z > maxZ - margin) obj.z = maxZ - margin;
      }

      finalStagedObjects.forEach((obj, idx) => {
        // Is it visible according to staging progress?
        if (stagingActive && idx > (stagingProgressCount || 0)) {
          return; // not yet assembled
        }

        const objGroup = new THREE.Group();
        const explodedObjY = obj.y + (explodedOffset * 0.6);
        objGroup.position.set(obj.x, explodedObjY, obj.z);
        objGroup.rotation.y = obj.rotation;
        objGroup.userData = { stagedData: obj };
        
        const isSelected = selectedStagedObjectId === obj.id;

        // Give it an animated name if assembling, else normal scale
        if (stagingActive && idx === (stagingProgressCount || 0)) {
          objGroup.name = `staged-assembling-${obj.id}`;
          objGroup.scale.set(0.0001, 0.0001, 0.0001);
        } else {
          objGroup.name = `staged-object-${obj.id}`;
          objGroup.scale.set(obj.scale.x, obj.scale.y, obj.scale.z);
        }

        let geometryBuilt = false;
        
        if (obj.type === 'bench' || obj.type === 'gatebench' || obj.type === 'bagbench' || obj.type === 'chair' || obj.type === 'seats' || obj.type === 'seating' || obj.type.includes('bench')) {
          // PREMIUM AIRPORT BENCH: Multiple curved seat pads on a chrome crossbar
          const seatColor = obj.type === 'gatebench' ? 0x10b981 : (obj.type === 'bagbench' ? 0x4f46e5 : 0x06b6d4);
          
          // Crossbar
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, obj.dimensions.width * 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.1 }));
          bar.rotation.z = Math.PI / 2;
          bar.position.y = 0.45;
          objGroup.add(bar);
          
          // Legs
          for (let l = 0; l < 2; l++) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.6), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.2 }));
            leg.position.set(l === 0 ? -obj.dimensions.width * 0.4 : obj.dimensions.width * 0.4, 0.225, 0);
            objGroup.add(leg);
          }
          
          // Seat pads
          const numSeats = obj.capacity || 3;
          for (let s = 0; s < numSeats; s++) {
            const seatX = -obj.dimensions.width * 0.38 + s * (obj.dimensions.width * 0.76 / (numSeats - 1 || 1));
            
            const pad = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.5), new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.3 }));
            pad.position.set(seatX, 0.5, 0);
            objGroup.add(pad);
            
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.08), new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.3 }));
            back.position.set(seatX, 0.725, -0.21);
            back.rotation.x = -Math.PI / 18;
            objGroup.add(back);
          }
          geometryBuilt = true;
          
        } else if (obj.type === 'charging_station' || obj.type.includes('charge') || obj.type.includes('power')) {
          // CHARGING PILLAR: Slim column with glowing accent
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, obj.dimensions.height, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 }));
          pillar.position.y = obj.dimensions.height / 2;
          objGroup.add(pillar);
          
          const glowCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8), new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
          glowCrown.position.y = obj.dimensions.height;
          objGroup.add(glowCrown);
          
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 }));
          base.position.y = 0.025;
          objGroup.add(base);
          geometryBuilt = true;
          
        } else if (obj.type === 'plant' || obj.type.includes('plant') || obj.type.includes('botanical')) {
          // INDOOR BOTANICALS: Pot with staggered leaves
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.1 }));
          pot.position.y = 0.25;
          objGroup.add(pot);
          
          const numLeaves = 6;
          for (let leaf = 0; leaf < numLeaves; leaf++) {
            const angle = (leaf / numLeaves) * Math.PI * 2;
            const leafGeo = new THREE.SphereGeometry(0.18, 8, 8);
            leafGeo.scale(1, 1.8, 0.1);
            const leafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.7 });
            const leafMesh = new THREE.Mesh(leafGeo, leafMat);
            leafMesh.position.set(Math.cos(angle) * 0.15, 0.55, Math.sin(angle) * 0.15);
            leafMesh.rotation.set(0.3, -angle, 0.2);
            objGroup.add(leafMesh);
          }
          geometryBuilt = true;
          
        } else if (obj.type === 'display' || obj.type === 'menu' || obj.type === 'bagscreen' || obj.type === 'secsign' || obj.type.includes('screen') || obj.type.includes('display') || obj.type.includes('board') || obj.type.includes('tv') || obj.type.includes('sign') || obj.type.includes('monitor')) {
          // DIGITAL SCREEN: Stand with horizontal panel and bright glowing plane
          const screenColor = obj.type === 'secsign' ? 0xeab308 : (obj.type === 'bagscreen' ? 0x10b981 : 0x38bdf8);
          const isSuspended = obj.y > 2.0;

          if (isSuspended) {
            // Suspended Ceiling Mount
            const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 }));
            bracket.position.y = 0.6;
            objGroup.add(bracket);

            const screen = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, 0.12), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
            screen.position.set(0, 0, 0);
            objGroup.add(screen);

            const glow = new THREE.Mesh(new THREE.PlaneGeometry(obj.dimensions.width * 0.94, obj.dimensions.height * 0.88), new THREE.MeshBasicMaterial({ color: screenColor, transparent: true, opacity: 0.8 }));
            glow.position.set(0, 0, 0.062);
            objGroup.add(glow);

            // Back side screen for dual-sided views
            const glowBack = new THREE.Mesh(new THREE.PlaneGeometry(obj.dimensions.width * 0.94, obj.dimensions.height * 0.88), new THREE.MeshBasicMaterial({ color: screenColor, transparent: true, opacity: 0.8 }));
            glowBack.position.set(0, 0, -0.062);
            glowBack.rotation.y = Math.PI;
            objGroup.add(glowBack);
          } else {
            // Free standing column mount
            const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.2 }));
            stand.position.y = 0.9;
            objGroup.add(stand);
            
            const screen = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, 0.08), new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.2 }));
            screen.position.set(0, 1.4, 0);
            objGroup.add(screen);
            
            const glow = new THREE.Mesh(new THREE.PlaneGeometry(obj.dimensions.width * 0.92, obj.dimensions.height * 0.86), new THREE.MeshBasicMaterial({ color: screenColor, transparent: true, opacity: 0.75 }));
            glow.position.set(0, 1.4, 0.042);
            objGroup.add(glow);
          }
          geometryBuilt = true;
          
        } else if (obj.type === 'waste_bin' || obj.type === 'bin' || obj.type.includes('bin') || obj.type.includes('waste') || obj.type.includes('trash') || obj.type.includes('garbage')) {
          // TRIPLE WASTE RECYCLING BIN: Sleek curved metal block with General/Paper/Plastic compartments
          const binOuter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.42), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.15 }));
          binOuter.position.y = 0.45;
          objGroup.add(binOuter);

          // Top Lid
          const lid = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.45), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
          lid.position.y = 0.92;
          objGroup.add(lid);

          // 3 Recycle indicator rings on top (General, Bottles, Paper)
          const ringColors = [0x4b5563, 0x3b82f6, 0x10b981];
          for (let r = 0; r < 3; r++) {
            const rx = -0.26 + r * 0.26;
            const indicatorRing = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 8), new THREE.MeshBasicMaterial({ color: ringColors[r] }));
            indicatorRing.position.set(rx, 0.942, 0);
            objGroup.add(indicatorRing);
          }
          geometryBuilt = true;
          
        } else if (obj.type === 'checkin_counter' || obj.type === 'counter' || obj.type === 'gatecounter' || obj.type.includes('counter') || obj.type.includes('desk') || obj.type === 'podium') {
          // COUNTER DESK: Premium rectangular wood block with slate counter-top, agent terminal screen and keyboard
          const desk = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
          desk.position.y = obj.dimensions.height / 2;
          objGroup.add(desk);

          // Counter-top slab
          const slabColor = obj.type === 'gatecounter' ? 0xf8fafc : 0x334155;
          const topSlab = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width + 0.04, 0.05, obj.dimensions.depth + 0.04), new THREE.MeshStandardMaterial({ color: slabColor, roughness: 0.2 }));
          topSlab.position.y = obj.dimensions.height + 0.025;
          objGroup.add(topSlab);
          
          // Front glowing decoration panel
          const screenMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.55 });
          const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(obj.dimensions.width * 0.88, obj.dimensions.height * 0.35), screenMat);
          frontScreen.position.set(0, obj.dimensions.height * 0.45, (obj.dimensions.depth / 2) + 0.005);
          objGroup.add(frontScreen);

          // Tiny Agent Monitor on the counter top (facing agent / inwards)
          const monitorStand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 8), new THREE.MeshStandardMaterial({ color: 0x000000 }));
          monitorStand.position.set(-0.3, obj.dimensions.height + 0.125, -0.1);
          objGroup.add(monitorStand);

          const monitorScreen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.04), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
          monitorScreen.position.set(-0.3, obj.dimensions.height + 0.225, -0.1);
          monitorScreen.rotation.y = Math.PI / 12; // tilted slightly
          objGroup.add(monitorScreen);
          geometryBuilt = true;
          
        } else if (obj.type === 'queue_barrier' || obj.type === 'barrier' || obj.type === 'stanchion' || obj.type === 'secbarrier' || obj.type.includes('barrier') || obj.type.includes('stanchion') || obj.type.includes('post')) {
          // RETRACTABLE POSTS: Two polished metallic stanchion posts with a curved rope / belt connecting them
          const ropeColor = obj.type === 'secbarrier' ? 0xeab308 : 0x3b82f6;
          const metalColor = obj.type === 'barrier' ? 0xd97706 : 0x94a3b8; // Brass for custom barrier, chrome for standard

          const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), new THREE.MeshStandardMaterial({ color: metalColor, metalness: 0.9, roughness: 0.1 }));
          p1.position.set(-0.6, 0.475, 0);
          objGroup.add(p1);

          const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 8), new THREE.MeshStandardMaterial({ color: metalColor, metalness: 0.9 }));
          base1.position.set(-0.6, 0.015, 0);
          objGroup.add(base1);
          
          const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), new THREE.MeshStandardMaterial({ color: metalColor, metalness: 0.9, roughness: 0.1 }));
          p2.position.set(0.6, 0.475, 0);
          objGroup.add(p2);

          const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 8), new THREE.MeshStandardMaterial({ color: metalColor, metalness: 0.9 }));
          base2.position.set(0.6, 0.015, 0);
          objGroup.add(base2);
          
          // Curved velvet rope (using 3 segments to approximate a catenary curve)
          const ropeGroup = new THREE.Group();
          const ropeSegments = 4;
          for (let s = 0; s < ropeSegments; s++) {
            const t = s / (ropeSegments - 1);
            const x = -0.6 + t * 1.2;
            // Parabolic dip: y = h_base - dip * sin(pi * t)
            const y = 0.82 - 0.22 * Math.sin(Math.PI * t);
            
            const segment = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.35, 6), new THREE.MeshStandardMaterial({ color: ropeColor, roughness: 0.8 }));
            segment.position.set(x, y, 0);
            segment.rotation.z = -Math.cos(Math.PI * t) * (Math.PI / 8);
            ropeGroup.add(segment);
          }
          objGroup.add(ropeGroup);
          geometryBuilt = true;
          
        } else if (obj.type === 'kiosk' || obj.type.includes('kiosk') || obj.type.includes('atm')) {
          // DIGITAL CHECK-IN KIOSK: Angled stand with illuminated logo, receipt slot, and glow screen
          const kioskBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.55), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 }));
          kioskBase.position.y = 0.03;
          objGroup.add(kioskBase);
          
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.2, 0.2), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 }));
          body.position.set(0, 0.63, 0);
          body.rotation.x = -0.12;
          objGroup.add(body);
          
          const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.02), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
          screen.position.set(0, 0.98, 0.11);
          screen.rotation.x = -0.12;
          objGroup.add(screen);

          // Glowing LED status indicator on the crown top
          const crownGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
          crownGlow.position.set(0, 1.25, -0.05);
          objGroup.add(crownGlow);
          geometryBuilt = true;
          
        } else if (obj.type === 'luggage_scale' || obj.type === 'scale' || obj.type.includes('scale')) {
          // LUGGAGE SCALE: Flat platform on floor and vertical digital reader
          const scalePlate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8, metalness: 0.4 }));
          scalePlate.position.y = 0.02;
          objGroup.add(scalePlate);
          
          const column = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
          column.position.set(0.4, 0.425, -0.4);
          objGroup.add(column);
          
          // Glowing indicator screen
          const dial = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.08), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
          dial.position.set(0.4, 0.85, -0.4);
          objGroup.add(dial);

          const glowDial = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
          glowDial.position.set(0.4, 0.85, -0.358);
          objGroup.add(glowDial);
          geometryBuilt = true;
          
        } else if (obj.type === 'scanner' || obj.type.includes('scanner') || obj.type.includes('detector') || obj.type.includes('arch')) {
          // WALK-THROUGH METAL DETECTOR ARCHWAY
          const wtmdMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
          
          const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.7), wtmdMat);
          leftPillar.position.set(-0.6, 1.15, 0);
          objGroup.add(leftPillar);
          
          const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.7), wtmdMat);
          rightPillar.position.set(0.6, 1.15, 0);
          objGroup.add(rightPillar);
          
          const headerPanel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.7), wtmdMat);
          headerPanel.position.set(0, 2.3, 0);
          objGroup.add(headerPanel);
          
          const activeIndicator = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.72), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
          activeIndicator.position.set(0, 2.3, 0);
          objGroup.add(activeIndicator);
          geometryBuilt = true;
          
        } else if (obj.type === 'retail_counter' || obj.type === 'cash_counter' || obj.type === 'cashdesk' || obj.type.includes('retail_counter') || obj.type.includes('cash')) {
          // PREMIUM ATRIUM SALES COUNTER
          const retailBody = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 }));
          retailBody.position.y = obj.dimensions.height / 2;
          objGroup.add(retailBody);

          // Polished countertop
          const topCounter = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width + 0.04, 0.05, obj.dimensions.depth + 0.04), new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.8, roughness: 0.1 }));
          topCounter.position.y = obj.dimensions.height + 0.025;
          objGroup.add(topCounter);
          
          const glassCase = new THREE.Mesh(
            new THREE.BoxGeometry(obj.dimensions.width * 0.92, 0.38, obj.dimensions.depth * 0.88),
            new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1, transmission: 0.9 })
          );
          glassCase.position.set(0, obj.dimensions.height + 0.21, 0);
          objGroup.add(glassCase);

          // Small illuminated light inside the glass case
          const jewelGlow = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.5, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          jewelGlow.position.set(0, obj.dimensions.height + 0.35, 0);
          objGroup.add(jewelGlow);
          geometryBuilt = true;
          
        } else if ((obj.type === 'table' || obj.type.includes('table')) && (obj.name?.toLowerCase().includes('tray') || obj.name?.toLowerCase().includes('screen') || obj.name?.toLowerCase().includes('inspect'))) {
          // STAINLESS SECURITY SCREENING INSPECTION CONVEYOR TABLE
          const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.15 });
          const darkFrame = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 });

          // Top stainless conveyor sheet
          const topSurface = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, 0.06, obj.dimensions.depth), steelMat);
          topSurface.position.y = obj.dimensions.height - 0.03;
          objGroup.add(topSurface);

          // Support tubular legs
          for (let lx of [-obj.dimensions.width * 0.42, obj.dimensions.width * 0.42]) {
            for (let lz of [-obj.dimensions.depth * 0.42, obj.dimensions.depth * 0.42]) {
              const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, obj.dimensions.height - 0.06, 8), darkFrame);
              leg.position.set(lx, (obj.dimensions.height - 0.06) / 2, lz);
              objGroup.add(leg);
            }
          }

          // Lower tray return rack
          const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.88, 0.03, obj.dimensions.depth * 0.85), steelMat);
          lowerShelf.position.y = 0.22;
          objGroup.add(lowerShelf);

          // Plastic screening bins/trays on top
          const trayMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, transparent: true, opacity: 0.85 });
          const numTrays = Math.max(1, Math.floor(obj.dimensions.depth / 0.9));
          for (let t = 0; t < numTrays; t++) {
            const tz = -obj.dimensions.depth * 0.35 + t * (obj.dimensions.depth * 0.7 / (numTrays - 1 || 1));
            const bin = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.75, 0.1, 0.45), trayMat);
            bin.position.set(0, obj.dimensions.height + 0.05, tz);
            objGroup.add(bin);
          }
          geometryBuilt = true;

        } else if (obj.type === 'food_table' || obj.type === 'dining_table' || obj.type === 'dining' || obj.type === 'table' || obj.type.includes('table')) {
          // CAFE / FOOD COURT SEATING UNIT: Round wood bistro table with 4 surrounding leather dining chairs
          const tableColor = 0xf5f5f4;
          
          // Table Base & post
          const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 }));
          tableBase.position.y = 0.015;
          objGroup.add(tableBase);

          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 }));
          post.position.y = 0.375;
          objGroup.add(post);
          
          const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(obj.dimensions.width / 2, obj.dimensions.width / 2, 0.04, 16), new THREE.MeshStandardMaterial({ color: tableColor, roughness: 0.3 }));
          tableTop.position.y = 0.74;
          objGroup.add(tableTop);
          
          // 4 Bucket Dining Chairs spaced symmetrically
          const chairColors = [0x0ea5e9, 0xf43f5e, 0x10b981, 0xf59e0b];
          for (let seatIdx = 0; seatIdx < 4; seatIdx++) {
            const angle = (seatIdx * Math.PI) / 2;
            const seatX = Math.cos(angle) * 0.65;
            const seatZ = Math.sin(angle) * 0.65;
            
            // Chair leg
            const seatLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
            seatLeg.position.set(seatX, 0.21, seatZ);
            objGroup.add(seatLeg);
            
            // Chair base cushion
            const seatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12), new THREE.MeshStandardMaterial({ color: chairColors[seatIdx % 4], roughness: 0.4 }));
            seatTop.position.set(seatX, 0.42, seatZ);
            objGroup.add(seatTop);

            // Curved back support
            const backSupport = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.32, 0.04), new THREE.MeshStandardMaterial({ color: chairColors[seatIdx % 4], roughness: 0.4 }));
            backSupport.position.set(seatX * 1.15, 0.58, seatZ * 1.15);
            backSupport.rotation.y = -angle; // Face the table
            backSupport.rotation.x = Math.PI / 18; // Tilted slightly
            objGroup.add(backSupport);
          }
          geometryBuilt = true;

        } else if (obj.type === 'lounge_chair') {
          // PREMIUM LOUNGE ARMCHAIR: Luxury swiveling felt/leather pod chair with miniature side table and coffee mug
          const cushionColor = 0x1e3a8a; // Royal Blue
          const shellColor = 0x334155; // Dark Charcoal Felt

          // Pedestal Base Disc
          const chromeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.05 }));
          chromeBase.position.y = 0.015;
          objGroup.add(chromeBase);

          const basePost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.05 }));
          basePost.position.y = 0.18;
          objGroup.add(basePost);

          // Seat cushion bottom block
          const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.65), new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.3 }));
          seatCushion.position.set(0, 0.41, 0);
          objGroup.add(seatCushion);

          // Outer acoustic wrap-around back panel (U-shape block stack)
          const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.75, 0.08), new THREE.MeshStandardMaterial({ color: shellColor, roughness: 0.8 }));
          backShell.position.set(0, 0.72, -0.3);
          backShell.rotation.x = -Math.PI / 36;
          objGroup.add(backShell);

          const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.6), new THREE.MeshStandardMaterial({ color: shellColor, roughness: 0.8 }));
          leftWing.position.set(-0.32, 0.63, 0.04);
          objGroup.add(leftWing);

          const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.6), new THREE.MeshStandardMaterial({ color: shellColor, roughness: 0.8 }));
          rightWing.position.set(0.32, 0.63, 0.04);
          objGroup.add(rightWing);

          // Inside soft back cushion
          const backCushion = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.06), new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.3 }));
          backCushion.position.set(0, 0.71, -0.23);
          backCushion.rotation.x = -Math.PI / 36;
          objGroup.add(backCushion);

          // Small side table attached to right armrest
          const armTableStand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95 }));
          armTableStand.position.set(0.42, 0.62, 0.18);
          objGroup.add(armTableStand);

          const armTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.3 })); // Walnut wood top
          armTableTop.position.set(0.42, 0.76, 0.18);
          objGroup.add(armTableTop);

          // Miniature red coffee cup on the side table
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.1 }));
          cup.position.set(0.42, 0.795, 0.18);
          objGroup.add(cup);
          geometryBuilt = true;

        } else if (obj.type === 'massage_chair') {
          // SMART THERAPY MASSAGE CHAIR: Futuristic zero-gravity contoured leather recliner with glowing control panel
          const shellMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
          const leatherMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 }); // deep black leather

          // Base structure
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 1.3), shellMat);
          base.position.y = 0.175;
          objGroup.add(base);

          // Tilted body cushions (Backrest)
          const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.9, 0.18), leatherMat);
          backrest.position.set(0, 0.75, -0.28);
          backrest.rotation.x = -Math.PI / 5; // Tilted backwards
          objGroup.add(backrest);

          // Head pillow
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.08), leatherMat);
          pillow.position.set(0, 1.15, -0.42);
          pillow.rotation.x = -Math.PI / 5;
          objGroup.add(pillow);

          // Left & Right Armrests wraps
          const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.95), shellMat);
          leftArm.position.set(-0.4, 0.5, 0.05);
          objGroup.add(leftArm);

          const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.95), shellMat);
          rightArm.position.set(0.4, 0.5, 0.05);
          objGroup.add(rightArm);

          // Leg rest cradle
          const legrest = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.32), leatherMat);
          legrest.position.set(0, 0.32, 0.55);
          legrest.rotation.x = Math.PI / 18;
          objGroup.add(legrest);

          // Tiny control screen arm on right side
          const controlArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0x000000 }));
          controlArm.position.set(0.48, 0.78, 0.2);
          controlArm.rotation.z = Math.PI / 8;
          objGroup.add(controlArm);

          const controlPad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.015), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
          controlPad.position.set(0.52, 0.9, 0.2);
          controlPad.rotation.x = -Math.PI / 8;
          objGroup.add(controlPad);
          geometryBuilt = true;

        } else if (obj.type === 'coffee_table') {
          // LUXURY CIRCULAR MARBLE COFFEE TABLE: Polished gold pedestal with white marble top slab and magazine decoration
          const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.1 }); // Brushed brass/gold

          // Base plate
          const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 16), goldMat);
          tableBase.position.y = 0.01;
          objGroup.add(tableBase);

          // Stem
          const tableStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.41, 12), goldMat);
          tableStem.position.y = 0.225;
          objGroup.add(tableStem);

          // White Marble Top slab
          const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(obj.dimensions.width / 2, obj.dimensions.width / 2, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.08 }));
          tableTop.position.y = 0.44;
          objGroup.add(tableTop);

          // Miniature book/magazine open on table
          const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.005, 0.16), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.7 }));
          magazine.position.set(0.05, 0.462, 0.05);
          magazine.rotation.y = Math.PI / 12;
          objGroup.add(magazine);

          const magGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          magGlow.position.set(0.05, 0.466, 0.05);
          magGlow.rotation.x = -Math.PI / 2;
          magGlow.rotation.z = Math.PI / 12;
          objGroup.add(magGlow);
          geometryBuilt = true;

        } else if (obj.type === 'vending_machine') {
          // GLOWING GLASS-FRONT VENDING MACHINE: Multi-colored shelves and interactive terminal glow
          const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
          
          // Outer Cabinet Frame
          const cabinet = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, obj.dimensions.depth), bodyMat);
          cabinet.position.y = obj.dimensions.height / 2;
          objGroup.add(cabinet);

          // Recessed glass interior bay
          const glassGlass = new THREE.Mesh(
            new THREE.BoxGeometry(obj.dimensions.width * 0.72, obj.dimensions.height * 0.7, 0.02),
            new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, transmission: 0.95, roughness: 0.05 })
          );
          glassGlass.position.set(-0.06, obj.dimensions.height * 0.48, (obj.dimensions.depth / 2) + 0.002);
          objGroup.add(glassGlass);

          // Inside Glowing snack shelves backdrop
          const internalGlow = new THREE.Mesh(
            new THREE.PlaneGeometry(obj.dimensions.width * 0.68, obj.dimensions.height * 0.65),
            new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45 })
          );
          internalGlow.position.set(-0.06, obj.dimensions.height * 0.48, (obj.dimensions.depth / 2) - 0.12);
          objGroup.add(internalGlow);

          // Vending item proxy boxes representing snacks & sodas
          const gridColors = [0xef4444, 0x3b82f6, 0x10b981, 0xeab308, 0xa855f7];
          for (let rowIdx = 0; rowIdx < 3; rowIdx++) {
            const rowY = (obj.dimensions.height * 0.25) + rowIdx * (obj.dimensions.height * 0.22);
            for (let colIdx = 0; colIdx < 4; colIdx++) {
              const colX = -0.32 + colIdx * 0.17;
              const snackItem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), new THREE.MeshStandardMaterial({ color: gridColors[(rowIdx + colIdx) % 5] }));
              snackItem.position.set(colX, rowY, (obj.dimensions.depth / 2) - 0.08);
              objGroup.add(snackItem);
            }
          }

          // Top Branding Illuminated sign
          const brandGlow = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width * 0.72, 0.18, 0.02), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          brandGlow.position.set(-0.06, obj.dimensions.height - 0.12, (obj.dimensions.depth / 2) + 0.002);
          objGroup.add(brandGlow);

          // Side user card payment terminal & cash pad
          const keypadGlow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.02), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
          keypadGlow.position.set((obj.dimensions.width / 2) - 0.09, obj.dimensions.height * 0.55, (obj.dimensions.depth / 2) + 0.002);
          objGroup.add(keypadGlow);
          geometryBuilt = true;

        } else if (obj.type === 'water_fountain') {
          // DOUBLE-LEVEL HYDRATION DRINKING STATION: Brushed metal backboard with glowing bottle scanner target
          const steelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.15 });

          // Wall backing sheet
          const backboard = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, 0.04), steelMat);
          backboard.position.set(0, obj.dimensions.height / 2, -0.02);
          objGroup.add(backboard);

          // Standard Low Basin (Left)
          const lowBasin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), steelMat);
          lowBasin.position.set(-0.2, 0.65, 0.14);
          objGroup.add(lowBasin);

          const lowTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.34), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9 }));
          lowTop.position.set(-0.2, 0.73, 0.14);
          objGroup.add(lowTop);

          // High bottle filling alcove (Right)
          const highStation = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.32), steelMat);
          highStation.position.set(0.2, 0.82, 0.14);
          objGroup.add(highStation);

          // Recessed bottle filler cavity blue glow
          const fillGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.36), new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.75 }));
          fillGlow.position.set(0.2, 0.82, 0.301);
          objGroup.add(fillGlow);

          const highTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.34), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9 }));
          highTop.position.set(0.2, 1.07, 0.14);
          objGroup.add(highTop);
          geometryBuilt = true;

        } else if (obj.type === 'egate') {
          // BIOMETRIC E-GATE: Dual stainless checking consoles with cyan holographic swing wings
          const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 });

          // Left checking post console
          const consoleLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, obj.dimensions.height, obj.dimensions.depth), steelMat);
          consoleLeft.position.set(-0.45, obj.dimensions.height / 2, 0);
          objGroup.add(consoleLeft);

          // Right checking post console
          const consoleRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, obj.dimensions.height, obj.dimensions.depth), steelMat);
          consoleRight.position.set(0.45, obj.dimensions.height / 2, 0);
          objGroup.add(consoleRight);

          // Passport optical scan glowing target (top of left console)
          const scannerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.14), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
          scannerGlow.position.set(-0.45, obj.dimensions.height + 0.005, 0.25);
          objGroup.add(scannerGlow);

          // Status overhead LED clear beacon (top of right console)
          const beaconLight = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
          beaconLight.position.set(0.45, obj.dimensions.height + 0.06, -0.2);
          objGroup.add(beaconLight);

          // Cyan transparent swing gate barrier wings extending inwards
          const gateMat = new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5, roughness: 0.1, transmission: 0.9 });
          
          const wingLeft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.02), gateMat);
          wingLeft.position.set(-0.19, obj.dimensions.height * 0.6, 0);
          objGroup.add(wingLeft);

          const wingRight = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.02), gateMat);
          wingRight.position.set(0.19, obj.dimensions.height * 0.6, 0);
          objGroup.add(wingRight);
          geometryBuilt = true;

        } else if (obj.type === 'baggage_wrapper') {
          // BAGGAGE STRETCH-WRAPPING MACHINE: Solid mechanical deck with rotating turntable and vertical plastic film spool
          const baseMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });

          // Base frame
          const machineBase = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, 0.18, obj.dimensions.depth), baseMat);
          machineBase.position.y = 0.09;
          objGroup.add(machineBase);

          // Turntable (Rotary platform)
          const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9 }));
          turntable.position.set(0, 0.205, 0);
          objGroup.add(turntable);

          // Standing column tower (holds film)
          const dispenserTower = new THREE.Mesh(new THREE.BoxGeometry(0.18, obj.dimensions.height - 0.2, 0.18), baseMat);
          dispenserTower.position.set(-obj.dimensions.width * 0.38, obj.dimensions.height / 2, -obj.dimensions.depth * 0.38);
          objGroup.add(dispenserTower);

          // Clear plastic wrapping film spool
          const spool = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.9, 12),
            new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, roughness: 0.2, transmission: 0.9 })
          );
          spool.position.set(-obj.dimensions.width * 0.38, obj.dimensions.height * 0.55, -obj.dimensions.depth * 0.38 + 0.14);
          objGroup.add(spool);

          // Operator keypad console
          const operatorConsole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 0.18), baseMat);
          operatorConsole.position.set(obj.dimensions.width * 0.38, 0.55, -obj.dimensions.depth * 0.38);
          objGroup.add(operatorConsole);

          const keyPadGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.1), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
          keyPadGlow.position.set(obj.dimensions.width * 0.38, 0.98, -obj.dimensions.depth * 0.38 + 0.091);
          keyPadGlow.rotation.x = -Math.PI / 12;
          objGroup.add(keyPadGlow);
          geometryBuilt = true;

        } else if (obj.type === 'clothing_rack') {
          // RETAIL CLOTHING HANGER RACK: Triangular wood support framing with multiple hanging colorful garments
          const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.5 }); // rich dark oak

          // Left A-frame leg support
          const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.04, obj.dimensions.height, 0.55), woodMat);
          leftLeg.position.set(-obj.dimensions.width * 0.48, obj.dimensions.height / 2, 0);
          objGroup.add(leftLeg);

          // Right A-frame leg support
          const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.04, obj.dimensions.height, 0.55), woodMat);
          rightLeg.position.set(obj.dimensions.width * 0.48, obj.dimensions.height / 2, 0);
          objGroup.add(rightLeg);

          // Bottom base tray shelf
          const bottomTray = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, 0.04, 0.52), woodMat);
          bottomTray.position.set(0, 0.15, 0);
          objGroup.add(bottomTray);

          // Hanging center crossbar rod
          const crossRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, obj.dimensions.width * 0.94, 8), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9 }));
          crossRod.rotation.z = Math.PI / 2;
          crossRod.position.y = obj.dimensions.height - 0.08;
          objGroup.add(crossRod);

          // Hanging garments (Multiple multi-colored clothing slabs)
          const dressColors = [0xef4444, 0x3b82f6, 0x10b981, 0xa855f7, 0xf59e0b];
          const numGarments = 5;
          for (let g = 0; g < numGarments; g++) {
            const garX = -obj.dimensions.width * 0.35 + g * (obj.dimensions.width * 0.7 / (numGarments - 1 || 1));
            
            // Shirt mesh
            const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.36), new THREE.MeshStandardMaterial({ color: dressColors[g % 5], roughness: 0.8 }));
            shirt.position.set(garX, obj.dimensions.height - 0.48, 0);
            objGroup.add(shirt);

            // Silver hook hanger hook
            const hangerHook = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.08, 6), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9 }));
            hangerHook.position.set(garX, obj.dimensions.height - 0.11, 0);
            objGroup.add(hangerHook);
          }
          geometryBuilt = true;

        } else if (obj.type === 'bar_counter') {
          // CAFE ESPRESSO BAR: Wooden service bar accompanied by 2 tall leather bar stools
          const woodTopMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.3 }); // Dark mahogany
          const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }); // Matte black base

          // Counter Cabinet base
          const counterCabinet = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height - 0.05, obj.dimensions.depth), baseMat);
          counterCabinet.position.y = (obj.dimensions.height - 0.05) / 2;
          objGroup.add(counterCabinet);

          // Solid thick mahogany wood table top
          const tableTopSlab = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width + 0.05, 0.05, obj.dimensions.depth + 0.05), woodTopMat);
          tableTopSlab.position.y = obj.dimensions.height - 0.025;
          objGroup.add(tableTopSlab);

          // 2 Tall Elegant Bar Stools facing the bar counter
          for (let s = 0; s < 2; s++) {
            const stoolX = -0.42 + s * 0.84;
            const stoolZ = 0.58; // Protruding outwards in front of the counter

            const stoolGroup = new THREE.Group();
            stoolGroup.position.set(stoolX, 0, stoolZ);

            // Chrome Base ring
            const stoolBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.95 }));
            stoolBase.position.y = 0.01;
            stoolGroup.add(stoolBase);

            // Chrome central stand post
            const stoolPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.95, roughness: 0.05 }));
            stoolPost.position.y = 0.36;
            stoolGroup.add(stoolPost);

            // Stool seat cushion (Royal Blue velvet)
            const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 }));
            stoolSeat.position.y = 0.72;
            stoolGroup.add(stoolSeat);

            // Tiny curved bar backrest support
            const backSupport = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.03), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 }));
            backSupport.position.set(0, 0.82, 0.14);
            stoolGroup.add(backSupport);

            objGroup.add(stoolGroup);
          }
          geometryBuilt = true;

        } else if (obj.type === 'trolley' || obj.type === 'trolleys') {
          // NESTED LUGGAGE TROLLEYS STACK: Double stacked airport luggage carts with wire baskets and red handlebar handles
          const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.05 });
          const redPlastic = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2 });

          // Draw 2 nested luggage carts stacked together (shifted by 0.3m on depth)
          for (let stackIdx = 0; stackIdx < 2; stackIdx++) {
            const zOffset = -stackIdx * 0.32;
            const cartGroup = new THREE.Group();
            cartGroup.position.set(0, 0, zOffset);

            // Chassis Base frame
            const cartBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.85), chromeMat);
            cartBase.position.y = 0.12;
            cartGroup.add(cartBase);

            // 4 Tiny rubber wheels
            const wheelColors = [0x111827, 0x111827, 0x111827, 0x111827];
            for (let w = 0; w < 4; w++) {
              const wx = w % 2 === 0 ? -0.25 : 0.25;
              const wz = w < 2 ? -0.32 : 0.32;
              const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }));
              wheel.rotation.z = Math.PI / 2;
              wheel.position.set(wx, 0.06, wz);
              cartGroup.add(wheel);
            }

            // Slanted Wire Mesh basket (drawn with wireframe)
            const basket = new THREE.Mesh(
              new THREE.BoxGeometry(0.5, 0.28, 0.55),
              new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, wireframe: true })
            );
            basket.position.set(0, 0.42, 0.05);
            cartGroup.add(basket);

            // Supporting handle bar frames
            const supportBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), chromeMat);
            supportBarL.position.set(-0.25, 0.52, -0.22);
            supportBarL.rotation.x = Math.PI / 18;
            cartGroup.add(supportBarL);

            const supportBarR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), chromeMat);
            supportBarR.position.set(0.25, 0.52, -0.22);
            supportBarR.rotation.x = Math.PI / 18;
            cartGroup.add(supportBarR);

            // Red Plastic operating handlebar
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8), redPlastic);
            handle.rotation.z = Math.PI / 2;
            handle.position.set(0, 0.92, -0.28);
            cartGroup.add(handle);

            objGroup.add(cartGroup);
          }
          geometryBuilt = true;

        } else if (obj.type === 'shelf') {
          // PREMIUM RETAIL GLASS SHELVING MERCHANDISER: Illuminated backboard, tempered glass horizontal shelves, and boutique cosmetic goods
          const woodMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }); // Dark slate chassis

          // Left wood column wall
          const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.05, obj.dimensions.height, obj.dimensions.depth), woodMat);
          leftWall.position.set(-obj.dimensions.width / 2 + 0.025, obj.dimensions.height / 2, 0);
          objGroup.add(leftWall);

          // Right wood column wall
          const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.05, obj.dimensions.height, obj.dimensions.depth), woodMat);
          rightWall.position.set(obj.dimensions.width / 2 - 0.025, obj.dimensions.height / 2, 0);
          objGroup.add(rightWall);

          // Solid backboard panel
          const backboard = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, obj.dimensions.height, 0.04), woodMat);
          backboard.position.set(0, obj.dimensions.height / 2, -obj.dimensions.depth / 2 + 0.02);
          objGroup.add(backboard);

          // 3 Tempered glass shelves (translucent physical material)
          const glassShelfMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1, transmission: 0.9 });
          
          for (let s = 0; s < 3; s++) {
            const shelfY = 0.45 + s * 0.52;
            const glassShelf = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width - 0.1, 0.02, obj.dimensions.depth - 0.08), glassShelfMat);
            glassShelf.position.set(0, shelfY, 0.02);
            objGroup.add(glassShelf);

            // Glowing backlit LED line strip along the back of each shelf
            const ledStripGlow = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width - 0.12, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            ledStripGlow.position.set(0, shelfY + 0.021, -obj.dimensions.depth / 2 + 0.051);
            objGroup.add(ledStripGlow);

            // Multi-colored proxy goods on display (Luxury perfume bottles/boxes)
            const goodColors = [0xf43f5e, 0x10b981, 0xa855f7, 0xf59e0b, 0x0ea5e9];
            for (let itemIdx = 0; itemIdx < 4; itemIdx++) {
              const itemX = -(obj.dimensions.width * 0.3) + itemIdx * (obj.dimensions.width * 0.6 / 3);
              const giftBox = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.09), new THREE.MeshStandardMaterial({ color: goodColors[(s + itemIdx) % 5], roughness: 0.3 }));
              giftBox.position.set(itemX, shelfY + 0.086, 0.02);
              objGroup.add(giftBox);
            }
          }
          geometryBuilt = true;
        }

        if (!geometryBuilt) {
          // Architectural console plinth: sleek dark slate metallic pod with chrome trim and cyan accent
          const consoleBodyMat = new THREE.MeshStandardMaterial({
            color: isSelected ? 0x0284c7 : 0x1e293b,
            roughness: 0.35,
            metalness: 0.6
          });
          const podHeight = Math.max(0.4, obj.dimensions.height * 0.85);
          const consoleBody = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width, podHeight, obj.dimensions.depth), consoleBodyMat);
          consoleBody.position.y = podHeight / 2;
          objGroup.add(consoleBody);

          // Polished brushed steel counter slab
          const topRimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.1 });
          const topRim = new THREE.Mesh(new THREE.BoxGeometry(obj.dimensions.width + 0.04, 0.04, obj.dimensions.depth + 0.04), topRimMat);
          topRim.position.y = podHeight + 0.02;
          objGroup.add(topRim);

          // Subtle glowing cyan tech status line
          const glowAccent = new THREE.Mesh(
            new THREE.BoxGeometry(obj.dimensions.width * 0.8, 0.02, 0.02),
            new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
          );
          glowAccent.position.set(0, podHeight * 0.65, obj.dimensions.depth / 2 + 0.005);
          objGroup.add(glowAccent);
        }

        // Selected interactive ring indicator
        if (isSelected) {
          const ringGeo = new THREE.RingGeometry(1.6, 1.7, 32);
          ringGeo.rotateX(-Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.position.y = 0.05;
          objGroup.add(ring);
          
          const cylinder = new THREE.Mesh(
            new THREE.CylinderGeometry(1.2, 1.2, obj.dimensions.height * 1.5, 16, 1, true),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.15, side: THREE.DoubleSide, wireframe: true })
          );
          cylinder.position.y = obj.dimensions.height * 0.75;
          objGroup.add(cylinder);
        }

        stagedGroup.add(objGroup);
      });
    }
  }, [
    data,
    stagedObjects,
    stagingActive,
    stagingProgressCount,
    selectedStagedObjectId,
    explodedOffset,
    landingMode,
    walkthroughActive,
    showFurniture,
    pipelineReset
  ]);

  // High-performance isolated rendering effect for AEGIS-X real-time simulation elements
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove previous simulation group overlay
    const oldAegisGroup = scene.getObjectByName('aegis-simulation-group');
    if (oldAegisGroup) {
      oldAegisGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.geometry) child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else if (child.material) {
            child.material.dispose();
          }
        }
      });
      scene.remove(oldAegisGroup);
    }

    // We want to visualize the safe zones, passengers, and Ground Zero marker even when the simulation is not active (paused/idle)
    const isAegisMode = (aegisPassengers && aegisPassengers.length > 0) || (aegisSafeZones && aegisSafeZones.length > 0);
    if (!aegisSimulationActive && !isAegisMode) return;

    const aegisGroup = new THREE.Group();
    aegisGroup.name = "aegis-simulation-group";
    scene.add(aegisGroup);

    const heightOffset = 0.5 + (explodedOffset * 0.3);
    
    // Determine colors based on disaster type
    let disasterColor = 0xef4444; // standard alert red
    if (aegisDisasterType === 'flood') {
      disasterColor = 0x0ea5e9; // ocean sky-blue
    } else if (aegisDisasterType === 'chemical') {
      disasterColor = 0x22c55e; // toxic lime-green
    } else if (aegisDisasterType === 'smoke') {
      disasterColor = 0x6b7280; // thick grey
    } else if (aegisDisasterType === 'power') {
      disasterColor = 0xb91c1c; // warning dark red
    } else if (aegisDisasterType === 'runway') {
      disasterColor = 0xeab308; // warning amber yellow
    } else if (aegisDisasterType === 'security') {
      disasterColor = 0xf97316; // security alert orange
    } else if (aegisDisasterType === 'structural') {
      disasterColor = 0x854d0e; // heavy concrete dark goldenrod/brown
    }

    const clippingPlanes: THREE.Plane[] = [];
    if (sectionCutPlane < 100) {
      const cutX = -85 + (sectionCutPlane / 100) * 170;
      clippingPlanes.push(new THREE.Plane(new THREE.Vector3(-1, 0, 0), cutX));
    }

    // Draw active spreading hazard dome
    if (aegisSpreadRadius > 0) {
      const domeGeometry = new THREE.CylinderGeometry(aegisSpreadRadius, aegisSpreadRadius, 4.5, 32);
      const domeMaterial = new THREE.MeshBasicMaterial({
        color: disasterColor,
        transparent: true,
        opacity: aegisDisasterType === 'power' ? 0.08 : 0.28,
        side: THREE.DoubleSide,
        clippingPlanes: clippingPlanes,
        wireframe: aegisDisasterType === 'security'
      });
      const domeMesh = new THREE.Mesh(domeGeometry, domeMaterial);
      domeMesh.position.set(aegisOriginX, heightOffset + 2.25, aegisOriginZ);
      domeMesh.name = "aegis-hazard-boundary";
      aegisGroup.add(domeMesh);

      // Draw double glowing hazard outline halo on ground floor
      const borderHalo = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(0.1, aegisSpreadRadius - 1.0), aegisSpreadRadius + 1.0, 32),
        new THREE.MeshBasicMaterial({
          color: disasterColor,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide
        })
      );
      borderHalo.rotation.x = Math.PI / 2;
      borderHalo.position.set(aegisOriginX, heightOffset + 0.08, aegisOriginZ);
      aegisGroup.add(borderHalo);

      // Draw animated volumetric vertical fire/water/smoke spikes
      const spikesCount = 8;
      for (let s = 0; s < spikesCount; s++) {
        const angle = (s / spikesCount) * Math.PI * 2;
        const dist = aegisSpreadRadius * (0.3 + 0.6 * Math.random());
        const spikeHt = 2.0 + Math.random() * 8.0;
        
        let spikeMesh;
        if (aegisDisasterType === 'fire' || aegisDisasterType === 'smoke') {
          spikeMesh = new THREE.Mesh(
            new THREE.ConeGeometry(1.2 + Math.random() * 1.5, spikeHt, 8),
            new THREE.MeshBasicMaterial({
              color: aegisDisasterType === 'fire' ? 0xf97316 : 0x1f2937,
              transparent: true,
              opacity: 0.65,
              blending: THREE.AdditiveBlending
            })
          );
        } else {
          spikeMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.5, spikeHt, 8),
            new THREE.MeshStandardMaterial({
              color: disasterColor,
              roughness: 0.2,
              metalness: 0.5,
              transparent: true,
              opacity: 0.58
            })
          );
        }
        spikeMesh.position.set(
          aegisOriginX + Math.sin(angle) * dist,
          heightOffset + spikeHt / 2,
          aegisOriginZ + Math.cos(angle) * dist
        );
        aegisGroup.add(spikeMesh);
      }
    } else if (isAegisMode) {
      // Draw a highly visible static Ground Zero beacon or cylinder to indicate the selected epicenter before simulation starts!
      const beaconGeo = new THREE.CylinderGeometry(1.5, 1.5, 6, 16);
      const beaconMat = new THREE.MeshBasicMaterial({
        color: disasterColor,
        transparent: true,
        opacity: 0.6,
        wireframe: true
      });
      const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
      beaconMesh.position.set(aegisOriginX, heightOffset + 3, aegisOriginZ);
      beaconMesh.name = "aegis-epicenter-beacon";
      aegisGroup.add(beaconMesh);

      // Add a small flashing ring
      const ringGeo = new THREE.RingGeometry(2, 3, 16);
      const ringMat = new THREE.MeshBasicMaterial({
        color: disasterColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.set(aegisOriginX, heightOffset + 0.1, aegisOriginZ);
      aegisGroup.add(ringMesh);
    }

    // B. Render Highlighted ACTIVE SAFE EXITS / HARBORS
    if (aegisSafeZones && aegisSafeZones.length > 0) {
      aegisSafeZones.forEach((zone) => {
        // Glowing concentric safe ring
        const ringGeo = new THREE.RingGeometry(Math.max(0.1, zone.radius - 2), zone.radius + 1, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x10b981, // high-contrast exit green
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.68
        });
        const safeRing = new THREE.Mesh(ringGeo, ringMat);
        safeRing.rotation.x = Math.PI / 2;
        safeRing.position.set(zone.x, heightOffset + 0.1, zone.y);
        aegisGroup.add(safeRing);

        const safeBoundary = new THREE.Mesh(
          new THREE.CylinderGeometry(zone.radius, zone.radius, 0.4, 32),
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.15
          })
        );
        safeBoundary.position.set(zone.x, heightOffset + 0.2, zone.y);
        aegisGroup.add(safeBoundary);
      });
    }

    // C. Render DYNAMIC PASSENGERS (Fleeing spheres)
    if (aegisPassengers && aegisPassengers.length > 0) {
      aegisPassengers.forEach((p) => {
        let pColor = 0x10b981; // green is evacuated / safe
        if (p.state === 'running') {
          pColor = 0xf59e0b; // amber of active escaping passengers
        } else if (p.state === 'blocked') {
          pColor = 0xef4444; // red representing trapped or high smoke risk
        } else if (p.state === 'calm') {
          pColor = 0x3b82f6; // blue details
        }

        const sphereMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 12, 12),
          new THREE.MeshBasicMaterial({ color: pColor })
        );
        sphereMesh.position.set(p.x, heightOffset + 0.42, p.y);
        aegisGroup.add(sphereMesh);

        // Add mini trails or glowing paths if passenger is running
        if (p.state === 'running') {
          const trailGeo = new THREE.BoxGeometry(0.2, 0.4, 0.2);
          const trailMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.35 });
          const trail = new THREE.Mesh(trailGeo, trailMat);
          trail.position.set(p.x, heightOffset + 0.1, p.y);
          aegisGroup.add(trail);
        }
      });
    }

    return () => {
      // Clean up on component unmount or simulation reset
      const activeAegis = scene.getObjectByName('aegis-simulation-group');
      if (activeAegis) {
        activeAegis.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            if (child.geometry) child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach(m => m.dispose());
            } else if (child.material) {
              child.material.dispose();
            }
          }
        });
        scene.remove(activeAegis);
      }
    };
  }, [
    aegisSimulationActive,
    aegisDisasterType,
    aegisOriginX,
    aegisOriginZ,
    aegisSpreadRadius,
    aegisPassengers,
    aegisSafeZones,
    explodedOffset,
    sectionCutPlane,
    landingMode,
    walkthroughActive
  ]);

  return (
    <div className="relative w-full h-full bg-slate-1000 rounded-2xl border border-slate-800/80 overflow-hidden group/canvas shadow-2xl transition-all duration-300">
      {/* 3D WebGL Canvas Injection Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating Spatial HUD overlays */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 z-10 pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-800 px-4 py-2.5 rounded-xl pointer-events-auto backdrop-blur-md shadow-xl">
          <Cpu className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="text-xs font-mono text-cyan-300 font-extrabold tracking-wide uppercase">{data.name} ({data.code})</span>
        </div>
        <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-900/60 px-3 py-1 rounded-lg pointer-events-auto backdrop-blur-sm self-start shadow-md">
          <Compass className="w-3.5 h-3.5 text-blue-400 animate-spin-slow" />
          <span className="text-[9px] font-mono text-slate-400">CAMERA MODE: {activeCamName}</span>
        </div>

        {/* Dynamic Interactive Auto-Cam button overlay */}
        <button
          onClick={() => changeAutoCam(!autoCamActive)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg pointer-events-auto backdrop-blur-sm self-start shadow-md text-[9px] font-mono border transition-all pointer-events-auto outline-none ${
            autoCamActive 
              ? 'bg-amber-500/10 border-amber-500/20 text-amber-300 hover:bg-amber-500/20' 
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-350 hover:bg-emerald-500/20'
          }`}
        >
          {autoCamActive ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>AUTO-CAM SCAN: ENGAGED (Drag mouse to take control)</span>
            </>
          ) : (
            <>
              <Play className="w-2.5 h-2.5 text-emerald-400 fill-emerald-400 hover:scale-105" />
              <span>FREE MOUSE ORBIT (Click to auto-rotate)</span>
            </>
          )}
        </button>
      </div>

      {showLabels && hoveredLabel && (
        <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 bg-slate-950/95 border border-cyan-500/50 text-white px-5 py-3 rounded-2xl font-mono text-xs backdrop-blur-md shadow-2xl z-20 pointer-events-none transition-all duration-300 flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
          <span className="text-cyan-400 font-black tracking-widest text-[10px]">TAGGED:</span> 
          <span className="font-sans font-bold text-slate-100">{hoveredLabel}</span>
        </div>
      )}

      {showEvacRoutes && (
        <div className="absolute left-4 bottom-12 bg-red-950/95 border border-red-500/40 text-red-200 px-4 py-2 rounded-xl text-[10px] font-mono pointer-events-none backdrop-blur-md z-30 animate-pulse flex items-center gap-2 shadow-lg">
          <ShieldAlert className="w-4 h-4 text-red-500" />
          <span>CYBER EGRESS FIRE LANES ACTIVE ON GRAPH ROUTER</span>
        </div>
      )}

      {/* Interactive Tooltips on corner */}
      <div className="absolute right-4 top-4 bg-slate-950/95 border border-slate-850 p-4 rounded-2xl z-20 text-right backdrop-blur-md pointer-events-none opacity-0 group-hover/canvas:opacity-100 transition-opacity duration-300 shadow-xl border border-slate-800">
        <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-1.5 border-b border-slate-900 pb-1">Navigation Key</p>
        <p className="text-[10px] font-mono text-slate-400">Left Drag: Orbit Orbit</p>
        <p className="text-[10px] font-mono text-slate-400">Right Drag: Pan Area</p>
        <p className="text-[10px] font-mono text-slate-400">Scroll: Scale Zoom</p>
        <p className="text-[10px] font-mono text-slate-400">Hover: Semantic Inspection</p>
      </div>

      {/* Glowing status badge */}
      <div className="absolute right-4 bottom-4 flex items-center gap-1.5 bg-slate-950/90 border border-slate-800/80 px-3 py-1.5 rounded-xl text-[9px] font-mono text-slate-400 pointer-events-none shadow-md">
        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
        <span>ARCHIVERSE DIGITAL ENGINE V.1.8</span>
      </div>
    </div>
  );
}

function arePropsEqual(prevProps: ThreeSceneProps, nextProps: ThreeSceneProps): boolean {
  if (prevProps.heightMultiplier !== nextProps.heightMultiplier) return false;
  if (prevProps.showLabels !== nextProps.showLabels) return false;
  if (prevProps.showPaths !== nextProps.showPaths) return false;
  if (prevProps.showGrid !== nextProps.showGrid) return false;
  if (prevProps.lightingMode !== nextProps.lightingMode) return false;
  if (prevProps.walkthroughActive !== nextProps.walkthroughActive) return false;
  if (prevProps.selectedComponentId !== nextProps.selectedComponentId) return false;
  if (prevProps.explodedOffset !== nextProps.explodedOffset) return false;
  if (prevProps.sectionCutPlane !== nextProps.sectionCutPlane) return false;
  if (prevProps.showHeatmap !== nextProps.showHeatmap) return false;
  if (prevProps.showEvacRoutes !== nextProps.showEvacRoutes) return false;
  if (prevProps.activeFloorLevel !== nextProps.activeFloorLevel) return false;
  if (prevProps.xRayMode !== nextProps.xRayMode) return false;
  if (prevProps.furnitureOptMode !== nextProps.furnitureOptMode) return false;
  if (prevProps.landingMode !== nextProps.landingMode) return false;
  if (prevProps.isTourActive !== nextProps.isTourActive) return false;
  if (prevProps.tourStepIndex !== nextProps.tourStepIndex) return false;
  if (prevProps.atlasFocusedComponentId !== nextProps.atlasFocusedComponentId) return false;
  if (prevProps.aegisSimulationActive !== nextProps.aegisSimulationActive) return false;
  if (prevProps.aegisDisasterType !== nextProps.aegisDisasterType) return false;
  if (prevProps.aegisOriginX !== nextProps.aegisOriginX) return false;
  if (prevProps.aegisOriginZ !== nextProps.aegisOriginZ) return false;
  if (prevProps.aegisSpreadRadius !== nextProps.aegisSpreadRadius) return false;
  if (prevProps.stagingActive !== nextProps.stagingActive) return false;
  if (prevProps.stagingProgressCount !== nextProps.stagingProgressCount) return false;
  if (prevProps.selectedStagedObjectId !== nextProps.selectedStagedObjectId) return false;

  // Compare preset dataset by ID
  if (prevProps.data?.id !== nextProps.data?.id) return false;

  // Compare atlasRoute
  const r1 = prevProps.atlasRoute;
  const r2 = nextProps.atlasRoute;
  if (r1 !== r2) {
    if (!r1 || !r2) return false;
    if (r1.color !== r2.color) return false;
    if (r1.pathPoints?.length !== r2.pathPoints?.length) return false;
    for (let i = 0; i < r1.pathPoints.length; i++) {
      if (r1.pathPoints[i].x !== r2.pathPoints[i].x || r1.pathPoints[i].y !== r2.pathPoints[i].y) {
        return false;
      }
    }
  }

  // Compare aegisSafeZones
  const z1 = prevProps.aegisSafeZones;
  const z2 = nextProps.aegisSafeZones;
  if (z1 !== z2) {
    if (!z1 || !z2) return false;
    if (z1.length !== z2.length) return false;
    for (let i = 0; i < z1.length; i++) {
      if (z1[i].x !== z2[i].x || z1[i].y !== z2[i].y || z1[i].radius !== z2[i].radius) {
        return false;
      }
    }
  }

  // Compare aegisPassengers
  const p1 = prevProps.aegisPassengers;
  const p2 = nextProps.aegisPassengers;
  if (p1 !== p2) {
    if (!p1 || !p2) return false;
    if (p1.length !== p2.length) return false;
    for (let i = 0; i < p1.length; i++) {
      if (
        p1[i].id !== p2[i].id ||
        p1[i].x !== p2[i].x ||
        p1[i].y !== p2[i].y ||
        p1[i].state !== p2[i].state
      ) {
        return false;
      }
    }
  }

  // Compare stagedObjects
  const s1 = prevProps.stagedObjects;
  const s2 = nextProps.stagedObjects;
  if (s1 !== s2) {
    if (!s1 || !s2) return false;
    if (s1.length !== s2.length) return false;
    for (let i = 0; i < s1.length; i++) {
      const o1 = s1[i];
      const o2 = s2[i];
      if (
        o1.id !== o2.id ||
        o1.name !== o2.name ||
        o1.category !== o2.category ||
        o1.x !== o2.x ||
        o1.y !== o2.y ||
        o1.z !== o2.z ||
        o1.rotation !== o2.rotation ||
        o1.scale.x !== o2.scale.x ||
        o1.scale.y !== o2.scale.y ||
        o1.scale.z !== o2.scale.z
      ) {
        return false;
      }
    }
  }

  return true;
}

export default React.memo(ThreeScene, arePropsEqual);
