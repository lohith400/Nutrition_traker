import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AnimType, Exercise, PropType, SubMuscleId, ThemeMode } from '../types';

export type CameraPreset = 'front' | 'threeQuarter' | 'side' | 'back' | 'top';

interface Stage3DProps {
  exercise: Exercise;
  progress: number; // 0..1
  playing: boolean;
  speed: number;
  xray: boolean;
  theme: ThemeMode;
  cameraPreset: CameraPreset;
  cameraNonce: number;
  customAvatarUrl?: string;
  onProgressTick: (next: number) => void;
}

const PRESETS: Record<CameraPreset, { theta: number; phi: number; radius: number; targetY: number }> = {
  front: { theta: 0, phi: 1.42, radius: 3.35, targetY: 0.96 },
  threeQuarter: { theta: 0.72, phi: 1.32, radius: 3.45, targetY: 0.96 },
  side: { theta: 1.52, phi: 1.44, radius: 3.35, targetY: 0.96 },
  back: { theta: Math.PI, phi: 1.42, radius: 3.35, targetY: 0.96 },
  top: { theta: 0.25, phi: 0.42, radius: 3.8, targetY: 0.85 },
};

type MuscleZone = 'chest' | 'lats' | 'traps' | 'mid_back' | 'lower_back' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'quads' | 'hamstrings' | 'glutes' | 'calves';

function mapSubToZone(m: SubMuscleId): MuscleZone | null {
  if (m === 'upper_chest' || m === 'mid_lower_chest') return 'chest';
  if (m === 'lats') return 'lats';
  if (m === 'traps') return 'traps';
  if (m === 'mid_back') return 'mid_back';
  if (m === 'lower_back') return 'lower_back';
  if (m === 'front_delts' || m === 'side_delts' || m === 'rear_delts') return 'shoulders';
  if (m === 'biceps') return 'biceps';
  if (m === 'triceps') return 'triceps';
  if (m === 'forearms') return 'forearms';
  if (m === 'abs' || m === 'obliques') return 'abs';
  if (m === 'quads') return 'quads';
  if (m === 'hamstrings') return 'hamstrings';
  if (m === 'glutes') return 'glutes';
  if (m === 'calves') return 'calves';
  return null;
}

interface Rig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  zoneMats: Record<MuscleZone, THREE.MeshStandardMaterial>;
  shellMats: THREE.MeshStandardMaterial[];
}

function buildRig(): Rig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb6825c, roughness: 0.58, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.72, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.78, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.6, metalness: 0.15 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x2f313b, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.2 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.9 });
  const shellMats = [skinMat, shirtMat, pantsMat, shoeMat, soleMat, trimMat, hairMat];

  const zoneNames: MuscleZone[] = [
    'chest', 'lats', 'traps', 'mid_back', 'lower_back', 'shoulders',
    'biceps', 'triceps', 'forearms', 'abs', 'quads', 'hamstrings', 'glutes', 'calves',
  ];
  const zoneMats = {} as Record<MuscleZone, THREE.MeshStandardMaterial>;
  for (const z of zoneNames) {
    zoneMats[z] = new THREE.MeshStandardMaterial({
      color: 0x262833,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.45,
      metalness: 0.1,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
  }

  const addZone = (parent: THREE.Object3D, zone: MuscleZone, geo: THREE.BufferGeometry, pos: [number, number, number], rot?: [number, number, number]) => {
    const mesh = new THREE.Mesh(geo, zoneMats[zone]);
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(mesh);
  };

  // Hips / Pelvis
  const hips = new THREE.Group();
  hips.position.set(0, 0.96, 0);
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.19), pantsMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.032, 0.2), trimMat);
  belt.position.y = 0.072;
  hips.add(belt);

  addZone(hips, 'glutes', new THREE.SphereGeometry(0.095, 16, 12), [-0.08, -0.02, -0.08]);
  addZone(hips, 'glutes', new THREE.SphereGeometry(0.095, 16, 12), [0.08, -0.02, -0.08]);

  // Spine / Abdomen
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  hips.add(spine);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.22, 18), shirtMat);
  waist.scale.set(1.08, 1, 0.68);
  waist.position.y = 0.11;
  waist.castShadow = true;
  spine.add(waist);

  addZone(spine, 'abs', new THREE.BoxGeometry(0.16, 0.19, 0.045), [0, 0.11, 0.095]);
  addZone(spine, 'lower_back', new THREE.BoxGeometry(0.18, 0.15, 0.045), [0, 0.09, -0.095]);

  // Chest / Ribcage
  const chest = new THREE.Group();
  chest.position.set(0, 0.22, 0);
  spine.add(chest);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.158, 0.28, 20), shirtMat);
  torso.scale.set(1.16, 1, 0.66);
  torso.position.y = 0.14;
  torso.castShadow = true;
  chest.add(torso);

  // Subtle athletic chest emblem stripe
  const chestTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.24, 0.012), trimMat);
  chestTrimL.position.set(-0.14, 0.13, 0.105);
  chestTrimL.rotation.z = -0.14;
  chest.add(chestTrimL);
  const chestTrimR = chestTrimL.clone();
  chestTrimR.position.x = 0.14;
  chestTrimR.rotation.z = 0.14;
  chest.add(chestTrimR);

  addZone(chest, 'chest', new THREE.SphereGeometry(0.105, 16, 12), [-0.085, 0.16, 0.095]);
  addZone(chest, 'chest', new THREE.SphereGeometry(0.105, 16, 12), [0.085, 0.16, 0.095]);
  addZone(chest, 'traps', new THREE.CylinderGeometry(0.08, 0.16, 0.1, 14), [0, 0.27, -0.03]);
  addZone(chest, 'mid_back', new THREE.BoxGeometry(0.2, 0.18, 0.05), [0, 0.16, -0.115]);
  addZone(chest, 'lats', new THREE.SphereGeometry(0.085, 14, 10), [-0.155, 0.09, -0.075]);
  addZone(chest, 'lats', new THREE.SphereGeometry(0.085, 14, 10), [0.155, 0.09, -0.075]);

  // Neck & Head
  const head = new THREE.Group();
  head.position.set(0, 0.29, 0);
  chest.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.09, 14), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 18), skinMat);
  skull.scale.set(0.88, 1.06, 0.96);
  skull.position.y = 0.18;
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.114, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.scale.set(0.9, 1.04, 0.99);
  hair.position.set(0, 0.19, -0.008);
  head.add(hair);

  // Arms builder
  const makeArm = (sign: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sign * 0.245, 0.23, 0);
    chest.add(shoulder);

    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 14), shirtMat);
    delt.scale.set(1.0, 1.12, 0.95);
    delt.castShadow = true;
    shoulder.add(delt);
    addZone(shoulder, 'shoulders', new THREE.SphereGeometry(0.084, 14, 12), [sign * 0.01, 0.0, 0]);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.054, 0.14, 14), shirtMat);
    sleeve.position.y = -0.09;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.17, 14), skinMat);
    upperArm.position.y = -0.21;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    addZone(shoulder, 'biceps', new THREE.CapsuleGeometry(0.036, 0.1, 6, 10), [0, -0.19, 0.034]);
    addZone(shoulder, 'triceps', new THREE.CapsuleGeometry(0.036, 0.1, 6, 10), [0, -0.19, -0.034]);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.25, 14), skinMat);
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);
    addZone(elbow, 'forearms', new THREE.CapsuleGeometry(0.034, 0.12, 6, 10), [0, -0.1, 0.018]);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.085, 0.038), skinMat);
    hand.position.y = -0.28;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs builder
  const makeLeg = (sign: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(sign * 0.105, -0.05, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.072, 0.44, 16), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    // Subtle jogger side stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.4, 0.014), trimMat);
    stripe.position.set(sign * 0.084, -0.22, 0);
    hip.add(stripe);

    addZone(hip, 'quads', new THREE.CapsuleGeometry(0.062, 0.22, 6, 12), [0, -0.22, 0.055]);
    addZone(hip, 'hamstrings', new THREE.CapsuleGeometry(0.056, 0.22, 6, 12), [0, -0.22, -0.055]);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.044, 0.41, 16), pantsMat);
    shin.position.y = -0.205;
    shin.castShadow = true;
    knee.add(shin);
    addZone(knee, 'calves', new THREE.CapsuleGeometry(0.046, 0.18, 6, 10), [0, -0.16, -0.042]);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.065, 0.23), shoeMat);
    shoe.position.set(0, -0.425, 0.055);
    shoe.castShadow = true;
    knee.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.022, 0.24), soleMat);
    sole.position.set(0, -0.458, 0.055);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    hips,
    spine,
    chest,
    head,
    shoulderL: leftArm.shoulder,
    shoulderR: rightArm.shoulder,
    elbowL: leftArm.elbow,
    elbowR: rightArm.elbow,
    hipL: leftLeg.hip,
    hipR: rightLeg.hip,
    kneeL: leftLeg.knee,
    kneeR: rightLeg.knee,
    zoneMats,
    shellMats,
  };
}

interface PropsSet {
  group: THREE.Group;
  barbell: THREE.Group;
  benchBar: THREE.Group;
  plateLeft: THREE.Mesh;
  plateRight: THREE.Mesh;
  dbL: THREE.Group;
  dbR: THREE.Group;
  kb: THREE.Group;
  benchRack: THREE.Group;
  pullupBar: THREE.Group;
  dipBars: THREE.Group;
  mat: THREE.Mesh;
}

function buildBarbell(length = 1.95): { grp: THREE.Group; pL: THREE.Mesh; pR: THREE.Mesh } {
  const grp = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8bcc8, metalness: 0.85, roughness: 0.25 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x1c1d24, metalness: 0.35, roughness: 0.55 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.2, roughness: 0.4 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, length, 16), steel);
  shaft.rotation.z = Math.PI / 2;
  grp.add(shaft);

  const pGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.042, 28);
  pGeo.rotateZ(Math.PI / 2);
  const pL = new THREE.Mesh(pGeo, plateMat);
  pL.position.x = -0.68;
  grp.add(pL);
  const pR = new THREE.Mesh(pGeo, plateMat);
  pR.position.x = 0.68;
  grp.add(pR);

  const rGeo = new THREE.TorusGeometry(0.15, 0.008, 8, 28);
  rGeo.rotateY(Math.PI / 2);
  const rL = new THREE.Mesh(rGeo, ringMat);
  rL.position.x = -0.703;
  grp.add(rL);
  const rR = new THREE.Mesh(rGeo, ringMat);
  rR.position.x = 0.703;
  grp.add(rR);

  return { grp, pL, pR };
}

function buildDumbbell(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xb0b5c2, metalness: 0.8, roughness: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1a1b22, roughness: 0.65, metalness: 0.2 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 12), steel);
  bar.rotation.z = Math.PI / 2;
  g.add(bar);
  const endGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.055, 6);
  endGeo.rotateZ(Math.PI / 2);
  const e1 = new THREE.Mesh(endGeo, rubber);
  e1.position.x = -0.12;
  const e2 = new THREE.Mesh(endGeo, rubber);
  e2.position.x = 0.12;
  g.add(e1, e2);
  return g;
}

function buildProps(): PropsSet {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x262832, metalness: 0.6, roughness: 0.42 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x121218, roughness: 0.8 });

  // Bench + Rack
  const benchRack = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 1.28), padMat);
  pad.position.set(0, 0.46, 0.08);
  benchRack.add(pad);
  const legF = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.07), frameMat);
  legF.position.set(0, 0.22, 0.56);
  const legB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.07), frameMat);
  legB.position.set(0, 0.22, -0.36);
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 0.06), frameMat);
  postL.position.set(-0.56, 0.59, -0.34);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 0.06), frameMat);
  postR.position.set(0.56, 0.59, -0.34);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.05), frameMat);
  cross.position.set(0, 0.12, -0.34);
  benchRack.add(legF, legB, postL, postR, cross);
  group.add(benchRack);

  const benchBB = buildBarbell(1.95);
  benchBB.grp.position.set(0, 1.12, -0.34);
  benchRack.add(benchBB.grp);

  // Free barbell
  const freeBB = buildBarbell(1.9);
  group.add(freeBB.grp);

  // Dumbbells
  const dbL = buildDumbbell();
  const dbR = buildDumbbell();
  group.add(dbL, dbR);

  // Kettlebell
  const kb = new THREE.Group();
  const kbMat = new THREE.MeshStandardMaterial({ color: 0x1e2029, metalness: 0.4, roughness: 0.45 });
  const kbBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), kbMat);
  const kbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 10, 20, Math.PI), kbMat);
  kbHandle.position.y = 0.095;
  kb.add(kbBall, kbHandle);
  group.add(kb);

  // Pull-up bar
  const pullupBar = new THREE.Group();
  const pUpL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.38, 0.06), frameMat);
  pUpL.position.set(-0.68, 1.19, 0);
  const pUpR = pUpL.clone();
  pUpR.position.x = 0.68;
  const pUpTop = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.42, 16), frameMat);
  pUpTop.rotation.z = Math.PI / 2;
  pUpTop.position.set(0, 2.28, 0);
  pullupBar.add(pUpL, pUpR, pUpTop);
  group.add(pullupBar);

  // Dip bars
  const dipBars = new THREE.Group();
  const mkDip = (x: number) => {
    const u1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.18, 12), frameMat);
    u1.position.set(x, 0.59, -0.3);
    const u2 = u1.clone();
    u2.position.z = 0.3;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.66, 12), frameMat);
    top.rotation.x = Math.PI / 2;
    top.position.set(x, 1.18, 0);
    dipBars.add(u1, u2, top);
  };
  mkDip(-0.34);
  mkDip(0.34);
  group.add(dipBars);

  // Exercise Mat
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.018, 1.88),
    new THREE.MeshStandardMaterial({ color: 0x181922, roughness: 0.9 })
  );
  mat.position.set(0, 0.009, 0.05);
  group.add(mat);

  return {
    group,
    barbell: freeBB.grp,
    benchBar: benchBB.grp,
    plateLeft: benchBB.pL,
    plateRight: benchBB.pR,
    dbL,
    dbR,
    kb,
    benchRack,
    pullupBar,
    dipBars,
    mat,
  };
}

function resetRig(r: Rig) {
  r.root.position.set(0, 0, 0);
  r.root.rotation.set(0, 0, 0);
  r.hips.position.set(0, 0.96, 0);
  r.hips.rotation.set(0, 0, 0);
  r.spine.rotation.set(0, 0, 0);
  r.chest.rotation.set(0, 0, 0);
  r.head.rotation.set(0, 0, 0);
  r.shoulderL.rotation.set(0, 0, 0.08);
  r.shoulderR.rotation.set(0, 0, -0.08);
  r.elbowL.rotation.set(-0.08, 0, 0);
  r.elbowR.rotation.set(-0.08, 0, 0);
  r.hipL.rotation.set(0, 0, 0);
  r.hipR.rotation.set(0, 0, 0);
  r.kneeL.rotation.set(0, 0, 0);
  r.kneeR.rotation.set(0, 0, 0);
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
const wave = (t: number) => 0.5 - 0.5 * Math.cos(t * Math.PI * 2);

function applyPose(r: Rig, p: PropsSet, anim: AnimType, prop: PropType, t: number) {
  resetRig(r);

  p.benchRack.visible = prop === 'bench_barbell';
  p.barbell.visible = prop === 'barbell';
  p.dbL.visible = prop === 'dumbbells';
  p.dbR.visible = prop === 'dumbbells';
  p.kb.visible = prop === 'kettlebell';
  p.pullupBar.visible = prop === 'pullup_bar';
  p.dipBars.visible = prop === 'dip_bars';
  p.mat.visible = prop === 'mat';

  const w = wave(t);
  const s = Math.sin(t * Math.PI * 2);

  if (anim === 'bench_press') {
    // 5-step sequence: 0-0.18 Approach, 0.18-0.38 Setup, 0.38-0.58 Lie & Grip, 0.58-0.74 Unrack, 0.74-1.0 Press
    p.plateLeft.position.x = -0.68;
    p.plateRight.position.x = 0.68;
    p.benchBar.position.set(0, 1.12, -0.34);

    if (t < 0.18) {
      const k = t / 0.18;
      r.root.position.set(lerp(-1.25, -0.95, k), 0, lerp(0.35, -0.08, k));
      r.root.rotation.y = Math.PI * 0.42;
      r.hipL.rotation.x = Math.sin(k * Math.PI * 3) * 0.25;
      r.hipR.rotation.x = -Math.sin(k * Math.PI * 3) * 0.25;
      r.shoulderL.rotation.x = -r.hipL.rotation.x * 0.6;
      r.shoulderR.rotation.x = -r.hipR.rotation.x * 0.6;
    } else if (t < 0.38) {
      const k = (t - 0.18) / 0.2;
      r.root.position.set(-0.92, 0, -0.32);
      r.root.rotation.y = Math.PI * 0.5;
      r.spine.rotation.x = 0.42;
      r.shoulderL.rotation.x = -0.75;
      r.shoulderR.rotation.x = -0.75;
      r.elbowL.rotation.x = -0.5;
      r.elbowR.rotation.x = -0.5;
      p.plateLeft.position.x = lerp(-0.92, -0.68, Math.sin(k * Math.PI * 0.5));
    } else if (t < 0.58) {
      const k = (t - 0.38) / 0.2;
      r.hips.position.set(0, lerp(0.75, 0.59, k), lerp(0.45, 0.26, k));
      r.hips.rotation.x = lerp(-0.35, -Math.PI / 2, k);
      r.hipL.rotation.x = lerp(0.4, Math.PI / 2, k);
      r.hipR.rotation.x = lerp(0.4, Math.PI / 2, k);
      r.kneeL.rotation.x = lerp(0.5, 1.48, k);
      r.kneeR.rotation.x = lerp(0.5, 1.48, k);
      r.shoulderL.rotation.set(lerp(-0.4, -1.7, k), 0, 0.26);
      r.shoulderR.rotation.set(lerp(-0.4, -1.7, k), 0, -0.26);
      r.elbowL.rotation.x = lerp(-0.8, -0.25, k);
      r.elbowR.rotation.x = lerp(-0.8, -0.25, k);
    } else if (t < 0.74) {
      const k = (t - 0.58) / 0.16;
      r.hips.position.set(0, 0.59, 0.26);
      r.hips.rotation.x = -Math.PI / 2;
      r.hipL.rotation.x = Math.PI / 2;
      r.hipR.rotation.x = Math.PI / 2;
      r.kneeL.rotation.x = 1.48;
      r.kneeR.rotation.x = 1.48;
      r.shoulderL.rotation.set(lerp(-1.7, -1.52, k), 0, 0.34);
      r.shoulderR.rotation.set(lerp(-1.7, -1.52, k), 0, -0.34);
      r.elbowL.rotation.x = -0.06;
      r.elbowR.rotation.x = -0.06;
      p.benchBar.position.set(0, lerp(1.12, 1.24, k), lerp(-0.34, -0.14, k));
    } else {
      const k = (t - 0.74) / 0.26;
      const down = Math.sin(k * Math.PI * 2) * 0.5 + 0.5;
      r.hips.position.set(0, 0.59, 0.26);
      r.hips.rotation.x = -Math.PI / 2;
      r.hipL.rotation.x = Math.PI / 2;
      r.hipR.rotation.x = Math.PI / 2;
      r.kneeL.rotation.x = 1.48;
      r.kneeR.rotation.x = 1.48;
      r.shoulderL.rotation.set(-1.52, 0, lerp(0.34, 1.1, down));
      r.shoulderR.rotation.set(-1.52, 0, lerp(-0.34, -1.1, down));
      r.elbowL.rotation.set(lerp(-0.08, -1.35, down), 0, 0);
      r.elbowR.rotation.set(lerp(-0.08, -1.35, down), 0, 0);
      p.benchBar.position.set(0, lerp(1.24, 0.84, down), lerp(-0.14, -0.04, down));
    }
    return;
  }

  if (anim === 'squat') {
    r.hips.position.y = lerp(0.96, 0.56, w);
    r.hips.position.z = lerp(0, -0.16, w);
    r.spine.rotation.x = lerp(0.06, 0.42, w);
    r.hipL.rotation.x = lerp(-0.04, -1.48, w);
    r.hipR.rotation.x = lerp(-0.04, -1.48, w);
    r.kneeL.rotation.x = lerp(0.08, 1.72, w);
    r.kneeR.rotation.x = lerp(0.08, 1.72, w);
    r.shoulderL.rotation.set(-0.2, 0, 1.05);
    r.shoulderR.rotation.set(-0.2, 0, -1.05);
    r.elbowL.rotation.x = -1.75;
    r.elbowR.rotation.x = -1.75;
    p.barbell.position.set(0, r.hips.position.y + 0.55 - w * 0.04, r.hips.position.z - 0.1 + w * 0.14);
  } else if (anim === 'hinge') {
    r.hips.position.y = lerp(0.95, 0.86, w);
    r.hips.position.z = lerp(0, -0.22, w);
    r.spine.rotation.x = lerp(0.05, 1.25, w);
    r.hipL.rotation.x = lerp(-0.08, -0.35, w);
    r.hipR.rotation.x = lerp(-0.08, -0.35, w);
    r.kneeL.rotation.x = lerp(0.18, 0.36, w);
    r.kneeR.rotation.x = lerp(0.18, 0.36, w);
    r.shoulderL.rotation.x = -r.spine.rotation.x * 0.96;
    r.shoulderR.rotation.x = -r.spine.rotation.x * 0.96;
    p.barbell.position.set(0, lerp(0.84, 0.34, w), 0.17);
  } else if (anim === 'row') {
    r.hips.position.set(0, 0.88, -0.14);
    r.spine.rotation.x = 0.88;
    r.hipL.rotation.x = -0.3;
    r.hipR.rotation.x = -0.3;
    r.kneeL.rotation.x = 0.45;
    r.kneeR.rotation.x = 0.45;
    r.shoulderL.rotation.set(lerp(-0.85, 0.25, w), 0, 0.16);
    r.shoulderR.rotation.set(lerp(-0.85, 0.25, w), 0, -0.16);
    r.elbowL.rotation.x = lerp(-0.1, -1.65, w);
    r.elbowR.rotation.x = lerp(-0.1, -1.65, w);
    p.barbell.position.set(0, lerp(0.62, 0.94, w), lerp(0.32, 0.14, w));
  } else if (anim === 'pullup') {
    const y = lerp(1.16, 1.62, w);
    r.hips.position.set(0, y, 0);
    r.shoulderL.rotation.set(-2.95 + w * 1.15, 0, 0.32 + w * 0.55);
    r.shoulderR.rotation.set(-2.95 + w * 1.15, 0, -0.32 - w * 0.55);
    r.elbowL.rotation.x = lerp(-0.08, -1.95, w);
    r.elbowR.rotation.x = lerp(-0.08, -1.95, w);
    r.kneeL.rotation.x = 0.22;
    r.kneeR.rotation.x = 0.22;
  } else if (anim === 'pushup') {
    r.hips.position.set(0, lerp(0.46, 0.22, w), -0.1);
    r.hips.rotation.x = 1.38 + w * 0.12;
    r.shoulderL.rotation.set(lerp(-1.4, -0.8, w), 0, lerp(0.18, 0.78, w));
    r.shoulderR.rotation.set(lerp(-1.4, -0.8, w), 0, lerp(-0.18, -0.78, w));
    r.elbowL.rotation.x = lerp(-0.08, -1.45, w);
    r.elbowR.rotation.x = lerp(-0.08, -1.45, w);
  } else if (anim === 'dip') {
    r.hips.position.set(0, lerp(1.12, 0.84, w), 0);
    r.spine.rotation.x = 0.24;
    r.shoulderL.rotation.set(lerp(0.1, 0.95, w), 0, 0.22);
    r.shoulderR.rotation.set(lerp(0.1, 0.95, w), 0, -0.22);
    r.elbowL.rotation.x = lerp(-0.08, -1.55, w);
    r.elbowR.rotation.x = lerp(-0.08, -1.55, w);
    r.kneeL.rotation.x = 1.15;
    r.kneeR.rotation.x = 1.15;
  } else if (anim === 'press_overhead') {
    r.shoulderL.rotation.set(lerp(-0.9, -2.95, w), 0, lerp(0.65, 0.14, w));
    r.shoulderR.rotation.set(lerp(-0.9, -2.95, w), 0, lerp(-0.65, -0.14, w));
    r.elbowL.rotation.x = lerp(-1.55, -0.05, w);
    r.elbowR.rotation.x = lerp(-1.55, -0.05, w);
    p.barbell.position.set(0, lerp(1.52, 2.08, w), 0.1);
    p.dbL.position.set(-0.34 + w * 0.08, lerp(1.52, 2.08, w), 0.08);
    p.dbR.position.set(0.34 - w * 0.08, lerp(1.52, 2.08, w), 0.08);
  } else if (anim === 'curl') {
    r.shoulderL.rotation.x = -0.1;
    r.shoulderR.rotation.x = -0.1;
    r.elbowL.rotation.x = lerp(-0.15, -2.15, w);
    r.elbowR.rotation.x = lerp(-0.15, -2.15, w);
    p.barbell.position.set(0, lerp(0.92, 1.38, w), lerp(0.18, 0.22, w));
  } else if (anim === 'tricep_ext') {
    r.shoulderL.rotation.set(-2.95, 0, 0.15);
    r.shoulderR.rotation.set(-2.95, 0, -0.15);
    r.elbowL.rotation.x = lerp(-0.08, -2.05, w);
    r.elbowR.rotation.x = lerp(-0.08, -2.05, w);
    p.dbL.position.set(-0.18, lerp(2.06, 1.62, w), lerp(0.02, -0.16, w));
    p.dbR.position.set(0.18, lerp(2.06, 1.62, w), lerp(0.02, -0.16, w));
  } else if (anim === 'lateral_raise') {
    r.shoulderL.rotation.set(-0.22 * w, 0, lerp(0.1, 1.48, w));
    r.shoulderR.rotation.set(-0.22 * w, 0, lerp(-0.1, -1.48, w));
    r.elbowL.rotation.x = -0.22;
    r.elbowR.rotation.x = -0.22;
    const x = lerp(0.32, 0.82, w);
    const y = lerp(0.92, 1.48, w);
    p.dbL.position.set(-x, y, 0.08 * w);
    p.dbR.position.set(x, y, 0.08 * w);
  } else if (anim === 'shrug') {
    r.chest.position.y = 0.22 + w * 0.055;
    p.dbL.position.set(-0.32, 0.92 + w * 0.055, 0);
    p.dbR.position.set(0.32, 0.92 + w * 0.055, 0);
  } else if (anim === 'plank') {
    r.hips.position.set(0, 0.34 + s * 0.012, -0.12);
    r.hips.rotation.x = 1.48;
    r.shoulderL.rotation.set(-1.35, 0, 0.08);
    r.shoulderR.rotation.set(-1.35, 0, -0.08);
    r.elbowL.rotation.x = -1.35;
    r.elbowR.rotation.x = -1.35;
  } else if (anim === 'side_plank') {
    r.hips.position.set(0, 0.42 + s * 0.015, 0);
    r.hips.rotation.z = 1.32;
    r.shoulderL.rotation.set(0, 0, -1.3);
    r.elbowL.rotation.z = -0.4;
    r.shoulderR.rotation.set(0, 0, -1.6);
  } else if (anim === 'bird_dog') {
    r.hips.position.set(0, 0.5, -0.05);
    r.hips.rotation.x = 1.5;
    r.kneeL.rotation.x = 1.5;
    r.kneeR.rotation.x = lerp(1.5, 0.05, w);
    r.hipR.rotation.x = lerp(0, 0.05, w);
    r.shoulderL.rotation.x = lerp(-1.5, -3.0, w);
    r.shoulderR.rotation.x = -1.5;
  } else if (anim === 'dead_bug') {
    r.hips.position.set(0, 0.14, 0.05);
    r.hips.rotation.x = -Math.PI / 2;
    r.hipL.rotation.x = lerp(Math.PI / 2, 0.18, w);
    r.kneeL.rotation.x = lerp(Math.PI / 2, 0.15, w);
    r.hipR.rotation.x = Math.PI / 2;
    r.kneeR.rotation.x = Math.PI / 2;
    r.shoulderL.rotation.x = -Math.PI / 2;
    r.shoulderR.rotation.x = lerp(-Math.PI / 2, -2.95, w);
  } else if (anim === 'lunge') {
    r.hips.position.y = lerp(0.92, 0.62, w);
    r.hipL.rotation.x = lerp(-0.55, -1.35, w);
    r.kneeL.rotation.x = lerp(0.55, 1.45, w);
    r.hipR.rotation.x = lerp(0.45, 0.72, w);
    r.kneeR.rotation.x = lerp(0.35, 1.35, w);
    p.dbL.position.set(-0.32, r.hips.position.y - 0.05, 0);
    p.dbR.position.set(0.32, r.hips.position.y - 0.05, 0);
  } else if (anim === 'hip_thrust') {
    r.hips.position.set(0, lerp(0.18, 0.56, w), 0.05);
    r.hips.rotation.x = lerp(-1.45, -1.58, w);
    r.spine.rotation.x = lerp(0.45, 0.0, w);
    r.hipL.rotation.x = lerp(1.15, 0.05, w);
    r.hipR.rotation.x = lerp(1.15, 0.05, w);
    r.kneeL.rotation.x = lerp(1.85, 1.45, w);
    r.kneeR.rotation.x = lerp(1.85, 1.45, w);
  } else if (anim === 'leg_curl') {
    r.hips.position.set(0, 0.14, 0.05);
    r.hips.rotation.x = Math.PI / 2;
    r.kneeL.rotation.x = lerp(0.12, 2.05, w);
    r.kneeR.rotation.x = lerp(0.12, 2.05, w);
    r.shoulderL.rotation.x = -1.4;
    r.shoulderR.rotation.x = -1.4;
  } else if (anim === 'calf_raise') {
    r.hips.position.y = 0.96 + w * 0.085;
  } else if (anim === 'kb_swing') {
    r.hips.position.y = lerp(0.86, 0.96, w);
    r.hips.position.z = lerp(-0.18, 0.04, w);
    r.spine.rotation.x = lerp(1.05, 0.02, w);
    r.kneeL.rotation.x = lerp(0.38, 0.05, w);
    r.kneeR.rotation.x = lerp(0.38, 0.05, w);
    r.shoulderL.rotation.x = lerp(-0.55, -1.55, w);
    r.shoulderR.rotation.x = lerp(-0.55, -1.55, w);
    p.kb.position.set(0, lerp(0.62, 1.38, w), lerp(-0.06, 0.62, w));
  } else if (anim === 'run') {
    const a = t * Math.PI * 2;
    r.hips.position.y = 0.95 + Math.abs(Math.sin(a)) * 0.07;
    r.spine.rotation.x = 0.14;
    r.hipL.rotation.x = Math.sin(a) * 0.72;
    r.hipR.rotation.x = -Math.sin(a) * 0.72;
    r.kneeL.rotation.x = Math.max(0.08, -Math.cos(a) * 0.95 + 0.35);
    r.kneeR.rotation.x = Math.max(0.08, Math.cos(a) * 0.95 + 0.35);
    r.shoulderL.rotation.x = -Math.sin(a) * 0.68;
    r.shoulderR.rotation.x = Math.sin(a) * 0.68;
    r.elbowL.rotation.x = -1.25;
    r.elbowR.rotation.x = -1.25;
    p.dbL.position.set(-0.32, 0.94, Math.sin(a) * 0.08);
    p.dbR.position.set(0.32, 0.94, -Math.sin(a) * 0.08);
  } else if (anim === 'jump') {
    const a = t * Math.PI * 2;
    const hop = Math.max(0, Math.sin(a));
    r.hips.position.y = 0.92 + hop * 0.24 - (1 - hop) * 0.12;
    r.hipL.rotation.z = hop * 0.28;
    r.hipR.rotation.z = -hop * 0.28;
    r.shoulderL.rotation.z = 0.25 + hop * 2.1;
    r.shoulderR.rotation.z = -0.25 - hop * 2.1;
    r.kneeL.rotation.x = (1 - hop) * 0.45;
    r.kneeR.rotation.x = (1 - hop) * 0.45;
  } else if (anim === 'yoga_flow') {
    if (t < 0.3) {
      const k = t / 0.3;
      r.shoulderL.rotation.x = lerp(0, -2.95, k);
      r.shoulderR.rotation.x = lerp(0, -2.95, k);
      r.spine.rotation.x = lerp(0, -0.18, k);
    } else if (t < 0.6) {
      const k = (t - 0.3) / 0.3;
      r.spine.rotation.x = lerp(-0.18, 1.85, k);
      r.shoulderL.rotation.x = lerp(-2.95, -1.65, k);
      r.shoulderR.rotation.x = lerp(-2.95, -1.65, k);
    } else {
      const k = (t - 0.6) / 0.4;
      r.hips.position.y = lerp(0.94, 0.88, k);
      r.spine.rotation.x = lerp(1.85, 2.15, k);
      r.hipL.rotation.x = lerp(0, -0.5, k);
      r.hipR.rotation.x = lerp(0, -0.5, k);
      r.shoulderL.rotation.x = -2.85;
      r.shoulderR.rotation.x = -2.85;
    }
  } else if (anim === 'mobility_cars') {
    const a = t * Math.PI * 2;
    r.shoulderR.rotation.x = -Math.PI + Math.cos(a) * Math.PI;
    r.shoulderR.rotation.z = -0.35 - Math.abs(Math.sin(a)) * 0.45;
    r.shoulderL.rotation.set(-0.2, 0, 0.45);
  } else {
    // subtle breathing idle
    r.chest.position.y = 0.22 + s * 0.01;
  }
}

export function Stage3D({
  exercise,
  progress,
  playing,
  speed,
  xray,
  theme,
  cameraPreset,
  cameraNonce,
  customAvatarUrl,
  onProgressTick,
}: Stage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    exercise,
    progress,
    playing,
    speed,
    xray,
    theme,
    onProgressTick,
  });
  stateRef.current = { exercise, progress, playing, speed, xray, theme, onProgressTick };

  const targetCamRef = useRef({ ...PRESETS[cameraPreset] });
  useEffect(() => {
    targetCamRef.current = { ...PRESETS[cameraPreset] };
  }, [cameraPreset, cameraNonce]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    const themeOf = () => el.closest('[data-lw-theme]')?.getAttribute('data-lw-theme') || 'fresh';
    const studioColor = () => (themeOf() === 'fresh' ? 0xe8eee6 : 0x050507);
    scene.background = new THREE.Color(studioColor());
    scene.fog = new THREE.FogExp2(studioColor(), themeOf() === 'fresh' ? 0.06 : 0.14);
    const themeObserver = new MutationObserver(() => {
      scene.background = new THREE.Color(studioColor());
      scene.fog = new THREE.FogExp2(studioColor(), themeOf() === 'fresh' ? 0.06 : 0.14);
    });
    const themeHost = el.closest('[data-lw-theme]');
    if (themeHost) themeObserver.observe(themeHost, { attributes: true, attributeFilter: ['data-lw-theme'] });

    const width = el.clientWidth || 640;
    const height = el.clientHeight || 420;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    el.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    // Studio Lighting (Obsidian & Crimson concept aesthetic)
    const hemi = new THREE.HemisphereLight(0xdce2f0, themeOf() === 'fresh' ? 0xb9c4b8 : 0x16161d, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.85);
    key.position.set(2.4, 4.2, 3.0);
    scene.add(key);

    const rim = new THREE.SpotLight(0xdc2626, 5.5, 14, Math.PI * 0.42, 0.65, 1.2);
    rim.position.set(-2.2, 2.9, -2.6);
    rim.target.position.set(0, 1.0, 0);
    scene.add(rim, rim.target);

    const backFill = new THREE.PointLight(0xef4444, 2.2, 8);
    backFill.position.set(1.6, 1.4, -2.2);
    scene.add(backFill);

    // Floor & subtle radial grid
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7, 48),
      new THREE.MeshStandardMaterial({ color: 0x09090d, roughness: 0.78, metalness: 0.18 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(6.5, 22, 0x3a1418, 0x191922);
    grid.position.y = 0.002;
    scene.add(grid);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.645, 48),
      new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    scene.add(ring);

    const rig = buildRig();
    const props = buildProps();
    scene.add(rig.root);
    scene.add(props.group);

    // Optional custom GLB avatar hook
    let customModel: THREE.Object3D | null = null;
    if (customAvatarUrl && customAvatarUrl.trim().length > 0) {
      import('three/examples/jsm/loaders/GLTFLoader.js')
        .then(async ({ GLTFLoader }) => {
          const loader = new GLTFLoader();
          try {
            // @ts-ignore — optional meshopt decoder module may lack .d.ts in some @types/three versions
            const mod = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
            if (mod?.MeshoptDecoder) {
              loader.setMeshoptDecoder(mod.MeshoptDecoder);
            }
          } catch {
            // Optional meshopt decoder unavailable
          }
          loader.load(
            customAvatarUrl.trim(),
            (gltf) => {
              customModel = gltf.scene;
              customModel.position.set(0, 0, 0);
              scene.add(customModel);
              rig.root.visible = false;
            },
            undefined,
            () => {
              // Keep procedural trainer silently if custom GLB not yet placed
            }
          );
        })
        .catch(() => {
          // ignore
        });
    }

    // Smooth spherical orbit controls via pointer events
    const curCam = { ...targetCamRef.current };
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetCamRef.current.theta -= dx * 0.008;
      targetCamRef.current.phi = Math.max(0.28, Math.min(Math.PI * 0.49, targetCamRef.current.phi - dy * 0.006));
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetCamRef.current.radius = Math.max(2.0, Math.min(5.6, targetCamRef.current.radius + e.deltaY * 0.002));
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointercancel', onUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(el);

    let isVisible = true;
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(el);

    let rafId = 0;
    let lastTime = performance.now();
    let localProgress = stateRef.current.progress;
    let lastReport = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isVisible || document.visibilityState === 'hidden') return;

      const st = stateRef.current;
      // Sync external scrub jumps
      if (!st.playing) {
        localProgress = st.progress;
      } else {
        const cycleSec = st.exercise.animType === 'bench_press' ? 8.5 : 3.2;
        localProgress = (localProgress + (dt * st.speed) / cycleSec) % 1;
        if (now - lastReport > 75) {
          lastReport = now;
          st.onProgressTick(localProgress);
        }
      }

      // Theme lighting accents
      const isNoir = st.theme === 'noir';
      rim.color.setHex(isNoir ? 0xffffff : 0xdc2626);
      rim.intensity = isNoir ? 4.2 : 6.0;
      backFill.color.setHex(isNoir ? 0xd4d4d8 : 0xef4444);
      (ring.material as THREE.MeshBasicMaterial).color.setHex(isNoir ? 0xffffff : 0xdc2626);
      const isFresh = themeOf() === 'fresh';
      (floor.material as THREE.MeshStandardMaterial).color.setHex(isFresh ? 0xe4dfd2 : 0x09090d);
      grid.visible = !isFresh;
      if (isFresh) {
        rim.color.setHex(0xd48c28);
        rim.intensity = 3.2;
        backFill.color.setHex(0xc85a32);
        backFill.intensity = 1.2;
        (ring.material as THREE.MeshBasicMaterial).color.setHex(0x1f6b45);
      } else {
        backFill.intensity = 2.2;
      }

      // Update muscle highlight glow + X-ray shell opacity
      for (const m of rig.shellMats) {
        m.transparent = st.xray;
        m.opacity = st.xray ? 0.24 : 1.0;
        m.wireframe = false;
      }

      const primeZones = new Set(st.exercise.muscles.prime.map(mapSubToZone).filter(Boolean));
      const synZones = new Set(st.exercise.muscles.synergist.map(mapSubToZone).filter(Boolean));
      const stabZones = new Set(st.exercise.muscles.stabilizer.map(mapSubToZone).filter(Boolean));
      const pulse = 0.78 + 0.22 * Math.sin(now * 0.005);

      (Object.keys(rig.zoneMats) as MuscleZone[]).forEach((z) => {
        const mat = rig.zoneMats[z];
        if (primeZones.has(z)) {
          mat.color.setHex(0xef4444);
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = (st.xray ? 1.8 : 1.15) * pulse;
          mat.opacity = st.xray ? 0.92 : 0.62;
        } else if (synZones.has(z)) {
          mat.color.setHex(0xf59e0b);
          mat.emissive.setHex(0xf59e0b);
          mat.emissiveIntensity = st.xray ? 1.3 : 0.78;
          mat.opacity = st.xray ? 0.78 : 0.42;
        } else if (stabZones.has(z)) {
          mat.color.setHex(0x22d3ee);
          mat.emissive.setHex(0x22d3ee);
          mat.emissiveIntensity = st.xray ? 1.0 : 0.55;
          mat.opacity = st.xray ? 0.65 : 0.28;
        } else {
          mat.opacity = 0;
          mat.emissiveIntensity = 0;
        }
      });

      if (!customModel) {
        applyPose(rig, props, st.exercise.animType, st.exercise.propType, localProgress);
      }

      // Smooth damped camera
      curCam.theta = lerp(curCam.theta, targetCamRef.current.theta, 0.12);
      curCam.phi = lerp(curCam.phi, targetCamRef.current.phi, 0.12);
      curCam.radius = lerp(curCam.radius, targetCamRef.current.radius, 0.12);
      curCam.targetY = lerp(curCam.targetY, targetCamRef.current.targetY, 0.12);

      camera.position.set(
        curCam.radius * Math.sin(curCam.phi) * Math.sin(curCam.theta),
        curCam.targetY + curCam.radius * Math.cos(curCam.phi),
        curCam.radius * Math.sin(curCam.phi) * Math.cos(curCam.theta)
      );
      camera.lookAt(0, curCam.targetY, 0);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material?.dispose();
        }
      });
      themeObserver.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [customAvatarUrl]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      {contextLost && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            background: 'var(--lw-surface-2, #e8eee6)',
            color: 'var(--lw-text, #17251d)',
            fontSize: 13,
          }}
        >
          WebGL context lost — waiting to restore...
        </div>
      )}
    </div>
  );
}
