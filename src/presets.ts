export interface Wall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  height: number;
  thickness: number;
  type: 'concrete' | 'glass' | 'divider';
}

export interface AirportComponent {
  id: string;
  type: 'gate' | 'checkin' | 'security' | 'waiting' | 'retail' | 'baggage' | 'lounge' | 'restroom' | 'elevator' | 'steps' | 'chair' | 'tv' | 'board';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label: string;
  capacity?: number;
  status: 'active' | 'busy' | 'idle';
  gateType?: 'international' | 'domestic' | 'regional';
}

export interface NetworkNode {
  id: string;
  label: string;
  type: 'terminal' | 'security' | 'retail' | 'lounge' | 'gate';
  x: number;
  y: number;
}

export interface NetworkEdge {
  from: string;
  to: string;
  label: string;
  distance: number;
}

export interface RoomPolygon {
  id: string;
  polygon: Array<{ x: number; y: number }>;
  center: { x: number; y: number };
  area: number;
  boundingBox: { minX: number; maxX: number; minY: number; maxY: number };
  adjacentRooms: string[];
  suggestedType?: AirportComponent['type'];
  suggestedLabel?: string;
}

export interface AirportPreset {
  id: string;
  name: string;
  code: string;
  description: string;
  scalePixelsPerMeter: number;
  dimensions: { width: number; height: number };
  walls: Wall[];
  components: AirportComponent[];
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  rooms?: RoomPolygon[];
}

export const AIRPORT_PRESETS: AirportPreset[] = [
  {
    id: 'del-igi-t3',
    name: 'Indira Gandhi Intl - T3 Hub',
    code: 'DEL-T3',
    description: 'High-density international hub featuring a consolidated double-sided passenger boarding pier, central security check lanes, and a premium duty-free retail atrium.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 120, height: 70 },
    walls: [
      // Outer Perimeter
      { id: 'w1', x1: -60, y1: -35, x2: 60, y2: -35, height: 8, thickness: 0.8, type: 'concrete' }, // North
      { id: 'w2', x1: 60, y1: -35, x2: 60, y2: 35, height: 8, thickness: 0.8, type: 'glass' }, // East Glass facade
      { id: 'w3', x1: 60, y1: 35, x2: -60, y2: 35, height: 8, thickness: 0.8, type: 'concrete' }, // South
      { id: 'w4', x1: -60, y1: 35, x2: -60, y2: -35, height: 8, thickness: 0.8, type: 'concrete' }, // West

      // Left Pier (Gates 1-3)
      { id: 'w5', x1: -60, y1: -12, x2: -15, y2: -12, height: 5, thickness: 0.4, type: 'glass' },
      { id: 'w6', x1: -60, y1: 12, x2: -15, y2: 12, height: 5, thickness: 0.4, type: 'glass' },
      { id: 'w7', x1: -15, y1: -12, x2: -15, y2: 12, height: 6, thickness: 0.5, type: 'concrete' },

      // Right Pier (Gates 4-6)
      { id: 'w8', x1: 15, y1: -12, x2: 60, y2: -12, height: 5, thickness: 0.4, type: 'glass' },
      { id: 'w9', x1: 15, y1: 12, x2: 60, y2: 12, height: 5, thickness: 0.4, type: 'glass' },
      { id: 'w10', x1: 15, y1: -12, x2: 15, y2: 12, height: 6, thickness: 0.5, type: 'concrete' },

      // Security Dividers (Central Hub)
      { id: 'w11', x1: -10, y1: -35, x2: -10, y2: -5, height: 6, thickness: 0.4, type: 'concrete' },
      { id: 'w12', x1: 10, y1: -35, x2: 10, y2: -5, height: 6, thickness: 0.4, type: 'concrete' },
      { id: 'w13', x1: -10, y1: -5, x2: 10, y2: -5, height: 6, thickness: 0.4, type: 'divider' }, // Glass divider for Customs

      // Check-in Islands
      { id: 'w14', x1: -45, y1: -35, x2: -45, y2: -20, height: 4, thickness: 0.3, type: 'divider' },
      { id: 'w15', x1: -30, y1: -35, x2: -30, y2: -20, height: 4, thickness: 0.3, type: 'divider' },
    ],
    components: [
      // Gates
      { id: 'c1', type: 'gate', x: -50, y: -18, width: 6, height: 4, rotation: 0, label: 'Gate T3-01', status: 'active', gateType: 'international' },
      { id: 'c2', type: 'gate', x: -35, y: -18, width: 6, height: 4, rotation: 0, label: 'Gate T3-02', status: 'idle', gateType: 'international' },
      { id: 'c3', type: 'gate', x: -50, y: 18, width: 6, height: 4, rotation: Math.PI, label: 'Gate T3-03', status: 'busy', gateType: 'international' },
      { id: 'c4', type: 'gate', x: 35, y: -18, width: 6, height: 4, rotation: 0, label: 'Gate T3-04', status: 'active', gateType: 'international' },
      { id: 'c5', type: 'gate', x: 50, y: -18, width: 6, height: 4, rotation: 0, label: 'Gate T3-05', status: 'busy', gateType: 'international' },
      { id: 'c6', type: 'gate', x: 45, y: 18, width: 6, height: 4, rotation: Math.PI, label: 'Gate T3-06', status: 'active', gateType: 'international' },

      // Check-in
      { id: 'c7', type: 'checkin', x: -45, y: -27, width: 4, height: 2, rotation: Math.PI / 2, label: 'Air India Main Check-in', status: 'busy' },
      { id: 'c8', type: 'checkin', x: -30, y: -27, width: 4, height: 2, rotation: Math.PI / 2, label: 'IndiGo Fast-Track', status: 'active' },

      // Security
      { id: 'c9', type: 'security', x: 0, y: -22, width: 12, height: 4, rotation: 0, label: 'Central Security Screening Lanes', status: 'busy' },

      // Lounges and Atrium Retail
      { id: 'c10', type: 'retail', x: 0, y: 5, width: 15, height: 10, rotation: 0, label: 'Grand Delhi Duty Free Atrium', status: 'active' },
      { id: 'c11', type: 'lounge', x: -40, y: 25, width: 12, height: 8, rotation: 0, label: 'Encalm Premium Lounge', status: 'active' },
      { id: 'c12', type: 'baggage', x: 25, y: 25, width: 14, height: 6, rotation: 0, label: 'Baggage Carousel 4 & 5', status: 'active' },
      { id: 'c13', type: 'restroom', x: -10, y: 28, width: 4, height: 3, rotation: 0, label: 'Restrooms Area A', status: 'idle' },
      { id: 'c14', type: 'elevator', x: -20, y: -22, width: 4, height: 4, rotation: 0, label: 'Main Glass Elevator Tower 1', status: 'active' },
      { id: 'c15', type: 'steps', x: -20, y: -15, width: 5, height: 4, rotation: 0, label: 'Mezzanine Escalators & Steps', status: 'active' },
      { id: 'c16', type: 'chair', x: -35, y: -5, width: 10, height: 6, rotation: 0, label: 'Boarding Seating Cluster West', status: 'active' },
      { id: 'c17', type: 'chair', x: 35, y: -5, width: 10, height: 6, rotation: 0, label: 'Boarding Seating Cluster East', status: 'active' },
      { id: 'c18', type: 'tv', x: -15, y: -29, width: 3, height: 1.5, rotation: 0, label: 'Flight Status Screen TV 1', status: 'active' },
      { id: 'c19', type: 'board', x: 15, y: -29, width: 6, height: 2, rotation: 0, label: 'Main Departures Information Board', status: 'active' },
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
  },
  {
    id: 'lhr-t5-sat',
    name: 'London Heathrow - Terminal 5',
    code: 'LHR-T5B',
    description: 'A modern parallel pier design focusing on optimal passenger distribution, luxury retail plazas, high-efficiency transit shuttle terminal integration, and dual-direction jetway alignment.',
    scalePixelsPerMeter: 3.8,
    dimensions: { width: 130, height: 60 },
    walls: [
      // Outer Boundary
      { id: 'w101', x1: -65, y1: -30, x2: 65, y2: -30, height: 9, thickness: 0.7, type: 'glass' },
      { id: 'w102', x1: 65, y1: -30, x2: 65, y2: 30, height: 9, thickness: 0.7, type: 'glass' },
      { id: 'w103', x1: 65, y1: 30, x2: -65, y2: 30, height: 9, thickness: 0.7, type: 'glass' },
      { id: 'w104', x1: -65, y1: 30, x2: -65, y2: -30, height: 9, thickness: 0.7, type: 'glass' },

      // Core Transit Pit in Middle
      { id: 'w105', x1: -15, y1: -30, x2: -15, y2: 30, height: 7, thickness: 0.6, type: 'concrete' },
      { id: 'w106', x1: 15, y1: -30, x2: 15, y2: 30, height: 7, thickness: 0.6, type: 'concrete' },

      // Interior lounge partitions (North & South)
      { id: 'w107', x1: -65, y1: -10, x2: -15, y2: -10, height: 5, thickness: 0.4, type: 'concrete' },
      { id: 'w108', x1: 15, y1: 10, x2: 65, y2: 10, height: 5, thickness: 0.4, type: 'concrete' },
    ],
    components: [
      // Gates
      { id: 'c101', type: 'gate', x: -55, y: -22, width: 7, height: 5, rotation: 0, label: 'Gate B32', status: 'busy', gateType: 'international' },
      { id: 'c102', type: 'gate', x: -35, y: -22, width: 7, height: 5, rotation: 0, label: 'Gate B34', status: 'active', gateType: 'international' },
      { id: 'c103', type: 'gate', x: 35, y: -22, width: 7, height: 5, rotation: 0, label: 'Gate B42', status: 'idle', gateType: 'international' },
      { id: 'c104', type: 'gate', x: 55, y: -22, width: 7, height: 5, rotation: 0, label: 'Gate B44', status: 'busy', gateType: 'international' },
      { id: 'c105', type: 'gate', x: -55, y: 22, width: 7, height: 5, rotation: Math.PI, label: 'Gate B33', status: 'active', gateType: 'international' },
      { id: 'c106', type: 'gate', x: -35, y: 22, width: 7, height: 5, rotation: Math.PI, label: 'Gate B35', status: 'busy', gateType: 'international' },
      { id: 'c107', type: 'gate', x: 35, y: 22, width: 7, height: 5, rotation: Math.PI, label: 'Gate B43', status: 'active', gateType: 'international' },
      { id: 'c108', type: 'gate', x: 55, y: 22, width: 7, height: 5, rotation: Math.PI, label: 'Gate B45', status: 'idle', gateType: 'international' },

      // Lounges
      { id: 'c109', type: 'lounge', x: -40, y: -18, width: 16, height: 6, rotation: 0, label: 'British Airways Concorde Bar', status: 'active' },
      { id: 'c110', type: 'lounge', x: 40, y: 18, width: 16, height: 6, rotation: 0, label: 'Galleries First Lounge West', status: 'active' },

      // Transit shuttle escalator core
      { id: 'c111', type: 'security', x: 0, y: 0, width: 10, height: 10, rotation: 0, label: 'T5 Track Transit Station', status: 'active' },

      // Duty free boutiques
      { id: 'c112', type: 'retail', x: -5, y: -18, width: 8, height: 5, rotation: 0, label: 'Harrods Boutique & Duty Free', status: 'busy' },
      { id: 'c113', type: 'retail', x: 5, y: 18, width: 8, height: 5, rotation: 0, label: 'Gordon Ramsay Plane Food', status: 'active' },
      { id: 'c114', type: 'elevator', x: -20, y: 0, width: 4, height: 4, rotation: 0, label: 'Heathrow Express Glass Lift', status: 'active' },
      { id: 'c115', type: 'steps', x: 20, y: 0, width: 5, height: 4, rotation: 0, label: 'T5 Multi-Level Escalators', status: 'active' },
      { id: 'c116', type: 'chair', x: -45, y: 0, width: 12, height: 6, rotation: 0, label: 'Terminal 5 Gate Waiting Lounge', status: 'active' },
      { id: 'c117', type: 'baggage', x: 0, y: 22, width: 16, height: 5, rotation: 0, label: 'International Baggage Carousel T5', status: 'active' },
      { id: 'c118', type: 'tv', x: -25, y: -28, width: 3, height: 1.5, rotation: 0, label: 'Flight Status Screen TV LHR', status: 'active' },
      { id: 'c119', type: 'board', x: 25, y: -28, width: 6, height: 2, rotation: 0, label: 'Heathrow T5 Departures Board', status: 'active' },
    ],
    nodes: [
      { id: 'n101', label: 'Underground Shuttle Terminal', type: 'terminal', x: 0, y: 0 },
      { id: 'n102', label: 'Central Duty-Free Interchange', type: 'retail', x: 0, y: -15 },
      { id: 'n103', label: 'West Lounge Lobby Connector', type: 'lounge', x: -35, y: 0 },
      { id: 'n104', label: 'East Lounge Lobby Connector', type: 'lounge', x: 35, y: 0 },
      { id: 'n105', label: 'Gate B32 Holding Lounge', type: 'gate', x: -55, y: -22 },
      { id: 'n106', label: 'Gate B45 Holding Lounge', type: 'gate', x: 55, y: 22 },
    ],
    edges: [
      { from: 'n101', to: 'n102', label: 'Arrival escalator', distance: 15 },
      { from: 'n102', to: 'n103', label: 'West Pier high-speed corridor', distance: 35 },
      { from: 'n102', to: 'n104', label: 'East Pier high-speed corridor', distance: 35 },
      { from: 'n103', to: 'n105', label: 'West walkway to Gate B32', distance: 25 },
      { from: 'n104', to: 'n106', label: 'East walkway to Gate B45', distance: 25 },
    ],
  },
  {
    id: 'atl-hartsfield-s',
    name: 'Atlanta - Concourse T',
    code: 'ATL-CT',
    description: 'An optimized linear double-sided concourse model centered around an underground Plane Train corridor transit shaft. Maximizes boarding density with quick turnaround jetway nodes.',
    scalePixelsPerMeter: 4.1,
    dimensions: { width: 140, height: 50 },
    walls: [
      { id: 'w201', x1: -70, y1: -25, x2: 70, y2: -25, height: 7, thickness: 0.6, type: 'concrete' },
      { id: 'w202', x1: 70, y1: -25, x2: 70, y2: 25, height: 7, thickness: 0.6, type: 'glass' },
      { id: 'w203', x1: 70, y1: 25, x2: -70, y2: 25, height: 7, thickness: 0.6, type: 'concrete' },
      { id: 'w204', x1: -70, y1: 25, x2: -70, y2: -25, height: 7, thickness: 0.6, type: 'glass' },
      { id: 'w205', x1: -70, y1: -4, x2: 70, y2: -4, height: 4, thickness: 0.3, type: 'divider' },
      { id: 'w206', x1: -70, y1: 4, x2: 70, y2: 4, height: 4, thickness: 0.3, type: 'divider' },
    ],
    components: [
      { id: 'c201', type: 'gate', x: -60, y: -16, width: 6, height: 4, rotation: 0, label: 'Gate T1', status: 'active', gateType: 'domestic' },
      { id: 'c202', type: 'gate', x: -42, y: -16, width: 6, height: 4, rotation: 0, label: 'Gate T2', status: 'busy', gateType: 'domestic' },
      { id: 'c203', type: 'gate', x: -24, y: -16, width: 6, height: 4, rotation: 0, label: 'Gate T3', status: 'idle', gateType: 'domestic' },
      { id: 'c204', type: 'gate', x: 24, y: -16, width: 6, height: 4, rotation: 0, label: 'Gate T4', status: 'active', gateType: 'domestic' },
      { id: 'c205', type: 'gate', x: 42, y: -16, width: 6, height: 4, rotation: 0, label: 'Gate T5', status: 'idle', gateType: 'domestic' },
      { id: 'c206', type: 'gate', x: 60, y: -16, width: 6, height: 4, rotation: 0, label: 'Gate T6', status: 'busy', gateType: 'domestic' },
      { id: 'c207', type: 'gate', x: -60, y: 16, width: 6, height: 4, rotation: Math.PI, label: 'Gate T7', status: 'active', gateType: 'domestic' },
      { id: 'c208', type: 'gate', x: -42, y: 16, width: 6, height: 4, rotation: Math.PI, label: 'Gate T8', status: 'busy', gateType: 'domestic' },
      { id: 'c209', type: 'gate', x: -24, y: 16, width: 6, height: 4, rotation: Math.PI, label: 'Gate T9', status: 'idle', gateType: 'domestic' },
      { id: 'c210', type: 'gate', x: 24, y: 16, width: 6, height: 4, rotation: Math.PI, label: 'Gate T10', status: 'active', gateType: 'domestic' },
      { id: 'c211', type: 'gate', x: 42, y: 16, width: 6, height: 4, rotation: Math.PI, label: 'Gate T11', status: 'active', gateType: 'domestic' },
      { id: 'c212', type: 'gate', x: 60, y: 16, width: 6, height: 4, rotation: Math.PI, label: 'Gate T12', status: 'busy', gateType: 'domestic' },
      { id: 'c213', type: 'security', x: 0, y: 0, width: 14, height: 6, rotation: 0, label: 'The Plane Train Station ATL-T', status: 'active' },
      { id: 'c214', type: 'retail', x: -10, y: -12, width: 8, height: 4, rotation: 0, label: 'Sweet Georgia Atrium Cafe', status: 'active' },
      { id: 'c215', type: 'retail', x: 10, y: 12, width: 8, height: 4, rotation: 0, label: 'ATL Tech Hub & Newsstand', status: 'active' },
      { id: 'c216', type: 'elevator', x: 0, y: -8, width: 4, height: 4, rotation: 0, label: 'Plane Train Concourse T Glass Lift', status: 'active' },
      { id: 'c217', type: 'steps', x: 0, y: 8, width: 5, height: 4, rotation: 0, label: 'Concourse Escalators & Steps', status: 'active' },
      { id: 'c218', type: 'chair', x: -50, y: 0, width: 12, height: 6, rotation: 0, label: 'Gate T1-T3 Waiting Area', status: 'active' },
      { id: 'c219', type: 'baggage', x: 50, y: 0, width: 14, height: 6, rotation: 0, label: 'Domestic Baggage Carousel ATL-T', status: 'active' },
      { id: 'c220', type: 'tv', x: -20, y: -22, width: 3, height: 1.5, rotation: 0, label: 'Atlanta Flight Display TV 1', status: 'active' },
      { id: 'c221', type: 'board', x: 20, y: -22, width: 6, height: 2, rotation: 0, label: 'Concourse T Departure Board', status: 'active' },
    ],
    nodes: [
      { id: 'n201', label: 'Plane Train Underground Lift', type: 'terminal', x: 0, y: 0 },
      { id: 'n202', label: 'Central Food Court Spine', type: 'retail', x: 0, y: 8 },
      { id: 'n203', label: 'Concourse West Corridor', type: 'terminal', x: -35, y: 0 },
      { id: 'n204', label: 'Concourse East Corridor', type: 'terminal', x: 35, y: 0 },
      { id: 'n205', label: 'Gate T1 Lobby Node', type: 'gate', x: -60, y: -16 },
      { id: 'n206', label: 'Gate T6 Lobby Node', type: 'gate', x: 60, y: -16 },
    ],
    edges: [
      { from: 'n201', to: 'n202', label: 'Mezzanine escalator', distance: 10 },
      { from: 'n201', to: 'n203', label: 'West linear speedwalk', distance: 35 },
      { from: 'n201', to: 'n204', label: 'East linear speedwalk', distance: 35 },
      { from: 'n203', to: 'n205', label: 'West connector terminal T1', distance: 25 },
      { from: 'n204', to: 'n206', label: 'East connector terminal T6', distance: 25 },
    ],
  },
];

export const ALL_AIRPORT_TEMPLATES: AirportPreset[] = [
  ...AIRPORT_PRESETS,
  {
    id: 'topo-square',
    name: 'Square Central Terminal',
    code: 'TOPO-SQ',
    description: 'Fully furnished symmetric square terminal layout featuring a central check-in hall, security lanes, retail zones, executive lounges, and abundant seating clusters.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 100, height: 100 },
    walls: [
      { id: 'wsq1', x1: -50, y1: -50, x2: 50, y2: -50, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wsq2', x1: 50, y1: -50, x2: 50, y2: 50, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wsq3', x1: 50, y1: 50, x2: -50, y2: 50, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wsq4', x1: -50, y1: 50, x2: -50, y2: -50, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'w_in_h1', x1: -50, y1: -18, x2: -26, y2: -18, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_h2', x1: 26, y1: -18, x2: 50, y2: -18, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_v1', x1: -26, y1: -50, x2: -26, y2: 50, height: 6, thickness: 0.5, type: 'glass' },
      { id: 'w_in_v2', x1: 26, y1: -50, x2: 26, y2: 50, height: 6, thickness: 0.5, type: 'glass' }
    ],
    components: [
      { id: 'csq1', type: 'gate', x: -25, y: -48, width: 6, height: 4, rotation: 0, label: 'Gate North 1', status: 'active', gateType: 'international' },
      { id: 'csq2', type: 'gate', x: 25, y: -48, width: 6, height: 4, rotation: 0, label: 'Gate North 2', status: 'active', gateType: 'international' },
      { id: 'csq3', type: 'security', x: 0, y: 10, width: 36, height: 10, rotation: 0, label: 'Central Security Screening', status: 'active' },
      { id: 'csq4', type: 'checkin', x: 0, y: -7, width: 36, height: 10, rotation: 0, label: 'Square Check-in Hall', status: 'active' },
      { id: 'csq5', type: 'baggage', x: 0, y: 28, width: 32, height: 10, rotation: 0, label: 'Baggage Claim Carousel', status: 'active' },
      { id: 'csq_chr1', type: 'chair', x: -10, y: -38, width: 8, height: 4, rotation: 0, label: 'Departure Seating A', status: 'active' },
      { id: 'csq_chr2', type: 'chair', x: 10, y: -38, width: 8, height: 4, rotation: 0, label: 'Departure Seating B', status: 'active' },
      { id: 'csq_tv1', type: 'tv', x: -6, y: -46, width: 5, height: 2, rotation: 0, label: 'Flight Info TV', status: 'active' },
      { id: 'csq_brd', type: 'board', x: 0, y: -16, width: 10, height: 3, rotation: 0, label: 'Master Departures Board', status: 'active' }
    ],
    nodes: [{ id: 'nsq1', label: 'Square Atrium Center', type: 'terminal', x: 0, y: 0 }],
    edges: []
  },
  {
    id: 'topo-rectangle',
    name: 'Rectangular Terminal',
    code: 'TOPO-RECT',
    description: 'Fully furnished spacious rectangular terminal layout optimized for high passenger capacity, dual concourse flow, and luxury duty-free retail.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 120, height: 80 },
    walls: [
      { id: 'wrc1', x1: -60, y1: -40, x2: 60, y2: -40, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wrc2', x1: 60, y1: -40, x2: 60, y2: 40, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wrc3', x1: 60, y1: 40, x2: -60, y2: 40, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wrc4', x1: -60, y1: 40, x2: -60, y2: -40, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wrc_h1', x1: -60, y1: -12, x2: 60, y2: -12, height: 6, thickness: 0.5, type: 'divider' },
      { id: 'wrc_h2', x1: -60, y1: 12, x2: 60, y2: 12, height: 6, thickness: 0.5, type: 'divider' }
    ],
    components: [
      { id: 'crc1', type: 'gate', x: -40, y: -37, width: 6, height: 4, rotation: 0, label: 'Gate R1', status: 'active', gateType: 'international' },
      { id: 'crc2', type: 'gate', x: 0, y: -37, width: 6, height: 4, rotation: 0, label: 'Gate R2', status: 'active', gateType: 'international' },
      { id: 'crc3', type: 'gate', x: 40, y: -37, width: 6, height: 4, rotation: 0, label: 'Gate R3', status: 'active', gateType: 'international' },
      { id: 'crc4', type: 'security', x: 0, y: 0, width: 22, height: 8, rotation: 0, label: 'Rectangular Security Hub', status: 'active' },
      { id: 'crc5', type: 'checkin', x: 0, y: -24, width: 36, height: 8, rotation: 0, label: 'Check-In Hall', status: 'active' },
      { id: 'crc6', type: 'baggage', x: 0, y: 26, width: 32, height: 10, rotation: 0, label: 'Baggage Claim Carousel', status: 'active' },
      { id: 'crc7', type: 'chair', x: -20, y: -30, width: 8, height: 4, rotation: 0, label: 'Seating West', status: 'active' },
      { id: 'crc8', type: 'chair', x: 20, y: -30, width: 8, height: 4, rotation: 0, label: 'Seating East', status: 'active' },
      { id: 'crc9', type: 'retail', x: -45, y: 26, width: 14, height: 10, rotation: 0, label: 'Duty Free Shop', status: 'active' },
      { id: 'crc10', type: 'lounge', x: 45, y: 26, width: 14, height: 10, rotation: 0, label: 'Executive Lounge', status: 'active' },
      { id: 'crc_tv', type: 'tv', x: 0, y: -35, width: 6, height: 2, rotation: 0, label: 'Flight Info Board', status: 'active' }
    ],
    nodes: [{ id: 'nrc1', label: 'Rectangle Core', type: 'terminal', x: 0, y: 0 }],
    edges: []
  },
  {
    id: 'topo-simplesq',
    name: 'Simple Square Terminal',
    code: 'TOPO-SSQ',
    description: 'Fully furnished square terminal featuring balanced boarding gates, retail duty-free zones, check-in hall, security screening, baggage claim, executive lounges, and abundant seating clusters.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 100, height: 100 },
    walls: [
      // Outer perimeter
      { id: 'wss1', x1: -50, y1: -50, x2: 50, y2: -50, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wss2', x1: 50, y1: -50, x2: 50, y2: 50, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wss3', x1: 50, y1: 50, x2: -50, y2: 50, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wss4', x1: -50, y1: 50, x2: -50, y2: -50, height: 8, thickness: 0.8, type: 'concrete' },
      // Interior partition walls matching blueprint layout precisely
      { id: 'w_in_h1', x1: -50, y1: -18, x2: -26, y2: -18, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_h2', x1: 26, y1: -18, x2: 50, y2: -18, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_h3', x1: -50, y1: 4, x2: -26, y2: 4, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_h4', x1: 26, y1: 4, x2: 50, y2: 4, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_h5', x1: -50, y1: 16, x2: 50, y2: 16, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_v1', x1: -26, y1: -50, x2: -26, y2: 50, height: 6, thickness: 0.5, type: 'glass' },
      { id: 'w_in_v2', x1: 26, y1: -50, x2: 26, y2: 50, height: 6, thickness: 0.5, type: 'glass' },
      // Sub-partition walls inside retail & lounges
      { id: 'w_sub1', x1: -38, y1: -34, x2: -38, y2: -20, height: 5, thickness: 0.4, type: 'concrete' },
      { id: 'w_sub2', x1: 38, y1: -34, x2: 38, y2: -20, height: 5, thickness: 0.4, type: 'concrete' },
      { id: 'w_sub3', x1: -38, y1: 24, x2: -38, y2: 38, height: 5, thickness: 0.4, type: 'concrete' },
      { id: 'w_sub4', x1: 38, y1: 24, x2: 38, y2: 38, height: 5, thickness: 0.4, type: 'concrete' }
    ],
    components: [
      // Gates (7 gates around perimeter)
      { id: 'ss_g1', type: 'gate', x: -25, y: -48, width: 6, height: 4, rotation: 0, label: 'Gate 1', status: 'active', gateType: 'international' },
      { id: 'ss_g2', type: 'gate', x: 0, y: -48, width: 6, height: 4, rotation: 0, label: 'Gate 2', status: 'active', gateType: 'international' },
      { id: 'ss_g3', type: 'gate', x: 25, y: -48, width: 6, height: 4, rotation: 0, label: 'Gate 3', status: 'active', gateType: 'international' },
      { id: 'ss_g4', type: 'gate', x: 48, y: -25, width: 4, height: 6, rotation: Math.PI/2, label: 'Gate 4', status: 'active', gateType: 'international' },
      { id: 'ss_g5', type: 'gate', x: -48, y: 25, width: 4, height: 6, rotation: -Math.PI/2, label: 'Gate 5', status: 'active', gateType: 'domestic' },
      { id: 'ss_g6', type: 'gate', x: -48, y: -25, width: 4, height: 6, rotation: -Math.PI/2, label: 'Gate 6', status: 'active', gateType: 'international' },
      { id: 'ss_g7', type: 'gate', x: 48, y: 25, width: 4, height: 6, rotation: Math.PI/2, label: 'Gate 7', status: 'active', gateType: 'domestic' },
      
      // Rooms & Zones
      { id: 'ss_ret1', type: 'retail', x: -38, y: -34, width: 20, height: 14, rotation: 0, label: 'Retail Duty Free North-West', status: 'active' },
      { id: 'ss_ret2', type: 'retail', x: 38, y: -34, width: 20, height: 14, rotation: 0, label: 'Retail Duty Free North-East', status: 'active' },
      { id: 'ss_dep', type: 'waiting', x: 0, y: -34, width: 24, height: 14, rotation: 0, label: 'Departure Lounge', status: 'active' },
      { id: 'ss_chk', type: 'checkin', x: 0, y: -7, width: 42, height: 10, rotation: 0, label: 'Check-In Hall', status: 'active' },
      { id: 'ss_sec', type: 'security', x: 0, y: 10, width: 42, height: 10, rotation: 0, label: 'Security Screening', status: 'active' },
      { id: 'ss_bag', type: 'baggage', x: 0, y: 24, width: 36, height: 12, rotation: 0, label: 'Baggage Claim Carousel', status: 'active' },
      { id: 'ss_arr', type: 'waiting', x: 0, y: 40, width: 42, height: 12, rotation: 0, label: 'Arrival Hall & Main Entrance', status: 'active' },
      { id: 'ss_lft1', type: 'elevator', x: -38, y: -7, width: 10, height: 10, rotation: 0, label: 'Lift Tower West', status: 'active' },
      { id: 'ss_lft2', type: 'elevator', x: 38, y: -7, width: 10, height: 10, rotation: 0, label: 'Lift Tower East', status: 'active' },
      { id: 'ss_rst1', type: 'restroom', x: -38, y: 10, width: 10, height: 10, rotation: 0, label: 'Restrooms West', status: 'active' },
      { id: 'ss_rst2', type: 'restroom', x: 38, y: 10, width: 10, height: 10, rotation: 0, label: 'Restrooms East', status: 'active' },
      { id: 'ss_lng1', type: 'lounge', x: -38, y: 33, width: 20, height: 14, rotation: 0, label: 'Lounge South-West', status: 'active' },
      { id: 'ss_lng2', type: 'lounge', x: 38, y: 33, width: 20, height: 14, rotation: 0, label: 'Lounge South-East', status: 'active' },
      { id: 'ss_st1', type: 'steps', x: -16, y: -7, width: 6, height: 6, rotation: 0, label: 'Mezzanine Escalators West', status: 'active' },
      { id: 'ss_st2', type: 'steps', x: 16, y: -7, width: 6, height: 6, rotation: 0, label: 'Mezzanine Escalators East', status: 'active' },

      // Abundant Furniture & Seating Clusters (Departure Lounge)
      { id: 'ss_chr1', type: 'chair', x: -10, y: -38, width: 7, height: 4, rotation: 0, label: 'Departure Seating A1', status: 'active' },
      { id: 'ss_chr2', type: 'chair', x: -2, y: -38, width: 7, height: 4, rotation: 0, label: 'Departure Seating A2', status: 'active' },
      { id: 'ss_chr3', type: 'chair', x: 6, y: -38, width: 7, height: 4, rotation: 0, label: 'Departure Seating A3', status: 'active' },
      { id: 'ss_chr4', type: 'chair', x: -10, y: -30, width: 7, height: 4, rotation: 0, label: 'Departure Seating B1', status: 'active' },
      { id: 'ss_chr5', type: 'chair', x: -2, y: -30, width: 7, height: 4, rotation: 0, label: 'Departure Seating B2', status: 'active' },
      { id: 'ss_chr6', type: 'chair', x: 6, y: -30, width: 7, height: 4, rotation: 0, label: 'Departure Seating B3', status: 'active' },

      // Check-In Seating & Desks
      { id: 'ss_chk_s1', type: 'chair', x: -15, y: -3, width: 6, height: 3, rotation: 0, label: 'Check-In Seating West', status: 'active' },
      { id: 'ss_chk_s2', type: 'chair', x: 15, y: -3, width: 6, height: 3, rotation: 0, label: 'Check-In Seating East', status: 'active' },
      { id: 'ss_chk_s3', type: 'chair', x: -15, y: -11, width: 6, height: 3, rotation: 0, label: 'Queue Seating West', status: 'active' },
      { id: 'ss_chk_s4', type: 'chair', x: 15, y: -11, width: 6, height: 3, rotation: 0, label: 'Queue Seating East', status: 'active' },

      // Security Checkpoint Benches
      { id: 'ss_sec_b1', type: 'chair', x: -12, y: 10, width: 5, height: 3, rotation: 0, label: 'Security Bin Drop West', status: 'active' },
      { id: 'ss_sec_b2', type: 'chair', x: 12, y: 10, width: 5, height: 3, rotation: 0, label: 'Security Bin Drop East', status: 'active' },

      // Arrival & Baggage Seating
      { id: 'ss_arr_c1', type: 'chair', x: -14, y: 44, width: 8, height: 4, rotation: 0, label: 'Arrival Waiting Bench West', status: 'active' },
      { id: 'ss_arr_c2', type: 'chair', x: 14, y: 44, width: 8, height: 4, rotation: 0, label: 'Arrival Waiting Bench East', status: 'active' },

      // Media & Info Screens (TVs & Boards)
      { id: 'ss_tv1', type: 'tv', x: -8, y: -44, width: 5, height: 2, rotation: 0, label: 'Flight Info TV West', status: 'active' },
      { id: 'ss_tv2', type: 'tv', x: 8, y: -44, width: 5, height: 2, rotation: 0, label: 'Flight Info TV East', status: 'active' },
      { id: 'ss_tv3', type: 'tv', x: -20, y: -16, width: 4, height: 2, rotation: 0, label: 'Check-In Monitor West', status: 'active' },
      { id: 'ss_tv4', type: 'tv', x: 20, y: -16, width: 4, height: 2, rotation: 0, label: 'Check-In Monitor East', status: 'active' },
      { id: 'ss_brd', type: 'board', x: 0, y: -14, width: 12, height: 3, rotation: 0, label: 'Master Departures Information Board', status: 'active' }
    ],
    nodes: [{ id: 'nss1', label: 'Simple Square Core Atrium', type: 'terminal', x: 0, y: 0 }],
    edges: []
  },
  {
    id: 'topo-lshape',
    name: 'L-Shaped Terminal',
    code: 'TOPO-L',
    description: 'Fully furnished L-shaped terminal layout with intersecting concourse wings, central security check, retail duty-free, check-in hall, and abundant seating clusters.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 110, height: 90 },
    walls: [
      { id: 'wl1', x1: -55, y1: -45, x2: 55, y2: -45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wl2', x1: 55, y1: -45, x2: 55, y2: -15, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wl3', x1: 55, y1: -15, x2: 15, y2: -15, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wl4', x1: 15, y1: -15, x2: 15, y2: 45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wl5', x1: 15, y1: 45, x2: -55, y2: 45, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wl6', x1: -55, y1: 45, x2: -55, y2: -45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'w_in_l1', x1: -55, y1: -18, x2: -25, y2: -18, height: 6, thickness: 0.5, type: 'divider' },
      { id: 'w_in_l2', x1: -55, y1: 12, x2: 15, y2: 12, height: 6, thickness: 0.5, type: 'divider' }
    ],
    components: [
      { id: 'cl1', type: 'gate', x: -30, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate L1', status: 'active', gateType: 'international' },
      { id: 'cl2', type: 'gate', x: 0, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate L2', status: 'active', gateType: 'international' },
      { id: 'cl3', type: 'gate', x: 35, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate L3', status: 'active', gateType: 'international' },
      { id: 'cl4', type: 'gate', x: 53, y: -30, width: 4, height: 6, rotation: Math.PI/2, label: 'Gate L4', status: 'active', gateType: 'domestic' },
      { id: 'cl5', type: 'gate', x: -53, y: 25, width: 4, height: 6, rotation: -Math.PI/2, label: 'Gate L5', status: 'active', gateType: 'domestic' },
      { id: 'cl_ret', type: 'retail', x: -40, y: -32, width: 22, height: 12, rotation: 0, label: 'Duty Free Retail Shop', status: 'active' },
      { id: 'cl_dep', type: 'waiting', x: 0, y: -32, width: 26, height: 12, rotation: 0, label: 'Departure Lounge', status: 'active' },
      { id: 'cl_chk', type: 'checkin', x: -20, y: -3, width: 34, height: 10, rotation: 0, label: 'Check-In Hall', status: 'active' },
      { id: 'cl_sec', type: 'security', x: -20, y: 28, width: 34, height: 10, rotation: 0, label: 'Security Screening Hub', status: 'active' },
      { id: 'cl_bag', type: 'baggage', x: -20, y: 15, width: 30, height: 8, rotation: 0, label: 'Baggage Claim Carousel', status: 'active' },
      { id: 'cl_chr1', type: 'chair', x: -8, y: -35, width: 8, height: 4, rotation: 0, label: 'Seating Cluster A', status: 'active' },
      { id: 'cl_chr2', type: 'chair', x: 8, y: -35, width: 8, height: 4, rotation: 0, label: 'Seating Cluster B', status: 'active' },
      { id: 'cl_tv', type: 'tv', x: 0, y: -41, width: 5, height: 2, rotation: 0, label: 'Flight Info Screen', status: 'active' },
      { id: 'cl_lft', type: 'elevator', x: 40, y: -28, width: 8, height: 8, rotation: 0, label: 'Concourse Elevator Tower', status: 'active' }
    ],
    nodes: [{ id: 'nl1', label: 'Main Concourse L-Junction', type: 'terminal', x: -20, y: -5 }],
    edges: []
  },
  {
    id: 'topo-ushape',
    name: 'U-Shaped Terminal',
    code: 'TOPO-U',
    description: 'Fully furnished horseshoe U-shape layout enclosing apron ramp space with parallel boarding piers, luxury retail, departure lounge, check-in, and baggage claim.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 120, height: 90 },
    walls: [
      { id: 'wu1', x1: -60, y1: -45, x2: 60, y2: -45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wu2', x1: 60, y1: -45, x2: 60, y2: 45, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wu3', x1: 60, y1: 45, x2: -60, y2: 45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wu4', x1: -60, y1: 45, x2: -60, y2: -45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'w_in_u1', x1: -60, y1: -18, x2: -30, y2: -18, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_u2', x1: 30, y1: -18, x2: 60, y2: -18, height: 6, thickness: 0.5, type: 'concrete' },
      { id: 'w_in_u3', x1: -30, y1: -45, x2: -30, y2: 45, height: 6, thickness: 0.5, type: 'glass' },
      { id: 'w_in_u4', x1: 30, y1: -45, x2: 30, y2: 45, height: 6, thickness: 0.5, type: 'glass' }
    ],
    components: [
      { id: 'cu1', type: 'gate', x: -45, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate U1', status: 'active', gateType: 'international' },
      { id: 'cu2', type: 'gate', x: 0, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate U2', status: 'active', gateType: 'international' },
      { id: 'cu3', type: 'gate', x: 45, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate U3', status: 'active', gateType: 'international' },
      { id: 'cu4', type: 'gate', x: 58, y: -20, width: 4, height: 6, rotation: Math.PI/2, label: 'Gate U4', status: 'active', gateType: 'domestic' },
      { id: 'cu5', type: 'gate', x: 58, y: 20, width: 4, height: 6, rotation: Math.PI/2, label: 'Gate U5', status: 'active', gateType: 'domestic' },
      { id: 'cu_ret1', type: 'retail', x: -45, y: -31, width: 22, height: 12, rotation: 0, label: 'Retail Duty Free West', status: 'active' },
      { id: 'cu_ret2', type: 'retail', x: 45, y: -31, width: 22, height: 12, rotation: 0, label: 'Retail Duty Free East', status: 'active' },
      { id: 'cu_dep', type: 'waiting', x: 0, y: -31, width: 28, height: 12, rotation: 0, label: 'Departure Lounge', status: 'active' },
      { id: 'cu_chk', type: 'checkin', x: 0, y: -6, width: 46, height: 10, rotation: 0, label: 'Check-In Hall', status: 'active' },
      { id: 'cu_sec', type: 'security', x: 0, y: 10, width: 46, height: 10, rotation: 0, label: 'Security Screening', status: 'active' },
      { id: 'cu_bag', type: 'baggage', x: 0, y: 26, width: 38, height: 10, rotation: 0, label: 'Baggage Claim Carousel', status: 'active' },
      { id: 'cu_chr1', type: 'chair', x: -10, y: -35, width: 8, height: 4, rotation: 0, label: 'Seating A', status: 'active' },
      { id: 'cu_chr2', type: 'chair', x: 10, y: -35, width: 8, height: 4, rotation: 0, label: 'Seating B', status: 'active' },
      { id: 'cu_lft1', type: 'elevator', x: -45, y: 5, width: 8, height: 8, rotation: 0, label: 'Lift Tower West', status: 'active' },
      { id: 'cu_lft2', type: 'elevator', x: 45, y: 5, width: 8, height: 8, rotation: 0, label: 'Lift Tower East', status: 'active' },
      { id: 'cu_tv', type: 'tv', x: 0, y: -41, width: 5, height: 2, rotation: 0, label: 'Flight Status Display', status: 'active' }
    ],
    nodes: [{ id: 'nu1', label: 'U-Core Atrium', type: 'terminal', x: 0, y: 0 }],
    edges: []
  },
  {
    id: 'topo-tshape',
    name: 'T-Shaped Terminal',
    code: 'TOPO-T',
    description: 'Fully furnished T-shaped terminal configuration featuring a transverse concourse wing, central security hub, departure lounge, check-in, and baggage claim.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 120, height: 90 },
    walls: [
      { id: 'wt1', x1: -60, y1: -45, x2: 60, y2: -45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wt2', x1: 60, y1: -45, x2: 60, y2: -15, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wt3', x1: 60, y1: -15, x2: 25, y2: -15, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wt4', x1: 25, y1: -15, x2: 25, y2: 45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wt5', x1: 25, y1: 45, x2: -25, y2: 45, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wt6', x1: -25, y1: 45, x2: -25, y2: -15, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wt7', x1: -25, y1: -15, x2: -60, y2: -15, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wt8', x1: -60, y1: -15, x2: -60, y2: -45, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wt_in1', x1: -60, y1: -30, x2: 60, y2: -30, height: 6, thickness: 0.5, type: 'divider' }
    ],
    components: [
      { id: 'ct1', type: 'gate', x: -40, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate T1', status: 'active', gateType: 'international' },
      { id: 'ct2', type: 'gate', x: 0, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate T2', status: 'active', gateType: 'international' },
      { id: 'ct3', type: 'gate', x: 40, y: -43, width: 6, height: 4, rotation: 0, label: 'Gate T3', status: 'active', gateType: 'international' },
      { id: 'ct4', type: 'gate', x: 58, y: -22, width: 4, height: 6, rotation: Math.PI/2, label: 'Gate T4', status: 'active', gateType: 'domestic' },
      { id: 'ct5', type: 'gate', x: -58, y: -22, width: 4, height: 6, rotation: -Math.PI/2, label: 'Gate T5', status: 'active', gateType: 'domestic' },
      { id: 'ct_ret1', type: 'retail', x: -45, y: -36, width: 22, height: 10, rotation: 0, label: 'Retail Duty Free West', status: 'active' },
      { id: 'ct_ret2', type: 'retail', x: 45, y: -36, width: 22, height: 10, rotation: 0, label: 'Retail Duty Free East', status: 'active' },
      { id: 'ct_dep', type: 'waiting', x: 0, y: -36, width: 26, height: 10, rotation: 0, label: 'Departure Lounge', status: 'active' },
      { id: 'ct_chk', type: 'checkin', x: 0, y: -8, width: 34, height: 10, rotation: 0, label: 'Check-In Hall', status: 'active' },
      { id: 'ct_sec', type: 'security', x: 0, y: 10, width: 34, height: 10, rotation: 0, label: 'Security Screening Hub', status: 'active' },
      { id: 'ct_bag', type: 'baggage', x: 0, y: 26, width: 30, height: 10, rotation: 0, label: 'Baggage Claim Carousel', status: 'active' },
      { id: 'ct_chr1', type: 'chair', x: -10, y: -33, width: 8, height: 4, rotation: 0, label: 'Seating A', status: 'active' },
      { id: 'ct_chr2', type: 'chair', x: 10, y: -33, width: 8, height: 4, rotation: 0, label: 'Seating B', status: 'active' },
      { id: 'ct_tv', type: 'tv', x: 0, y: -41, width: 5, height: 2, rotation: 0, label: 'Flight Info Screen', status: 'active' },
      { id: 'ct_lft', type: 'elevator', x: -45, y: -22, width: 8, height: 8, rotation: 0, label: 'Lift Tower', status: 'active' }
    ],
    nodes: [{ id: 'nt1', label: 'T-Junction Hub', type: 'terminal', x: 0, y: 0 }],
    edges: []
  },
  {
    id: 'topo-doublepier',
    name: 'Double Pier Terminal',
    code: 'TOPO-DP',
    description: 'Fully furnished high-capacity dual pier terminal model with two parallel boarding concourses, Pier A, Pier B, central passenger processing spine, security, check-in, and baggage claim.',
    scalePixelsPerMeter: 4.0,
    dimensions: { width: 130, height: 90 },
    walls: [
      { id: 'wdp1', x1: -65, y1: -45, x2: 65, y2: -45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wdp2', x1: 65, y1: -45, x2: 65, y2: 45, height: 8, thickness: 0.8, type: 'glass' },
      { id: 'wdp3', x1: 65, y1: 45, x2: -65, y2: 45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wdp4', x1: -65, y1: 45, x2: -65, y2: -45, height: 8, thickness: 0.8, type: 'concrete' },
      { id: 'wdp5', x1: -50, y1: -25, x2: 50, y2: -25, height: 6, thickness: 0.5, type: 'divider' },
      { id: 'wdp6', x1: -50, y1: 25, x2: 50, y2: 25, height: 6, thickness: 0.5, type: 'divider' }
    ],
    components: [
      { id: 'cdp1', type: 'gate', x: -35, y: -43, width: 6, height: 4, rotation: 0, label: 'Pier A Gate 1', status: 'active', gateType: 'international' },
      { id: 'cdp2', type: 'gate', x: 0, y: -43, width: 6, height: 4, rotation: 0, label: 'Pier A Gate 2', status: 'active', gateType: 'international' },
      { id: 'cdp3', type: 'gate', x: 35, y: -43, width: 6, height: 4, rotation: 0, label: 'Pier A Gate 3', status: 'active', gateType: 'international' },
      { id: 'cdp4', type: 'gate', x: -35, y: 43, width: 6, height: 4, rotation: Math.PI, label: 'Pier B Gate 1', status: 'active', gateType: 'international' },
      { id: 'cdp5', type: 'gate', x: 0, y: 43, width: 6, height: 4, rotation: Math.PI, label: 'Pier B Gate 2', status: 'active', gateType: 'international' },
      { id: 'cdp6', type: 'gate', x: 35, y: 43, width: 6, height: 4, rotation: Math.PI, label: 'Pier B Gate 3', status: 'active', gateType: 'international' },
      { id: 'cdp_dep', type: 'waiting', x: 0, y: -35, width: 40, height: 16, rotation: 0, label: 'Pier A Departure Lounge', status: 'active' },
      { id: 'cdp_chk', type: 'checkin', x: 0, y: -12, width: 48, height: 10, rotation: 0, label: 'Central Check-In Hall', status: 'active' },
      { id: 'cdp_sec', type: 'security', x: 0, y: 5, width: 48, height: 10, rotation: 0, label: 'Security Screening Hub', status: 'active' },
      { id: 'cdp_bag', type: 'baggage', x: 0, y: 19, width: 42, height: 10, rotation: 0, label: 'Baggage Claim Carousel', status: 'active' },
      { id: 'cdp_arr', type: 'waiting', x: 0, y: 34, width: 48, height: 14, rotation: 0, label: 'Pier B Arrival Hall', status: 'active' },
      { id: 'cdp_chr1', type: 'chair', x: -15, y: -35, width: 8, height: 4, rotation: 0, label: 'Pier A Seating 1', status: 'active' },
      { id: 'cdp_chr2', type: 'chair', x: 15, y: -35, width: 8, height: 4, rotation: 0, label: 'Pier A Seating 2', status: 'active' },
      { id: 'cdp_chr3', type: 'chair', x: -15, y: 34, width: 8, height: 4, rotation: 0, label: 'Pier B Seating 1', status: 'active' },
      { id: 'cdp_chr4', type: 'chair', x: 15, y: 34, width: 8, height: 4, rotation: 0, label: 'Pier B Seating 2', status: 'active' },
      { id: 'cdp_tv1', type: 'tv', x: -10, y: -41, width: 5, height: 2, rotation: 0, label: 'Pier A Flight TV', status: 'active' },
      { id: 'cdp_tv2', type: 'tv', x: 10, y: -41, width: 5, height: 2, rotation: 0, label: 'Pier B Flight TV', status: 'active' }
    ],
    nodes: [{ id: 'ndp1', label: 'Central Double Pier Atrium', type: 'terminal', x: 0, y: 0 }],
    edges: []
  }
];

export const EMPTY_PRESET: AirportPreset = {
  id: 'empty-unreconstructed',
  name: 'Analyzing Blueprint Layout',
  code: 'BLANK',
  description: 'Initiating custom blueprint semantic extraction...',
  scalePixelsPerMeter: 4.0,
  dimensions: { width: 100, height: 60 },
  walls: [],
  components: [],
  nodes: [],
  edges: []
};
