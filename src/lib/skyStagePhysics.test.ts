import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKiteStringPath,
  computeBusurTone,
  computeTargetPose,
  createInitialSkyStageState,
  normalizeStagePointer,
  stepSkyStageState,
  type CursorTarget,
} from './skyStagePhysics';

test('normalizeStagePointer maps stage corners and clamps outside bounds', () => {
  const rect = { left: 100, top: 50, width: 200, height: 100 };

  assert.deepEqual(normalizeStagePointer(200, 100, rect), { nx: 0, ny: 0 });
  assert.deepEqual(normalizeStagePointer(100, 50, rect), { nx: -1, ny: -1 });
  assert.deepEqual(normalizeStagePointer(300, 150, rect), { nx: 1, ny: 1 });
  assert.deepEqual(normalizeStagePointer(500, -100, rect), { nx: 1, ny: -1 });
  assert.deepEqual(normalizeStagePointer(150, 75, { left: 0, top: 0, width: 0, height: 0 }), {
    nx: 0,
    ny: 0,
  });
});

test('computeTargetPose increases deflection and wind speed on cursor hover and drag', () => {
  const idle: CursorTarget = { active: false, dragging: false, nx: 0, ny: 0, vx: 0, vy: 0 };
  const hoverRight: CursorTarget = {
    active: true,
    dragging: false,
    nx: 0.8,
    ny: -0.5,
    vx: 0.15,
    vy: 0,
  };
  const dragRight: CursorTarget = {
    active: true,
    dragging: true,
    nx: 0.8,
    ny: -0.5,
    vx: 0.15,
    vy: 0,
  };

  const idlePose = computeTargetPose(idle, 0, true);
  const hoverPose = computeTargetPose(hoverRight, 0, true);
  const dragPose = computeTargetPose(dragRight, 0, true);

  assert.ok(hoverPose.targetX > idlePose.targetX);
  assert.ok(dragPose.targetX > hoverPose.targetX);
  assert.ok(dragPose.targetTilt > hoverPose.targetTilt);
  assert.ok(dragPose.targetWindKmh > idlePose.targetWindKmh);
});

test('stepSkyStageState moves kite toward cursor and clouds in inverse parallax', () => {
  let state = createInitialSkyStageState();
  const cursor: CursorTarget = {
    active: true,
    dragging: false,
    nx: 0.9,
    ny: -0.6,
    vx: 0.2,
    vy: -0.1,
  };

  for (let i = 0; i < 30; i++) {
    state = stepSkyStageState(state, cursor, i * 0.016, 0.016, false);
  }

  assert.ok(state.x > 10, `expected kite x > 10, got ${state.x}`);
  assert.ok(state.y < -4, `expected kite y < -4, got ${state.y}`);
  assert.ok(state.tiltDeg > 5, `expected positive right bank tilt, got ${state.tiltDeg}`);
  assert.ok(state.cloudOffsetX < 0, `expected inverse cloud parallax, got ${state.cloudOffsetX}`);
  assert.ok(state.streamOffset >= 0 && state.streamOffset < 1);
});

test('stepSkyStageState remains interactive with cursor even when breeze is off', () => {
  let state = createInitialSkyStageState();
  const cursor: CursorTarget = {
    active: true,
    dragging: true,
    nx: -0.75,
    ny: 0.4,
    vx: -0.25,
    vy: 0.1,
  };

  for (let i = 0; i < 20; i++) {
    state = stepSkyStageState(state, cursor, i * 0.016, 0.016, false);
  }

  assert.ok(state.x < -12);
  assert.ok(state.tiltDeg < -8);
  assert.ok(state.windSpeedKmh > 12);
});

test('buildKiteStringPath tracks translated and rotated bridle point', () => {
  const centered = buildKiteStringPath(0, 0, 0, 12, false);
  const shiftedRight = buildKiteStringPath(30, -10, 15, 24, true);

  assert.equal(centered.bridleX, 180);
  assert.equal(Number(centered.bridleY.toFixed(2)), 124.24);
  assert.ok(shiftedRight.bridleX > 205);
  assert.ok(shiftedRight.bridleY < 118);
  assert.match(shiftedRight.pathD, /^M [\d.-]+ [\d.-]+ Q [\d.-]+ [\d.-]+ [\d.-]+ [\d.-]+$/);
});

test('computeBusurTone scales frequency and gain smoothly with wind speed', () => {
  const calm = computeBusurTone(4);
  const brisk = computeBusurTone(26);

  assert.ok(brisk.baseHz > calm.baseHz);
  assert.equal(brisk.harmonicHz, brisk.baseHz * 2);
  assert.ok(brisk.gain > calm.gain);
});
