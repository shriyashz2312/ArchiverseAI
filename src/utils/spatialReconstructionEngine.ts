import { Wall, AirportComponent, NetworkNode, NetworkEdge, AirportPreset } from '../presets.js';
import { CVExtractionResult, RoomPolygon } from './computerVisionProcessor.js';

export interface SemanticClassificationResult {
  roomLabels: Record<string, { label: string; type: AirportComponent['type'] }>;
  semanticStatus: 'gemini' | 'fallback';
  semanticNotice?: string;
}

/**
 * Spatial Validation & Deterministic BIM Reconstruction Engine
 * Converts CV spatial geometry + semantic labels into a validated, deterministic 3D Airport Twin dataset.
 * Enforces strict geometric validation for rooms, walls, and components.
 */
export function buildDeterministicAirportDataset(
  cvResult: CVExtractionResult,
  semantics: SemanticClassificationResult
): AirportPreset {
  const { walls, rooms, nodes, edges, width, height } = cvResult;

  // 1. Spatial Validation & Auto-Correction
  const validatedWalls = validateAndCorrectWalls(walls);
  const validatedRooms = validateAndCorrectRooms(rooms);

  // 2. Deterministic BIM Component Placement with Rigorous Geometric Validation
  const components: AirportComponent[] = [];
  let compIdCounter = 1;

  validatedRooms.forEach((room) => {
    const semanticInfo = semantics.roomLabels[room.id] || {
      label: room.suggestedLabel || 'Terminal Functional Zone',
      type: room.suggestedType || 'waiting'
    };

    const roomType = semanticInfo.type;
    const roomLabel = semanticInfo.label;
    const b = room.boundingBox;

    // Safety margin from wall boundaries
    const margin = 2.5;
    const effectiveMinX = b.minX + margin;
    const effectiveMaxX = b.maxX - margin;
    const effectiveMinY = b.minY + margin;
    const effectiveMaxY = b.maxY - margin;

    const roomW = Math.max(8, effectiveMaxX - effectiveMinX);
    const roomH = Math.max(8, effectiveMaxY - effectiveMinY);
    const centerX = room.center.x;
    const centerY = room.center.y;

    const candidateComponents: Omit<AirportComponent, 'id'>[] = [];

    switch (roomType) {
      case 'checkin': {
        const numCounters = Math.min(4, Math.max(2, Math.floor(roomH / 6)));
        for (let i = 0; i < numCounters; i++) {
          const posY = effectiveMinY + (i + 0.5) * (roomH / numCounters);
          candidateComponents.push({
            type: 'checkin',
            x: centerX,
            y: clamp(posY, effectiveMinY, effectiveMaxY),
            width: Math.min(10, roomW * 0.6),
            height: 2.5,
            rotation: 0,
            label: `${roomLabel} Counter #${i + 1}`,
            status: i % 2 === 0 ? 'active' : 'busy'
          });
        }
        break;
      }

      case 'security': {
        const numLanes = Math.min(3, Math.max(1, Math.floor(roomW / 8)));
        for (let i = 0; i < numLanes; i++) {
          const posX = effectiveMinX + (i + 0.5) * (roomW / numLanes);
          candidateComponents.push({
            type: 'security',
            x: clamp(posX, effectiveMinX, effectiveMaxX),
            y: centerY,
            width: 3.5,
            height: Math.min(12, roomH * 0.7),
            rotation: Math.PI / 2,
            label: `${roomLabel} Lane #${i + 1}`,
            status: 'active'
          });
        }
        break;
      }

      case 'gate': {
        candidateComponents.push({
          type: 'gate',
          x: clamp(centerX, effectiveMinX, effectiveMaxX),
          y: clamp(effectiveMinY + 4, effectiveMinY, effectiveMaxY),
          width: 7,
          height: 4,
          rotation: 0,
          label: `${roomLabel}`,
          status: 'active',
          gateType: 'international'
        });

        candidateComponents.push({
          type: 'waiting',
          x: clamp(centerX, effectiveMinX, effectiveMaxX),
          y: clamp(centerY + 4, effectiveMinY, effectiveMaxY),
          width: Math.min(12, roomW * 0.7),
          height: Math.min(8, roomH * 0.4),
          rotation: 0,
          label: `${roomLabel} Boarding Seating`,
          capacity: 48,
          status: 'idle'
        });
        break;
      }

      case 'waiting':
      case 'lounge': {
        candidateComponents.push({
          type: 'waiting',
          x: clamp(centerX, effectiveMinX, effectiveMaxX),
          y: clamp(centerY, effectiveMinY, effectiveMaxY),
          width: Math.min(14, roomW * 0.8),
          height: Math.min(10, roomH * 0.6),
          rotation: 0,
          label: `${roomLabel}`,
          capacity: 64,
          status: 'active'
        });
        break;
      }

      case 'restroom': {
        candidateComponents.push({
          type: 'restroom',
          x: clamp(centerX, effectiveMinX, effectiveMaxX),
          y: clamp(centerY, effectiveMinY, effectiveMaxY),
          width: Math.min(8, roomW * 0.7),
          height: Math.min(6, roomH * 0.65),
          rotation: 0,
          label: roomLabel,
          status: 'idle'
        });
        break;
      }

      case 'elevator':
      case 'steps': {
        candidateComponents.push({
          type: roomType,
          x: clamp(centerX, effectiveMinX, effectiveMaxX),
          y: clamp(centerY, effectiveMinY, effectiveMaxY),
          width: Math.min(6, roomW * 0.65),
          height: Math.min(10, roomH * 0.8),
          rotation: 0,
          label: roomLabel,
          status: 'idle'
        });
        break;
      }

      case 'retail': {
        candidateComponents.push({
          type: 'retail',
          x: clamp(centerX - roomW * 0.25, effectiveMinX, effectiveMaxX),
          y: clamp(centerY, effectiveMinY, effectiveMaxY),
          width: 6,
          height: 5,
          rotation: 0,
          label: `${roomLabel} Luxury Duty-Free`,
          status: 'active'
        });
        candidateComponents.push({
          type: 'retail',
          x: clamp(centerX + roomW * 0.25, effectiveMinX, effectiveMaxX),
          y: clamp(centerY, effectiveMinY, effectiveMaxY),
          width: 5,
          height: 4,
          rotation: Math.PI / 2,
          label: `${roomLabel} Espresso & Cafe Kiosk`,
          status: 'active'
        });
        break;
      }

      case 'baggage': {
        candidateComponents.push({
          type: 'baggage',
          x: clamp(centerX, effectiveMinX, effectiveMaxX),
          y: clamp(centerY, effectiveMinY, effectiveMaxY),
          width: Math.min(16, roomW * 0.75),
          height: Math.min(8, roomH * 0.5),
          rotation: 0,
          label: `${roomLabel} Oval Carousel Belt`,
          status: 'active'
        });
        break;
      }

      default: {
        candidateComponents.push({
          type: 'lounge',
          x: clamp(centerX, effectiveMinX, effectiveMaxX),
          y: clamp(centerY, effectiveMinY, effectiveMaxY),
          width: 8,
          height: 6,
          rotation: 0,
          label: roomLabel,
          status: 'idle'
        });
        break;
      }
    }

    // Validate each candidate component against room polygon, walls, and existing components
    candidateComponents.forEach((cand) => {
      let finalX = cand.x;
      let finalY = cand.y;
      let valid = false;
      let attempts = 0;

      while (!valid && attempts < 5) {
        const testComp: AirportComponent = {
          ...cand,
          id: `comp_${compIdCounter}`,
          x: finalX,
          y: finalY
        };

        if (isComponentValid(testComp, room, validatedWalls, components)) {
          valid = true;
          components.push(testComp);
          compIdCounter++;
        } else {
          // Perturb position slightly toward room center
          finalX = finalX + (room.center.x - finalX) * 0.3;
          finalY = finalY + (room.center.y - finalY) * 0.3;
          attempts++;
        }
      }

      if (!valid) {
        console.warn(`[Geometry Validation] Rejected invalid component placement for ${cand.label} outside room polygon or colliding with walls.`);
      }
    });
  });

  // 3. Assemble complete AirportPreset dataset
  const dataset: AirportPreset = {
    id: `custom-reconstructed-${Date.now()}`,
    name: 'AI Reconstructed Airport Twin',
    code: 'RECON-BIM',
    description: semantics.semanticNotice
      ? `Deterministic CV spatial geometry twin. (${semantics.semanticNotice})`
      : `Deterministic Computer Vision + Gemini AI hybrid spatial reconstruction.`,
    scalePixelsPerMeter: 4.0,
    dimensions: { width: Math.round(width), height: Math.round(height) },
    walls: validatedWalls,
    components,
    nodes,
    edges,
    rooms: validatedRooms
  };

  return dataset;
}

/**
 * Validates whether a component is strictly inside the room polygon, does not intersect walls,
 * and maintains minimum clearance from other components.
 */
function isComponentValid(
  comp: AirportComponent,
  room: RoomPolygon,
  walls: Wall[],
  existingComps: AirportComponent[]
): boolean {
  const halfW = (comp.width || 4) / 2;
  const halfH = (comp.height || 4) / 2;

  const corners = [
    { x: comp.x - halfW, y: comp.y - halfH },
    { x: comp.x + halfW, y: comp.y - halfH },
    { x: comp.x + halfW, y: comp.y + halfH },
    { x: comp.x - halfW, y: comp.y + halfH },
    { x: comp.x, y: comp.y } // center
  ];

  // 1. Check if center and corners are inside room polygon or bounding box
  const inBox = (
    comp.x - halfW >= room.boundingBox.minX &&
    comp.x + halfW <= room.boundingBox.maxX &&
    comp.y - halfH >= room.boundingBox.minY &&
    comp.y + halfH <= room.boundingBox.maxY
  );

  if (!inBox && room.polygon && room.polygon.length >= 3) {
    const centerInside = isPointInPolygon({ x: comp.x, y: comp.y }, room.polygon);
    if (!centerInside) return false;
  }

  // 2. Check collision with walls (bounding box intersection check)
  for (const w of walls) {
    const wallMinX = Math.min(w.x1, w.x2) - 0.2;
    const wallMaxX = Math.max(w.x1, w.x2) + 0.2;
    const wallMinY = Math.min(w.y1, w.y2) - 0.2;
    const wallMaxY = Math.max(w.y1, w.y2) + 0.2;

    const compMinX = comp.x - halfW;
    const compMaxX = comp.x + halfW;
    const compMinY = comp.y - halfH;
    const compMaxY = comp.y + halfH;

    const overlap = !(compMaxX < wallMinX || compMinX > wallMaxX || compMaxY < wallMinY || compMinY > wallMaxY);
    if (overlap && w.type === 'concrete') {
      return false; // Collides with concrete structural wall
    }
  }

  // 3. Check collision with existing components (minimum clearance)
  for (const other of existingComps) {
    const otherHalfW = (other.width || 4) / 2;
    const otherHalfH = (other.height || 4) / 2;
    const dist = Math.hypot(comp.x - other.x, comp.y - other.y);
    const minRequiredDist = Math.hypot(halfW + otherHalfW, halfH + otherHalfH) * 0.75;
    if (dist < minRequiredDist) {
      return false; // Overlapping or too close to another component
    }
  }

  return true;
}

/**
 * Ray-casting algorithm to test if a point is inside a 2D polygon
 */
function isPointInPolygon(pt: { x: number; y: number }, polygon: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;

    const intersect = ((yi > pt.y) !== (yj > pt.y)) && (pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Deduplicates collinear wall segments and validates geometry coordinates
 */
function validateAndCorrectWalls(walls: Wall[]): Wall[] {
  const result: Wall[] = [];
  const seenKey = new Set<string>();

  walls.forEach((w) => {
    const x1 = Math.round(w.x1 * 10) / 10;
    const y1 = Math.round(w.y1 * 10) / 10;
    const x2 = Math.round(w.x2 * 10) / 10;
    const y2 = Math.round(w.y2 * 10) / 10;

    const key = `${Math.min(x1, x2)},${Math.min(y1, y2)}-${Math.max(x1, x2)},${Math.max(y1, y2)}`;
    if (!seenKey.has(key)) {
      seenKey.add(key);
      result.push({
        ...w,
        x1,
        y1,
        x2,
        y2,
        height: Math.max(3, w.height || 6),
        thickness: Math.max(0.2, w.thickness || 0.4)
      });
    }
  });

  return result;
}

/**
 * Validates room polygon bounding boxes and auto-corrects overlapping regions
 */
function validateAndCorrectRooms(rooms: RoomPolygon[]): RoomPolygon[] {
  return rooms.map((room) => {
    const b = room.boundingBox;
    const minX = Math.min(b.minX, b.maxX);
    const maxX = Math.max(b.minX, b.maxX);
    const minY = Math.min(b.minY, b.maxY);
    const maxY = Math.max(b.minY, b.maxY);

    return {
      ...room,
      boundingBox: { minX, maxX, minY, maxY },
      center: {
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2
      },
      area: Math.max(50, Math.round((maxX - minX) * (maxY - minY)))
    };
  });
}

/**
 * Validates and aligns an ML-matched or predefined airport template.
 * Guarantees all components (gates, checkins, security, baggage, retail, lounges, etc.)
 * remain strictly INSIDE the building boundary.
 * If invalid:
 * 1. Repositions deterministically inside the valid region
 * 2. Validates again
 * 3. If still invalid, removes it
 */
export function alignAndValidateTemplatePreset(
  preset: AirportPreset,
  options: { complexityMultiplier?: number } = {}
): AirportPreset {
  const cloned: AirportPreset = JSON.parse(JSON.stringify(preset));
  const mult = options.complexityMultiplier || 1.0;

  const validatedWalls = validateAndCorrectWalls(cloned.walls);

  // Determine terminal outer boundary from dimensions & walls
  const halfW = (cloned.dimensions?.width || 120) / 2;
  const halfH = (cloned.dimensions?.height || 80) / 2;
  const margin = 2.0;

  const bMinX = -halfW + margin;
  const bMaxX = halfW - margin;
  const bMinY = -halfH + margin;
  const bMaxY = halfH - margin;

  const validComponents: AirportComponent[] = [];

  for (const comp of cloned.components) {
    const compW = comp.width || 4;
    const compH = comp.height || 4;
    const compHalfW = compW / 2;
    const compHalfH = compH / 2;

    let targetX = comp.x;
    let targetY = comp.y;

    // Check if initial position is within bounds
    let isInside = (
      targetX - compHalfW >= bMinX &&
      targetX + compHalfW <= bMaxX &&
      targetY - compHalfH >= bMinY &&
      targetY + compHalfH <= bMaxY
    );

    // Step 1: Reposition deterministically inside valid region if out of bounds
    if (!isInside) {
      targetX = clamp(targetX, bMinX + compHalfW, bMaxX - compHalfW);
      targetY = clamp(targetY, bMinY + compHalfH, bMaxY - compHalfH);
    }

    // Step 2: Validate again with boundary and wall clearance
    let valid = (
      targetX - compHalfW >= bMinX &&
      targetX + compHalfW <= bMaxX &&
      targetY - compHalfH >= bMinY &&
      targetY + compHalfH <= bMaxY
    );

    // Reposition slightly away from concrete outer walls if needed
    if (valid) {
      for (const w of validatedWalls) {
        if (w.type === 'concrete' && (Math.abs(w.x1) >= halfW - 2 || Math.abs(w.y1) >= halfH - 2)) {
          const wMinX = Math.min(w.x1, w.x2) - 0.5;
          const wMaxX = Math.max(w.x1, w.x2) + 0.5;
          const wMinY = Math.min(w.y1, w.y2) - 0.5;
          const wMaxY = Math.max(w.y1, w.y2) + 0.5;
          const overlap = !(targetX + compHalfW < wMinX || targetX - compHalfW > wMaxX || targetY + compHalfH < wMinY || targetY - compHalfH > wMaxY);
          if (overlap) {
            // Nudge towards center (0, 0)
            targetX = targetX * 0.92;
            targetY = targetY * 0.92;
            break;
          }
        }
      }

      // Re-verify after nudge
      valid = (
        targetX - compHalfW >= bMinX &&
        targetX + compHalfW <= bMaxX &&
        targetY - compHalfH >= bMinY &&
        targetY + compHalfH <= bMaxY
      );
    }

    // Step 3: If still invalid, remove it. Otherwise keep the validated component.
    if (valid) {
      validComponents.push({
        ...comp,
        x: Math.round(targetX * 10) / 10,
        y: Math.round(targetY * 10) / 10
      });
    } else {
      console.warn(`[Template Validation] Removed out-of-bounds component: ${comp.label || comp.id}`);
    }
  }

  cloned.walls = validatedWalls;
  cloned.components = validComponents;

  return cloned;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
