import * as THREE from 'three';
import { WEAPON_SKINS } from '../game/skins';
import type { Team, WeaponId } from '../game/types';
import {
  getKevlarBumpTexture,
  getTacticalUniformTexture,
  getWatchDialTexture,
  getWeaponSkinTexture,
} from './textures';

export interface OperatorRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headMesh: THREE.Mesh;
  torsoMesh: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponPivot: THREE.Group;
  weaponMeshGroup: THREE.Group;
  muzzleFlash: THREE.Mesh;
  hitboxes: THREE.Object3D[];
  currentWeaponKey?: string;
}

function makeSkinOrBaseMaterial(
  baseMat: THREE.Material,
  skinId?: string | null
): THREE.Material {
  if (!skinId) return baseMat;
  const spec = WEAPON_SKINS[skinId];
  const tex = getWeaponSkinTexture(skinId);
  if (!spec || !tex) return baseMat;
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: tex,
    metalness: spec.metalness,
    roughness: spec.roughness,
    clearcoat: spec.clearcoat,
    clearcoatRoughness: 0.16,
  });
}

function makeRoundedBoxExtrude(
  w: number,
  h: number,
  d: number,
  bevel = 0.004
): THREE.ExtrudeGeometry {
  const hw = w * 0.5 - bevel;
  const hh = h * 0.5 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    steps: 1,
  });
  geo.center();
  return geo;
}

function createKarambitBladeGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.014, 0.07, 0.002, 0.145);
  shape.quadraticCurveTo(-0.025, 0.105, -0.022, 0.015);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0015,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Builds detailed world-scale weapon mesh (held by third-person operators & bots).
 */
export function buildWorldWeaponMesh(
  weaponId: WeaponId,
  skinId?: string | null
): { group: THREE.Group; muzzleZ: number } {
  const group = new THREE.Group();
  const baseMetal = new THREE.MeshStandardMaterial({
    color: 0x222730,
    roughness: 0.28,
    metalness: 0.88,
  });
  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.72,
    metalness: 0.14,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7e4821,
    roughness: 0.55,
    metalness: 0.05,
  });
  const finishMat = makeSkinOrBaseMaterial(
    weaponId === 'awp'
      ? new THREE.MeshStandardMaterial({ color: 0x41563c, roughness: 0.58, metalness: 0.18 })
      : weaponId === 'deagle'
      ? new THREE.MeshStandardMaterial({ color: 0xc2cad2, roughness: 0.18, metalness: 0.94 })
      : baseMetal,
    skinId
  );

  let muzzleZ = 0.62;
  if (weaponId === 'usp' || weaponId === 'glock' || weaponId === 'deagle') {
    const slide = new THREE.Mesh(makeRoundedBoxExtrude(0.05, 0.055, 0.24, 0.005), finishMat);
    slide.position.set(0, 0.02, 0.12);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.055), polymerMat);
    grip.position.set(0, -0.045, 0.04);
    grip.rotation.x = -0.2;
    group.add(slide, grip);
    if (weaponId === 'usp') {
      const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10), polymerMat);
      supp.rotation.x = Math.PI * 0.5;
      supp.position.set(0, 0.02, 0.31);
      group.add(supp);
      muzzleZ = 0.4;
    } else {
      muzzleZ = 0.25;
    }
  } else if (weaponId === 'knife') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 8), polymerMat);
    handle.rotation.x = Math.PI * 0.35;
    handle.position.set(0, 0, 0.06);
    const blade = new THREE.Mesh(createKarambitBladeGeo(), finishMat);
    blade.rotation.y = Math.PI * 0.5;
    blade.rotation.x = Math.PI * 0.35;
    blade.position.set(0, 0.04, 0.16);
    group.add(handle, blade);
    muzzleZ = 0.24;
  } else {
    const body = new THREE.Mesh(
      makeRoundedBoxExtrude(0.068, 0.095, weaponId === 'awp' ? 0.56 : 0.44, 0.006),
      finishMat
    );
    body.position.set(0, 0, 0.18);
    const stock = new THREE.Mesh(
      makeRoundedBoxExtrude(0.052, 0.085, 0.22, 0.005),
      weaponId === 'ak47' && !skinId ? woodMat : polymerMat
    );
    stock.position.set(0, -0.015, -0.1);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.15, 0.07), polymerMat);
    mag.position.set(0, -0.095, 0.22);
    mag.rotation.x = weaponId === 'ak47' ? 0.28 : 0.1;
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.019, weaponId === 'awp' ? 0.46 : 0.34, 10),
      weaponId === 'm4a1' ? polymerMat : baseMetal
    );
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.02, weaponId === 'awp' ? 0.62 : 0.52);
    group.add(body, stock, mag, barrel);

    if (weaponId === 'awp') {
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 10), baseMetal);
      scope.rotation.x = Math.PI * 0.5;
      scope.position.set(0, 0.075, 0.18);
      group.add(scope);
      muzzleZ = 0.86;
    } else {
      muzzleZ = 0.72;
    }
  }

  return { group, muzzleZ };
}

/**
 * Updates an operator's third-person held weapon & skin mesh on change.
 */
export function setOperatorWeapon(
  rig: OperatorRig,
  weaponId: WeaponId,
  skinId?: string | null
): void {
  const key = `${weaponId}:${skinId || ''}`;
  if (rig.currentWeaponKey === key) return;
  rig.currentWeaponKey = key;

  while (rig.weaponMeshGroup.children.length > 0) {
    rig.weaponMeshGroup.remove(rig.weaponMeshGroup.children[0]);
  }
  const { group, muzzleZ } = buildWorldWeaponMesh(weaponId, skinId);
  rig.weaponMeshGroup.add(group);
  rig.muzzleFlash.position.set(0, 0.02, muzzleZ + 0.04);
}

/**
 * Builds an articulated multi-part tactical operator (grounded at y=0)
 * using beveled armor plates, Lathe helmet/gear, contoured limbs, ripstop fabric & Kevlar textures.
 */
export function buildOperatorModel(
  team: Team,
  combatantId: string,
  shadowMat: THREE.Material
): OperatorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const uniformTex = getTacticalUniformTexture(team);
  const kevlarBump = getKevlarBumpTexture();

  const vestColor = team === 'CT' ? 0x182330 : 0x332c22;
  const accentColor = team === 'CT' ? 0x3c72ad : 0xa35a33;

  const uniformMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: uniformTex,
    roughness: 0.82,
    metalness: 0.05,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: vestColor,
    bumpMap: kevlarBump,
    bumpScale: 0.015,
    roughness: 0.56,
    metalness: 0.22,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x22272f,
    roughness: 0.26,
    metalness: 0.86,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd0a282,
    roughness: 0.7,
    metalness: 0.02,
  });
  const pouchMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.68,
    metalness: 0.1,
  });

  // Articulated legs + knee armor + combat boots (pivoted cleanly around hip y=0.72)
  const buildLeg = (sideX: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sideX, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 4, 10), uniformMat);
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = true;

    const kneePad = new THREE.Mesh(makeRoundedBoxExtrude(0.15, 0.13, 0.06, 0.012), vestMat);
    kneePad.position.set(0, -0.34, 0.085);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.24, 4, 10), uniformMat);
    shin.position.set(0, -0.49, 0);
    shin.castShadow = true;

    const boot = new THREE.Mesh(makeRoundedBoxExtrude(0.18, 0.13, 0.27, 0.015), metalMat);
    boot.position.set(0, -0.655, 0.035);

    const holster = sideX > 0 ? new THREE.Mesh(makeRoundedBoxExtrude(0.055, 0.14, 0.11, 0.008), vestMat) : null;
    if (holster) holster.position.set(0.095, -0.16, 0);

    legPivot.add(thigh, kneePad, shin, boot);
    if (holster) legPivot.add(holster);
    return legPivot;
  };

  const leftLeg = buildLeg(-0.135);
  const rightLeg = buildLeg(0.135);
  bodyGroup.add(leftLeg, rightLeg);

  // Pelvis belt + tactical pouches + canister
  const pelvis = new THREE.Mesh(makeRoundedBoxExtrude(0.42, 0.16, 0.26, 0.02), vestMat);
  pelvis.position.set(0, 0.74, 0);
  bodyGroup.add(pelvis);

  // Torso + Beveled Plate Carrier + Chest MOLLE pouches + Radio pack with whip antenna
  const torsoMesh = new THREE.Mesh(makeRoundedBoxExtrude(0.45, 0.56, 0.27, 0.03), uniformMat);
  torsoMesh.position.set(0, 1.07, 0);
  torsoMesh.castShadow = true;
  torsoMesh.userData = { combatantId, hitPart: 'torso' };
  bodyGroup.add(torsoMesh);

  const plateCarrier = new THREE.Mesh(makeRoundedBoxExtrude(0.47, 0.42, 0.32, 0.024), vestMat);
  plateCarrier.position.set(0, 1.1, 0);
  plateCarrier.userData = { combatantId, hitPart: 'torso' };
  bodyGroup.add(plateCarrier);

  for (let i = -1; i <= 1; i++) {
    const pouch = new THREE.Mesh(makeRoundedBoxExtrude(0.11, 0.15, 0.07, 0.01), pouchMat);
    pouch.position.set(i * 0.13, 1.0, 0.175);
    bodyGroup.add(pouch);
  }

  const grenadeCan = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.12, 10), metalMat);
  grenadeCan.position.set(-0.2, 0.84, 0.11);
  bodyGroup.add(grenadeCan);

  const backpack = new THREE.Mesh(makeRoundedBoxExtrude(0.35, 0.39, 0.14, 0.02), vestMat);
  backpack.position.set(0, 1.11, -0.2);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.34, 6), metalMat);
  antenna.position.set(-0.12, 1.4, -0.22);
  antenna.rotation.x = -0.14;
  bodyGroup.add(backpack, antenna);

  const shoulderPadL = new THREE.Mesh(makeRoundedBoxExtrude(0.15, 0.18, 0.2, 0.022), pouchMat);
  shoulderPadL.position.set(-0.285, 1.24, 0);
  const shoulderPadR = shoulderPadL.clone();
  shoulderPadR.position.set(0.285, 1.24, 0);
  bodyGroup.add(shoulderPadL, shoulderPadR);

  // Neck + Sculpted Head + Helmet / Balaclava
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.1, 10), team === 'T' ? vestMat : skinMat);
  neck.position.set(0, 1.38, 0);
  bodyGroup.add(neck);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.158, 18, 14), team === 'T' ? vestMat : skinMat);
  headMesh.position.set(0, 1.53, 0);
  headMesh.scale.set(0.94, 1.06, 0.98);
  headMesh.castShadow = true;
  headMesh.userData = { combatantId, hitPart: 'head' };
  bodyGroup.add(headMesh);

  if (team === 'CT') {
    const helmetPts = [
      new THREE.Vector2(0.0, 0.135),
      new THREE.Vector2(0.11, 0.125),
      new THREE.Vector2(0.175, 0.065),
      new THREE.Vector2(0.192, -0.025),
      new THREE.Vector2(0.184, -0.075),
    ];
    const helmet = new THREE.Mesh(new THREE.LatheGeometry(helmetPts, 18), vestMat);
    helmet.position.set(0, 1.56, -0.008);
    helmet.userData = { combatantId, hitPart: 'head' };
    bodyGroup.add(helmet);

    const nvgShroud = new THREE.Mesh(makeRoundedBoxExtrude(0.075, 0.065, 0.04, 0.006), metalMat);
    nvgShroud.position.set(0, 1.61, 0.178);
    const nvgArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.06), metalMat);
    nvgArm.position.set(0, 1.63, 0.21);
    const nvgTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.07, 10), metalMat);
    nvgTubeL.rotation.x = Math.PI * 0.5;
    nvgTubeL.position.set(-0.036, 1.62, 0.24);
    const nvgTubeR = nvgTubeL.clone();
    nvgTubeR.position.set(0.036, 1.62, 0.24);
    bodyGroup.add(nvgShroud, nvgArm, nvgTubeL, nvgTubeR);

    const visor = new THREE.Mesh(
      makeRoundedBoxExtrude(0.24, 0.082, 0.12, 0.015),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.1,
        metalness: 0.88,
        clearcoat: 1,
      })
    );
    visor.position.set(0, 1.535, 0.115);
    const commsMic = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.11, 6), metalMat);
    commsMic.rotation.z = 1.1;
    commsMic.rotation.y = 0.5;
    commsMic.position.set(-0.13, 1.47, 0.1);
    bodyGroup.add(visor, commsMic);
  } else {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.055, 8, 16),
      pouchMat
    );
    scarf.rotation.x = Math.PI * 0.5;
    scarf.position.set(0, 1.41, 0.015);
    const headband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.158, 0.158, 0.068, 16),
      new THREE.MeshStandardMaterial({ color: 0xc2412d, roughness: 0.72, metalness: 0.05 })
    );
    headband.position.set(0, 1.59, 0);
    const shades = new THREE.Mesh(
      makeRoundedBoxExtrude(0.22, 0.058, 0.09, 0.01),
      new THREE.MeshPhysicalMaterial({ color: 0x111827, roughness: 0.12, metalness: 0.75, clearcoat: 0.9 })
    );
    shades.position.set(0, 1.545, 0.125);
    bodyGroup.add(scarf, headband, shades);
  }

  // Articulated Arms + Gloves holding weapon
  const armLUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 4, 8), uniformMat);
  armLUpper.position.set(-0.26, 1.14, 0.08);
  armLUpper.rotation.set(-0.7, 0, -0.25);
  const armLFore = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.2, 4, 8), uniformMat);
  armLFore.position.set(-0.11, 1.07, 0.26);
  armLFore.rotation.set(-1.35, -0.45, 0);
  const gloveL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), vestMat);
  gloveL.position.set(0.04, 1.08, 0.4);

  const armRUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 4, 8), uniformMat);
  armRUpper.position.set(0.26, 1.14, 0.08);
  armRUpper.rotation.set(-0.65, 0, 0.2);
  const armRFore = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.2, 4, 8), uniformMat);
  armRFore.position.set(0.18, 1.06, 0.22);
  armRFore.rotation.set(-1.4, 0.22, 0);
  const gloveR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), vestMat);
  gloveR.position.set(0.14, 1.06, 0.34);

  bodyGroup.add(armLUpper, armLFore, gloveL, armRUpper, armRFore, gloveR);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.14, 1.09, 0.32);
  const weaponMeshGroup = new THREE.Group();
  weaponPivot.add(weaponMeshGroup);

  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  muzzleFlash.visible = false;
  weaponPivot.add(muzzleFlash);
  bodyGroup.add(weaponPivot);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.52, 16), shadowMat);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.015;
  root.add(shadow);

  const rig: OperatorRig = {
    root,
    bodyGroup,
    headMesh,
    torsoMesh,
    leftLeg,
    rightLeg,
    weaponPivot,
    weaponMeshGroup,
    muzzleFlash,
    hitboxes: [headMesh, torsoMesh],
  };

  setOperatorWeapon(rig, team === 'CT' ? 'usp' : 'glock');
  return rig;
}

/**
 * Builds high-detail multi-part first-person weapon & optional articulated gloved arms.
 * Supports procedural skin textures & clearcoat PBR finishes, and can omit arms for 3D Armory inspection.
 */
export function buildViewmodelWeapon(
  weaponId: WeaponId | 'c4',
  skinId?: string | null,
  options?: { includeArms?: boolean; team?: Team }
): {
  group: THREE.Group;
  muzzleTip: THREE.Object3D;
  flashMesh: THREE.Mesh;
} {
  const includeArms = options?.includeArms !== false;
  const team = options?.team ?? 'CT';
  const group = new THREE.Group();

  const gunMetal = new THREE.MeshStandardMaterial({
    color: 0x252a33,
    roughness: 0.25,
    metalness: 0.88,
  });
  const anodizedGray = new THREE.MeshStandardMaterial({
    color: 0x3b434f,
    roughness: 0.32,
    metalness: 0.82,
  });
  const darkPolymer = new THREE.MeshStandardMaterial({
    color: 0x161a21,
    roughness: 0.72,
    metalness: 0.14,
  });
  const woodStock = new THREE.MeshStandardMaterial({
    color: 0x874e24,
    roughness: 0.5,
    metalness: 0.06,
  });
  const oliveChassis = new THREE.MeshStandardMaterial({
    color: 0x41583c,
    roughness: 0.58,
    metalness: 0.18,
  });
  const chromeSteel = new THREE.MeshStandardMaterial({
    color: 0xc8d0d8,
    roughness: 0.15,
    metalness: 0.95,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getTacticalUniformTexture(team),
    roughness: 0.84,
    metalness: 0.04,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x1c2026,
    bumpMap: getKevlarBumpTexture(),
    bumpScale: 0.008,
    roughness: 0.75,
    metalness: 0.1,
  });
  const knuckleMat = new THREE.MeshStandardMaterial({
    color: 0x363d47,
    roughness: 0.42,
    metalness: 0.38,
  });
  const tritiumMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  const redDotMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    roughness: 0.06,
    metalness: 0.85,
    clearcoat: 1,
    transparent: true,
    opacity: 0.68,
  });

  if (includeArms) {
    // Articulated right tactical forearm + padded knuckle glove + wrapped fingers
    const rightForearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.042, 0.24, 6, 10),
      sleeveMat
    );
    rightForearm.position.set(0.055, -0.095, 0.14);
    rightForearm.rotation.set(Math.PI * 0.5 + 0.22, -0.22, 0);

    const rightCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.041, 0.045, 0.032, 10),
      darkPolymer
    );
    rightCuff.position.set(0.015, -0.064, 0.045);
    rightCuff.rotation.x = Math.PI * 0.5 + 0.22;

    const rightPalm = new THREE.Mesh(
      makeRoundedBoxExtrude(0.066, 0.064, 0.115, 0.012),
      gloveMat
    );
    rightPalm.position.set(0.006, -0.052, -0.018);

    const rightKnuckle = new THREE.Mesh(
      makeRoundedBoxExtrude(0.068, 0.022, 0.052, 0.006),
      knuckleMat
    );
    rightKnuckle.position.set(0.006, -0.018, -0.028);

    const rightThumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.013, 0.042, 4, 8),
      gloveMat
    );
    rightThumb.position.set(-0.024, -0.015, -0.038);
    rightThumb.rotation.set(0.95, 0.2, 0.4);

    group.add(rightForearm, rightCuff, rightPalm, rightKnuckle, rightThumb);

    const isTwoHanded =
      weaponId === 'ak47' ||
      weaponId === 'm4a1' ||
      weaponId === 'awp' ||
      weaponId === 'mp9' ||
      weaponId === 'p90';

    if (isTwoHanded) {
      const leftForearm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.04, 0.28, 6, 10),
        sleeveMat
      );
      leftForearm.position.set(-0.14, -0.105, -0.12);
      leftForearm.rotation.set(Math.PI * 0.5 + 0.24, 0.58, 0);

      // Tactical digital wristwatch on left wrist
      const watchBezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12),
        gunMetal
      );
      watchBezel.position.set(-0.088, -0.062, -0.225);
      watchBezel.rotation.set(0.24, 0.56, 0.2);

      const watchDial = new THREE.Mesh(
        new THREE.CircleGeometry(0.017, 12),
        new THREE.MeshBasicMaterial({ map: getWatchDialTexture() })
      );
      watchDial.position.set(-0.088, -0.055, -0.225);
      watchDial.rotation.x = -Math.PI * 0.5 + 0.24;

      const leftGlove = new THREE.Mesh(
        makeRoundedBoxExtrude(0.07, 0.06, 0.1, 0.012),
        gloveMat
      );
      leftGlove.position.set(-0.014, -0.042, -0.31);
      leftGlove.rotation.y = 0.22;

      const leftKnuckle = new THREE.Mesh(
        makeRoundedBoxExtrude(0.066, 0.02, 0.045, 0.005),
        knuckleMat
      );
      leftKnuckle.position.set(-0.014, -0.014, -0.315);

      group.add(leftForearm, watchBezel, watchDial, leftGlove, leftKnuckle);
    }
  }

  let muzzleZ = -0.58;
  let muzzleY = 0.03;

  if (weaponId === 'ak47') {
    const akFinish = makeSkinOrBaseMaterial(gunMetal, skinId);
    const akFurniture = skinId ? akFinish : woodStock;

    const receiver = new THREE.Mesh(makeRoundedBoxExtrude(0.054, 0.078, 0.34, 0.006), akFinish);
    receiver.position.set(0, 0, -0.08);
    const dustCover = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.29, 12, 1, false, -Math.PI * 0.5, Math.PI),
      skinId ? akFinish : anodizedGray
    );
    dustCover.rotation.x = Math.PI * 0.5;
    dustCover.position.set(0, 0.038, -0.07);
    const boltCarrier = new THREE.Mesh(makeRoundedBoxExtrude(0.015, 0.02, 0.09, 0.003), chromeSteel);
    boltCarrier.position.set(0.031, 0.018, -0.09);
    const handguard = new THREE.Mesh(makeRoundedBoxExtrude(0.052, 0.062, 0.22, 0.008), akFurniture);
    handguard.position.set(0, -0.002, -0.34);
    const upperGuard = new THREE.Mesh(makeRoundedBoxExtrude(0.042, 0.028, 0.18, 0.006), akFurniture);
    upperGuard.position.set(0, 0.035, -0.34);
    const stock = new THREE.Mesh(makeRoundedBoxExtrude(0.045, 0.08, 0.23, 0.008), akFurniture);
    stock.position.set(0, -0.022, 0.18);
    stock.rotation.x = 0.08;
    const pistolGrip = new THREE.Mesh(makeRoundedBoxExtrude(0.036, 0.095, 0.05, 0.006), darkPolymer);
    pistolGrip.position.set(0, -0.065, 0.02);
    pistolGrip.rotation.x = 0.32;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.34, 12), gunMetal);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.018, -0.53);
    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.055, 12), anodizedGray);
    muzzleBrake.rotation.x = Math.PI * 0.5;
    muzzleBrake.position.set(0, 0.018, -0.695);
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 10), gunMetal);
    gasTube.rotation.x = Math.PI * 0.5;
    gasTube.position.set(0, 0.046, -0.34);

    // 3-segment curved banana magazine
    const mag1 = new THREE.Mesh(makeRoundedBoxExtrude(0.034, 0.085, 0.064, 0.004), darkPolymer);
    mag1.position.set(0, -0.072, -0.155);
    mag1.rotation.x = 0.15;
    const mag2 = new THREE.Mesh(makeRoundedBoxExtrude(0.033, 0.085, 0.062, 0.004), darkPolymer);
    mag2.position.set(0, -0.145, -0.185);
    mag2.rotation.x = 0.36;
    const mag3 = new THREE.Mesh(makeRoundedBoxExtrude(0.032, 0.07, 0.06, 0.004), darkPolymer);
    mag3.position.set(0, -0.205, -0.222);
    mag3.rotation.x = 0.58;

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.016), gunMetal);
    frontSight.position.set(0, 0.044, -0.64);
    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.02), gunMetal);
    rearSight.position.set(0, 0.054, -0.2);

    group.add(
      receiver,
      dustCover,
      boltCarrier,
      handguard,
      upperGuard,
      stock,
      pistolGrip,
      barrel,
      muzzleBrake,
      gasTube,
      mag1,
      mag2,
      mag3,
      frontSight,
      rearSight
    );
    muzzleZ = -0.72;
    muzzleY = 0.018;
  } else if (weaponId === 'm4a1') {
    const m4Finish = makeSkinOrBaseMaterial(anodizedGray, skinId);
    const receiver = new THREE.Mesh(makeRoundedBoxExtrude(0.052, 0.078, 0.32, 0.006), m4Finish);
    receiver.position.set(0, 0, -0.08);
    const rail = new THREE.Mesh(makeRoundedBoxExtrude(0.05, 0.062, 0.24, 0.005), skinId ? m4Finish : darkPolymer);
    rail.position.set(0, 0.008, -0.34);

    // Picatinny rail notches along top
    for (let i = 0; i < 8; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.014), gunMetal);
      tooth.position.set(0, 0.043, -0.24 - i * 0.026);
      group.add(tooth);
    }

    const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.092, 12), darkPolymer);
    foregrip.position.set(0, -0.055, -0.33);
    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 16), darkPolymer);
    suppressor.rotation.x = Math.PI * 0.5;
    suppressor.position.set(0, 0.016, -0.57);
    const suppRing = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.026, 16), anodizedGray);
    suppRing.rotation.x = Math.PI * 0.5;
    suppRing.position.set(0, 0.016, -0.46);

    const opticBody = new THREE.Mesh(makeRoundedBoxExtrude(0.038, 0.036, 0.11, 0.004), gunMetal);
    opticBody.position.set(0, 0.062, -0.08);
    const opticLens = new THREE.Mesh(new THREE.CircleGeometry(0.014, 14), glassMat);
    opticLens.position.set(0, 0.062, -0.024);
    const opticDot = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 6), redDotMat);
    opticDot.position.set(0, 0.062, -0.08);

    const mag = new THREE.Mesh(makeRoundedBoxExtrude(0.034, 0.15, 0.058, 0.004), darkPolymer);
    mag.position.set(0, -0.095, -0.15);
    mag.rotation.x = 0.12;
    const stock = new THREE.Mesh(makeRoundedBoxExtrude(0.044, 0.075, 0.2, 0.006), darkPolymer);
    stock.position.set(0, -0.01, 0.16);

    group.add(receiver, rail, foregrip, suppressor, suppRing, opticBody, opticLens, opticDot, mag, stock);
    muzzleZ = -0.7;
    muzzleY = 0.016;
  } else if (weaponId === 'awp') {
    const awpFinish = makeSkinOrBaseMaterial(oliveChassis, skinId);
    const chassis = new THREE.Mesh(makeRoundedBoxExtrude(0.056, 0.08, 0.48, 0.008), awpFinish);
    chassis.position.set(0, -0.006, -0.14);
    const stock = new THREE.Mesh(makeRoundedBoxExtrude(0.048, 0.085, 0.22, 0.008), awpFinish);
    stock.position.set(0, -0.012, 0.18);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, 0.5, 14), gunMetal);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.022, -0.56);
    const muzzleBrake = new THREE.Mesh(makeRoundedBoxExtrude(0.036, 0.028, 0.06, 0.004), anodizedGray);
    muzzleBrake.position.set(0, 0.022, -0.82);

    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.28, 14), gunMetal);
    scopeTube.rotation.x = Math.PI * 0.5;
    scopeTube.position.set(0, 0.072, -0.12);
    const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.022, 0.09, 14), gunMetal);
    scopeBell.rotation.x = Math.PI * 0.5;
    scopeBell.position.set(0, 0.072, -0.28);
    const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 14), glassMat);
    scopeLens.position.set(0, 0.072, 0.022);
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.024, 10), anodizedGray);
    turret.position.set(0, 0.096, -0.12);
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), chromeSteel);
    bolt.position.set(0.042, 0.02, -0.02);

    group.add(chassis, stock, barrel, muzzleBrake, scopeTube, scopeBell, scopeLens, turret, bolt);
    muzzleZ = -0.85;
    muzzleY = 0.022;
  } else if (weaponId === 'mp9' || weaponId === 'p90') {
    const smgFinish = makeSkinOrBaseMaterial(weaponId === 'p90' ? darkPolymer : oliveChassis, skinId);
    const body = new THREE.Mesh(
      makeRoundedBoxExtrude(0.056, 0.088, weaponId === 'p90' ? 0.42 : 0.3, 0.007),
      smgFinish
    );
    body.position.set(0, 0, -0.14);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 12), gunMetal);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.015, -0.36);
    const mag = new THREE.Mesh(
      makeRoundedBoxExtrude(weaponId === 'p90' ? 0.045 : 0.032, weaponId === 'p90' ? 0.028 : 0.16, weaponId === 'p90' ? 0.24 : 0.048, 0.004),
      weaponId === 'p90' ? anodizedGray : darkPolymer
    );
    mag.position.set(0, weaponId === 'p90' ? 0.058 : -0.1, -0.14);
    const reflex = new THREE.Mesh(makeRoundedBoxExtrude(0.028, 0.026, 0.055, 0.003), gunMetal);
    reflex.position.set(0, weaponId === 'p90' ? 0.088 : 0.058, -0.12);
    const reflexDot = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 6), redDotMat);
    reflexDot.position.set(0, weaponId === 'p90' ? 0.09 : 0.06, -0.12);
    group.add(body, barrel, mag, reflex, reflexDot);
    muzzleZ = -0.45;
    muzzleY = 0.015;
  } else if (weaponId === 'usp' || weaponId === 'glock' || weaponId === 'deagle') {
    const isDeagle = weaponId === 'deagle';
    const isUsp = weaponId === 'usp';
    const slideMat = makeSkinOrBaseMaterial(isDeagle ? chromeSteel : anodizedGray, skinId);

    const frame = new THREE.Mesh(makeRoundedBoxExtrude(0.037, 0.038, 0.2, 0.005), darkPolymer);
    frame.position.set(0, -0.012, -0.1);
    const triggerGuard = new THREE.Mesh(makeRoundedBoxExtrude(0.018, 0.024, 0.055, 0.003), darkPolymer);
    triggerGuard.position.set(0, -0.038, -0.08);
    const slide = new THREE.Mesh(
      makeRoundedBoxExtrude(0.041, 0.041, isDeagle ? 0.26 : 0.21, 0.005),
      slideMat
    );
    slide.position.set(0, 0.022, -0.11);
    const barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 10), gunMetal);
    barrelTip.rotation.x = Math.PI * 0.5;
    barrelTip.position.set(0, 0.022, isDeagle ? -0.24 : -0.21);
    const grip = new THREE.Mesh(makeRoundedBoxExtrude(0.036, 0.11, 0.052, 0.006), darkPolymer);
    grip.position.set(0, -0.065, -0.02);
    grip.rotation.x = 0.22;

    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.012), gunMetal);
    frontPost.position.set(0, 0.047, isDeagle ? -0.22 : -0.19);
    const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), tritiumMat);
    frontDot.position.set(0, 0.049, isDeagle ? -0.213 : -0.183);
    const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.01), gunMetal);
    rearL.position.set(-0.011, 0.046, -0.02);
    const rearR = rearL.clone();
    rearR.position.set(0.011, 0.046, -0.02);
    const rearDotL = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0035, 0.003), tritiumMat);
    rearDotL.position.set(-0.011, 0.047, -0.014);
    const rearDotR = rearDotL.clone();
    rearDotR.position.set(0.011, 0.047, -0.014);
    group.add(frame, triggerGuard, slide, barrelTip, grip, frontPost, frontDot, rearL, rearR, rearDotL, rearDotR);

    if (isUsp) {
      const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 14), skinId ? slideMat : darkPolymer);
      supp.rotation.x = Math.PI * 0.5;
      supp.position.set(0, 0.022, -0.29);
      const suppBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.025, 14), anodizedGray);
      suppBand.rotation.x = Math.PI * 0.5;
      suppBand.position.set(0, 0.022, -0.23);
      group.add(supp, suppBand);
      muzzleZ = -0.37;
    } else {
      muzzleZ = isDeagle ? -0.27 : -0.24;
    }
    muzzleY = 0.022;
  } else if (weaponId === 'knife') {
    const bladeMat = makeSkinOrBaseMaterial(chromeSteel, skinId);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.095, 4, 10), darkPolymer);
    handle.rotation.x = Math.PI * 0.35;
    handle.position.set(0, -0.02, -0.08);
    const blade = new THREE.Mesh(createKarambitBladeGeo(), bladeMat);
    blade.rotation.y = Math.PI * 0.5;
    blade.rotation.x = -Math.PI * 0.32;
    blade.position.set(0, 0.045, -0.18);
    const guard = new THREE.Mesh(makeRoundedBoxExtrude(0.038, 0.015, 0.026, 0.003), gunMetal);
    guard.position.set(0, 0.01, -0.12);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 16), anodizedGray);
    ring.position.set(0, -0.052, -0.032);
    group.add(handle, blade, guard, ring);
    muzzleZ = -0.25;
  } else {
    const pack = new THREE.Mesh(makeRoundedBoxExtrude(0.16, 0.08, 0.22, 0.01), oliveChassis);
    pack.position.set(0, -0.02, -0.14);
    const keypad = new THREE.Mesh(makeRoundedBoxExtrude(0.08, 0.02, 0.09, 0.003), darkPolymer);
    keypad.position.set(-0.02, 0.026, -0.13);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.045), redDotMat);
    screen.position.set(0.035, 0.027, -0.19);
    const wire = new THREE.Mesh(
      new THREE.TorusGeometry(0.035, 0.006, 6, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 })
    );
    wire.position.set(0, 0.028, -0.08);
    group.add(pack, keypad, screen, wire);
  }

  const muzzleTip = new THREE.Object3D();
  muzzleTip.position.set(0, muzzleY, muzzleZ);
  group.add(muzzleTip);

  const flashMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  flashMesh.position.set(0, muzzleY, muzzleZ - 0.02);
  flashMesh.visible = false;
  group.add(flashMesh);

  return { group, muzzleTip, flashMesh };
}

/**
 * Builds composite planted C4 prop with blinking LED dome.
 */
export function buildPlantedC4Prop(): { group: THREE.Group; ledMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x3b4938, roughness: 0.65, metalness: 0.15 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.5, metalness: 0.4 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const base = new THREE.Mesh(makeRoundedBoxExtrude(0.32, 0.11, 0.24, 0.012), blockMat);
  base.position.y = 0.055;
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.04, 0.06), padMat);
  strap.position.y = 0.06;
  const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.12), padMat);
  keypad.position.set(-0.04, 0.12, 0);
  const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), ledMat);
  ledMesh.position.set(0.09, 0.125, -0.04);

  group.add(base, strap, keypad, ledMesh);
  return { group, ledMesh };
}
