export type CameraMode = 'grid' | 'topographic' | 'thermal';

export type GameMode = 'free' | 'rally' | 'recon' | 'storm';

export type GamePhase = 'ready' | 'playing' | 'victory' | 'gameover';

export type WorkspaceTab = 'checklist' | 'sandbox' | 'concepts' | 'assessment';

export interface DroneState {
  x: number;
  y: number;
  z: number;
  heading: number;
  vx: number;
  vy: number;
  battery: number;
  hull: number;
  flying: boolean;
  mission: boolean;
}

export interface SimConfig {
  labTitle: string;
  accentColor: string;
  missionAltitude: number;
  thrustPower: number;
  dragDamping: number;
  batteryDrainScale: number;
}

export interface WaypointTarget {
  id: number;
  x: number;
  y: number;
  minAlt: number;
  maxAlt: number;
  radius: number;
  collected: boolean;
  kind: 'ring' | 'recon';
}

export interface BatteryPickup {
  id: number;
  x: number;
  y: number;
  active: boolean;
}

export interface StormHazard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface GameSession {
  mode: GameMode;
  phase: GamePhase;
  score: number;
  combo: number;
  bestCombo: number;
  timeLeft: number;
  elapsed: number;
  targetsCleared: number;
  targetsTotal: number;
  reason: string;
}

export interface HighScores {
  rally: number;
  recon: number;
  storm: number;
}

export interface CapturedPhoto {
  id: string;
  timestamp: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  cameraMode: CameraMode;
  dataUrl: string;
}

export interface MissionProgress {
  tookOff: boolean;
  directionsMoved: Set<string>;
  rotated: boolean;
  changedAltitude: boolean;
  stabilized: boolean;
  landed: boolean;
  capturedPhoto: boolean;
  ranMiniMission: boolean;
  customizedParameter: boolean;
  explainedArchitecture: boolean;
}
