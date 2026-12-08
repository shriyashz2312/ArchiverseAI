export interface StagedObject {
  id: string;
  name: string;
  category: 'Waiting Areas' | 'Check-in Areas' | 'Security Zones' | 'Baggage Claim' | 'Food Court' | 'Retail Areas';
  type: string;
  material: string;
  dimensions: { width: number; height: number; depth: number };
  purpose: string;
  capacity: number;
  placementReason: string;
  accessibilityImpact: string;
  walkingEfficiency: string;
  expectedUsage: string;
  confidence: number; // percentage, e.g. 98
  // 3D positioning
  x: number;
  y: number;
  z: number;
  rotation: number;
  scale: { x: number; y: number; z: number };
}

export interface StagingReport {
  furnitureCount: number;
  comfortScore: number;
  accessibilityScore: number;
  safetyScore: number;
  spaceUtilizationScore: number;
  passengerFlowScore: number;
  overallScore: number;
}
