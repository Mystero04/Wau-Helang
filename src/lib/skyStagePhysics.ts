export const STAGE_WIDTH = 360;
export const STAGE_HEIGHT = 285;
export const KITE_CENTER_X = 180;
export const KITE_CENTER_Y = 150;
export const BRIDLE_LOCAL_X = 180;
export const BRIDLE_LOCAL_Y = 122;
export const STRING_BASE_X = 180;
export const STRING_BASE_Y = 285;

export interface CursorTarget {
  active: boolean;
  dragging: boolean;
  nx: number; // [-1, 1] left..right
  ny: number; // [-1, 1] top..bottom
  vx: number; // normalized velocity x
  vy: number; // normalized velocity y
}

export interface SkyStageState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tiltDeg: number;
  cloudOffsetX: number;
  cloudOffsetY: number;
  windSpeedKmh: number;
  streamOffset: number;
  gustStrength: number;
}

export interface StageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createInitialSkyStageState(): SkyStageState {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tiltDeg: 0,
    cloudOffsetX: 0,
    cloudOffsetY: 0,
    windSpeedKmh: 12,
    streamOffset: 0,
    gustStrength: 0,
  };
}

export function normalizeStagePointer(
  clientX: number,
  clientY: number,
  rect: StageRect
): { nx: number; ny: number } {
  if (rect.width <= 0 || rect.height <= 0) {
    return { nx: 0, ny: 0 };
  }
  const rawX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const rawY = ((clientY - rect.top) / rect.height) * 2 - 1;
  return {
    nx: clamp(rawX, -1, 1),
    ny: clamp(rawY, -1, 1),
  };
}

export function computeTargetPose(
  cursor: CursorTarget,
  timeSec: number,
  breezeOn: boolean
): {
  targetX: number;
  targetY: number;
  targetTilt: number;
  targetWindKmh: number;
  gustTarget: number;
} {
  const ambientX = breezeOn ? Math.sin(timeSec * 1.35) * 6 : 0;
  const ambientY = breezeOn ? Math.sin(timeSec * 2.1) * 5.5 - 2 : 0;
  const ambientTilt = breezeOn ? Math.sin(timeSec * 1.35) * 2.4 : 0;
  const baseWind = breezeOn ? 12 + Math.sin(timeSec * 0.9) * 2 : 2;

  if (!cursor.active) {
    return {
      targetX: ambientX,
      targetY: ambientY,
      targetTilt: ambientTilt,
      targetWindKmh: clamp(baseWind, 0, 34),
      gustTarget: 0,
    };
  }

  const pointerSpeed = Math.hypot(cursor.vx, cursor.vy);
  const velocityBank = clamp(cursor.vx * (cursor.dragging ? 22 : 16), -10, 10);

  if (cursor.dragging) {
    const targetX = clamp(cursor.nx * 28 + ambientX * 0.35, -30, 30);
    const targetY = clamp(cursor.ny * 18 + ambientY * 0.35, -22, 16);
    const targetTilt = clamp(cursor.nx * 16 + velocityBank, -22, 22);
    const targetWindKmh = clamp(
      Math.max(baseWind, 15) + Math.hypot(cursor.nx, cursor.ny) * 7 + pointerSpeed * 12,
      6,
      34
    );
    return {
      targetX,
      targetY,
      targetTilt,
      targetWindKmh,
      gustTarget: clamp(0.65 + pointerSpeed * 0.5, 0.65, 1),
    };
  }

  const targetX = clamp(cursor.nx * 18 + ambientX * 0.65, -24, 24);
  const targetY = clamp(cursor.ny * 12 + ambientY * 0.65, -18, 14);
  const targetTilt = clamp(cursor.nx * 11 + velocityBank + ambientTilt * 0.5, -18, 18);
  const targetWindKmh = clamp(
    baseWind + Math.hypot(cursor.nx, cursor.ny) * 4.5 + pointerSpeed * 10,
    2,
    30
  );

  return {
    targetX,
    targetY,
    targetTilt,
    targetWindKmh,
    gustTarget: clamp(0.3 + pointerSpeed * 0.6, 0.3, 1),
  };
}

export function stepSkyStageState(
  prev: SkyStageState,
  cursor: CursorTarget,
  timeSec: number,
  dtSec: number,
  breezeOn: boolean
): SkyStageState {
  const dt = clamp(dtSec, 0.001, 0.05);
  const { targetX, targetY, targetTilt, targetWindKmh, gustTarget } =
    computeTargetPose(cursor, timeSec, breezeOn);

  const stiffness = cursor.dragging ? 120 : 68;
  const damping = cursor.dragging ? 16 : 12.5;

  const ax = (targetX - prev.x) * stiffness - prev.vx * damping;
  const ay = (targetY - prev.y) * stiffness - prev.vy * damping;

  const nextVx = prev.vx + ax * dt;
  const nextVy = prev.vy + ay * dt;
  const nextX = clamp(prev.x + nextVx * dt, -32, 32);
  const nextY = clamp(prev.y + nextVy * dt, -24, 18);

  const smoothFactor = 1 - Math.exp(-10 * dt);
  const nextTilt = prev.tiltDeg + (targetTilt - prev.tiltDeg) * smoothFactor;
  const nextWind = prev.windSpeedKmh + (targetWindKmh - prev.windSpeedKmh) * (1 - Math.exp(-6 * dt));
  const nextGust = prev.gustStrength + (gustTarget - prev.gustStrength) * (1 - Math.exp(-8 * dt));

  const ambientCloudDrift = breezeOn ? Math.sin(timeSec * 0.45) * 10 : 0;
  const cloudOffsetX = -nextX * 0.3 + ambientCloudDrift;
  const cloudOffsetY = -nextY * 0.16;

  const streamSpeed = Math.max(0.12, nextWind / 18);
  const streamOffset = (prev.streamOffset + streamSpeed * dt) % 1;

  return {
    x: nextX,
    y: nextY,
    vx: nextVx,
    vy: nextVy,
    tiltDeg: nextTilt,
    cloudOffsetX,
    cloudOffsetY,
    windSpeedKmh: nextWind,
    streamOffset,
    gustStrength: nextGust,
  };
}

export function buildKiteStringPath(
  kiteX: number,
  kiteY: number,
  tiltDeg: number,
  windSpeedKmh: number,
  dragging: boolean
): { pathD: string; bridleX: number; bridleY: number; anchorX: number; anchorY: number } {
  const rad = (tiltDeg * Math.PI) / 180;
  const kiteScale = 0.92;
  const dx = (BRIDLE_LOCAL_X - KITE_CENTER_X) * kiteScale;
  const dy = (BRIDLE_LOCAL_Y - KITE_CENTER_Y) * kiteScale;

  const rotX = dx * Math.cos(rad) - dy * Math.sin(rad);
  const rotY = dx * Math.sin(rad) + dy * Math.cos(rad);

  const bridleX = KITE_CENTER_X + kiteX + rotX;
  const bridleY = KITE_CENTER_Y + kiteY + rotY;

  const anchorX = clamp(STRING_BASE_X + kiteX * 0.18, 130, 230);
  const anchorY = STRING_BASE_Y;

  // Higher tension reduces sag so the line pulls straighter when dragged or in strong wind
  const tension = clamp((windSpeedKmh - 4) / 26 + (dragging ? 0.35 : 0), 0, 1);
  const sagX = (1 - tension) * 16 - kiteX * 0.14;
  const sagY = (1 - tension) * 18;

  const ctrlX = (bridleX + anchorX) * 0.5 - sagX;
  const ctrlY = (bridleY + anchorY) * 0.5 + sagY;

  return {
    pathD: `M ${bridleX.toFixed(1)} ${bridleY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${anchorX.toFixed(1)} ${anchorY.toFixed(1)}`,
    bridleX,
    bridleY,
    anchorX,
    anchorY,
  };
}

export function computeBusurTone(windSpeedKmh: number): {
  baseHz: number;
  harmonicHz: number;
  gain: number;
} {
  const ratio = clamp(windSpeedKmh / 32, 0, 1);
  const baseHz = Math.round(176 + ratio * 64);
  return {
    baseHz,
    harmonicHz: baseHz * 2,
    gain: Number((0.065 + ratio * 0.075).toFixed(3)),
  };
}
