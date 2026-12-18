import * as THREE from 'three';
import type { CandidateItemId } from '../shared/protocol.ts';
import type { MansionMaterials } from './textures.ts';
import {
  DOOR_HEIGHT,
  DOOR_SPECS,
  FLOOR_1_Y,
  FLOOR_2_Y,
  ROOM_ZONES,
  WALL_HEIGHT,
  WALL_THICK,
} from './mansionLayout.ts';
import type { AABB, DoorSpec } from './mansionLayout.ts';
import {
  CANDIDATE_ITEMS,
  CLUE_DEFINITIONS,
  KEY_DEFINITIONS,
  SECRET_PHONE_NOTE,
  UV_MARK_DEFINITIONS,
} from './storyData.ts';

export interface InteractableTarget {
  id: string;
  kind:
    | 'door'
    | 'light_switch'
    | 'clue'
    | 'key'
    | 'chest'
    | 'pickup_item'
    | 'lounge_table'
    | 'phone_secret'
    | 'telephone'
    | 'extract_van';
  label: string;
  mesh: THREE.Object3D;
  worldPos: THREE.Vector3;
  refId: string;
}

export interface DoorRuntime {
  spec: DoorSpec;
  pivot: THREE.Group;
  closedBox: AABB;
  currentAngle: number;
  targetAngle: number;
  isOpen: boolean;
  isLocked: boolean;
}

export interface RoomLightRuntime {
  roomId: string;
  pointLight: THREE.PointLight;
  bulbMesh: THREE.Mesh;
  isOn: boolean;
  flickering: boolean;
  baseIntensity: number;
}

export interface OwnerReunionRig {
  root: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
}

export interface MusicBoxAnimationParts {
  lidPivot: THREE.Group;
  ballerina: THREE.Group;
  cylinder: THREE.Mesh;
  crankPivot: THREE.Group;
}

export interface BuiltMansion {
  root: THREE.Group;
  colliders: AABB[];
  doors: Map<string, DoorRuntime>;
  roomLights: Map<string, RoomLightRuntime>;
  interactables: InteractableTarget[];
  clueMeshes: Map<string, THREE.Object3D>;
  keyMeshes: Map<string, THREE.Object3D>;
  uvMeshes: Map<string, { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }>;
  movableProps: Map<string, THREE.Object3D>;
  chestLidPivot: THREE.Group;
  itemMeshes: Map<CandidateItemId, THREE.Group>;
  itemInteractables: Map<CandidateItemId, InteractableTarget>;
  musicBoxParts: MusicBoxAnimationParts;
  phoneSecretMesh: THREE.Group;
  ownerRig: OwnerReunionRig;
  tvScreenMat: THREE.MeshStandardMaterial;
  dustParticles: THREE.Points;
  chandelierGroup: THREE.Group;
}

interface WallOpening {
  center: number;
  width: number;
  bottom: number;
  top: number;
  isWindow?: boolean;
}

function loadCustomTexture(
  loader: THREE.TextureLoader,
  path: string,
  maxAniso: number
): THREE.Texture {
  const tex = loader.load(path);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createCandidateItemVisual(
  id: CandidateItemId,
  mats: MansionMaterials,
  loader?: THREE.TextureLoader,
  maxAniso = 4
): { group: THREE.Group; musicBoxParts?: MusicBoxAnimationParts } {
  const g = new THREE.Group();
  const goldMat = mats.tarnishedBrass;
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.7 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.5 });

  if (id === 'music_box') {
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x5c1122, roughness: 0.92 });
    const brassShiny = new THREE.MeshStandardMaterial({
      color: 0xd9a441,
      roughness: 0.28,
      metalness: 0.85,
    });

    // Lower walnut body & brass base rim
    const baseRim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.25), goldMat);
    baseRim.position.y = 0.012;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.14, 0.22), mats.darkWood);
    body.position.y = 0.095;
    const velvetBed = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.02, 0.18), velvetMat);
    velvetBed.position.y = 0.165;

    // Front Poké Ball emblem
    const emblemRing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 14), goldMat);
    emblemRing.rotation.x = Math.PI / 2;
    emblemRing.position.set(0, 0.095, 0.112);
    const emblemTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.016, 14, 1, false, 0, Math.PI),
      redMat
    );
    emblemTop.rotation.z = Math.PI / 2;
    emblemTop.rotation.x = Math.PI / 2;
    emblemTop.position.set(0, 0.095, 0.114);
    const emblemCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.018, 10), whiteMat);
    emblemCenter.rotation.x = Math.PI / 2;
    emblemCenter.position.set(0, 0.095, 0.115);

    // Musical brass drum cylinder inside
    const cylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.17, 12),
      brassShiny
    );
    cylinder.rotation.z = Math.PI / 2;
    cylinder.position.set(0, 0.185, 0.035);

    // Rotating golden ballerina
    const ballerina = new THREE.Group();
    ballerina.position.set(0, 0.175, -0.02);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.012, 10), brassShiny);
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.045, 10), brassShiny);
    skirt.position.y = 0.045;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.045, 8), brassShiny);
    torso.position.y = 0.072;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), brassShiny);
    head.position.y = 0.105;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.042, 0.008), brassShiny);
    armL.position.set(-0.018, 0.105, 0);
    armL.rotation.z = 0.45;
    const armR = armL.clone();
    armR.position.x = 0.018;
    armR.rotation.z = -0.45;
    ballerina.add(pedestal, skirt, torso, head, armL, armR);

    // Side winding crank
    const crankPivot = new THREE.Group();
    crankPivot.position.set(0.15, 0.095, 0);
    const crankStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8), brassShiny);
    crankStem.rotation.z = Math.PI / 2;
    crankStem.position.x = 0.02;
    const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.045, 0.01), brassShiny);
    crankArm.position.set(0.042, 0.018, 0);
    const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.032, 8), mats.darkWood);
    crankKnob.rotation.z = Math.PI / 2;
    crankKnob.position.set(0.056, 0.036, 0);
    crankPivot.add(crankStem, crankArm, crankKnob);

    // Hinged lid with velvet inner face
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.165, -0.11);
    const lidOuter = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.042, 0.225), mats.darkWood);
    lidOuter.position.set(0, 0.021, 0.11);
    const lidVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.01, 0.18), velvetMat);
    lidVelvet.position.set(0, 0.002, 0.11);
    lidPivot.add(lidOuter, lidVelvet);
    lidPivot.rotation.x = -0.48; // Slightly ajar so detail reads clearly

    g.add(
      baseRim,
      body,
      velvetBed,
      emblemRing,
      emblemTop,
      emblemCenter,
      cylinder,
      ballerina,
      crankPivot,
      lidPivot
    );
    return { group: g, musicBoxParts: { lidPivot, ballerina, cylinder, crankPivot } };
  }

  if (id === 'pokeball') {
    const upper = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      redMat
    );
    upper.position.y = 0.11;
    const lower = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      whiteMat
    );
    lower.position.y = 0.11;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.022, 16), darkMat);
    band.position.y = 0.11;
    const btnRing = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), darkMat);
    btnRing.rotation.x = Math.PI / 2;
    btnRing.position.set(0, 0.11, 0.105);
    const btnCore = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 12), whiteMat);
    btnCore.rotation.x = Math.PI / 2;
    btnCore.position.set(0, 0.11, 0.11);
    g.add(upper, lower, band, btnRing, btnCore);
    return { group: g };
  }

  if (id === 'pikachu_plush') {
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.88 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.8 });
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), yellowMat);
    torso.scale.set(1, 1.15, 0.9);
    torso.position.y = 0.12;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), yellowMat);
    head.position.y = 0.27;
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.13, 8), yellowMat);
      ear.position.set(sx * 0.065, 0.39, 0);
      ear.rotation.z = -sx * 0.38;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 8), darkMat);
      tip.position.set(sx * 0.088, 0.435, 0);
      tip.rotation.z = -sx * 0.38;
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), cheekMat);
      cheek.position.set(sx * 0.068, 0.25, 0.068);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), darkMat);
      eye.position.set(sx * 0.036, 0.285, 0.082);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.08), yellowMat);
      foot.position.set(sx * 0.06, 0.02, 0.08);
      g.add(ear, tip, cheek, eye, foot);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.05), yellowMat);
    tail.position.set(0.03, 0.15, -0.11);
    tail.rotation.x = -0.5;
    g.add(torso, head, tail);
    return { group: g };
  }

  if (id === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.92 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.038, 8, 16), scarfMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.05;
    const tailA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.22), scarfMat);
    tailA.position.set(-0.04, 0.02, 0.12);
    tailA.rotation.y = 0.18;
    const tailB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.18), scarfMat);
    tailB.position.set(0.05, 0.025, 0.11);
    tailB.rotation.y = -0.22;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.025, 0.03), whiteMat);
    stripe.position.set(-0.05, 0.022, 0.19);
    stripe.rotation.y = 0.18;
    g.add(collar, tailA, tailB, stripe);
    return { group: g };
  }

  if (id === 'family_photo_item') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.035), mats.darkWood);
    frame.position.y = 0.14;
    frame.rotation.x = -0.22;
    const picMat = loader
      ? new THREE.MeshStandardMaterial({
          map: loadCustomTexture(loader, '/assets/items/family_photo_item.png', maxAniso),
          transparent: true,
          alphaTest: 0.1,
          roughness: 0.6,
        })
      : mats.pillowWhite;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.24), picMat);
    pic.position.set(0, 0.14, 0.022);
    pic.rotation.x = -0.22;
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.02), mats.darkWood);
    stand.position.set(0, 0.09, -0.05);
    stand.rotation.x = 0.35;
    g.add(frame, pic, stand);
    return { group: g };
  }

  if (id === 'diary_item') {
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x2b3a67, roughness: 0.8 });
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.28), navyMat);
    cover.position.y = 0.03;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.038, 0.26), mats.pillowWhite);
    pages.position.set(0.008, 0.03, 0);
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 14), goldMat);
    crest.position.set(0, 0.056, 0);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.045), goldMat);
    strap.position.set(0.105, 0.045, 0);
    g.add(cover, pages, crest, strap);
    return { group: g };
  }

  if (id === 'gameboy') {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.24), redMat);
    shell.position.y = 0.022;
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.045, 0.1), darkMat);
    bezel.position.set(0, 0.024, -0.05);
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      emissive: 0x334155,
      emissiveIntensity: 0.25,
    });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.048, 0.075), screenMat);
    screen.position.set(0, 0.025, -0.05);
    const dpadH = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, 0.014), darkMat);
    dpadH.position.set(-0.038, 0.044, 0.045);
    const dpadV = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.042), darkMat);
    dpadV.position.set(-0.038, 0.044, 0.045);
    const btnA = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 10), darkMat);
    btnA.position.set(0.045, 0.044, 0.035);
    const btnB = btnA.clone();
    btnB.position.set(0.022, 0.044, 0.055);
    g.add(shell, bezel, screen, dpadH, dpadV, btnA, btnB);
    return { group: g };
  }

  if (id === 'flower_bouquet') {
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xe9d8d6, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.75 });
    const centerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 10), wrapMat);
    cone.rotation.x = Math.PI - 0.9;
    cone.position.set(0, 0.07, 0.02);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.03), pinkMat);
    bow.position.set(0, 0.08, 0.06);
    g.add(cone, bow);
    const blooms: Array<[number, number, number, THREE.Material]> = [
      [-0.04, 0.14, -0.04, whiteMat],
      [0.04, 0.15, -0.05, pinkMat],
      [0.0, 0.12, -0.02, whiteMat],
    ];
    for (const [bx, by, bz, mat] of blooms) {
      const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.022, 10), mat);
      petals.position.set(bx, by, bz);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), centerMat);
      core.position.set(bx, by + 0.01, bz);
      g.add(petals, core);
    }
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.09), leafMat);
    leaf.position.set(0.07, 0.13, -0.05);
    leaf.rotation.y = 0.4;
    g.add(leaf);
    return { group: g };
  }

  if (id === 'teddy_bear') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xb07d48, roughness: 0.92 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0xe6ccb2, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), furMat);
    body.scale.set(1, 1.12, 0.9);
    body.position.y = 0.12;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), furMat);
    head.position.y = 0.27;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), snoutMat);
    snout.position.set(0, 0.255, 0.08);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.03), redMat);
    bow.position.set(0, 0.19, 0.085);
    g.add(body, head, snout, bow);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), furMat);
      ear.position.set(sx * 0.075, 0.34, 0);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), darkMat);
      eye.position.set(sx * 0.034, 0.285, 0.082);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.06, 4, 8), furMat);
      arm.position.set(sx * 0.1, 0.15, 0.03);
      arm.rotation.z = sx * 0.4;
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.06, 4, 8), furMat);
      leg.rotation.x = Math.PI / 2;
      leg.position.set(sx * 0.06, 0.035, 0.08);
      g.add(ear, eye, arm, leg);
    }
    return { group: g };
  }

  if (id === 'clothing') {
    const lilacMat = new THREE.MeshStandardMaterial({ color: 0x7c74b8, roughness: 0.9 });
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 12), lilacMat);
    skirt.rotation.x = -Math.PI / 2 + 0.18;
    skirt.position.set(0, 0.055, 0.04);
    const bodice = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.13), lilacMat);
    bodice.position.set(0, 0.055, -0.09);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.06), whiteMat);
    collar.position.set(0, 0.062, -0.14);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.035), new THREE.MeshStandardMaterial({ color: 0x3b3570, roughness: 0.8 }));
    ribbon.position.set(0, 0.07, -0.1);
    g.add(skirt, bodice, collar, ribbon);
    return { group: g };
  }

  if (id === 'hat') {
    const domeRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      redMat
    );
    domeRed.position.y = 0.01;
    const frontWhite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.121, 0.121, 0.09, 12, 1, false, -0.65, 1.3),
      whiteMat
    );
    frontWhite.position.y = 0.045;
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.016, 12, 1, false, -0.7, 1.4),
      redMat
    );
    brim.position.set(0, 0.01, 0.065);
    const greenLogo = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.04, 3),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 })
    );
    greenLogo.rotation.x = Math.PI / 2;
    greenLogo.position.set(0, 0.065, 0.122);
    const button = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 8), redMat);
    button.position.y = 0.132;
    g.add(domeRed, frontWhite, brim, greenLogo, button);
    return { group: g };
  }

  // lunch_box
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.55 });
  const boxLower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.17), pinkMat);
  boxLower.position.y = 0.055;
  const boxUpper = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.055, 0.175), whiteMat);
  boxUpper.position.y = 0.135;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), redMat);
  handle.position.y = 0.165;
  const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 12), darkMat);
  clasp.rotation.x = Math.PI / 2;
  clasp.position.set(0, 0.105, 0.09);
  const claspCore = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), whiteMat);
  claspCore.rotation.x = Math.PI / 2;
  claspCore.position.set(0, 0.105, 0.092);
  g.add(boxLower, boxUpper, handle, clasp, claspCore);
  return { group: g };
}

export function buildOldMansion(
  scene: THREE.Scene,
  mats: MansionMaterials,
  graphicsQuality: 'low' | 'medium' | 'high',
  isSoftwareGl: boolean,
  maxAnisotropy = 4
): BuiltMansion {
  const texLoader = new THREE.TextureLoader();
  const root = new THREE.Group();
  const colliders: AABB[] = [];
  const doors = new Map<string, DoorRuntime>();
  const roomLights = new Map<string, RoomLightRuntime>();
  const interactables: InteractableTarget[] = [];
  const clueMeshes = new Map<string, THREE.Object3D>();
  const keyMeshes = new Map<string, THREE.Object3D>();
  const uvMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }>();
  const movableProps = new Map<string, THREE.Object3D>();
  const itemMeshes = new Map<CandidateItemId, THREE.Group>();
  const itemInteractables = new Map<CandidateItemId, InteractableTarget>();

  const addBoxCollider = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    tag?: string
  ) => {
    colliders.push({
      minX: cx - sx / 2,
      maxX: cx + sx / 2,
      minY: cy - sy / 2,
      maxY: cy + sy / 2,
      minZ: cz - sz / 2,
      maxZ: cz + sz / 2,
      tag,
    });
  };

  const addMeshBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide = true,
    castShadow = false,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow && !isSoftwareGl;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    if (collide) {
      addBoxCollider(x, y, z, w, h, d);
    }
    return mesh;
  };

  const addWall = (
    axis: 'x' | 'z',
    fixedCoord: number,
    start: number,
    end: number,
    baseY: number,
    mat: THREE.Material,
    openings: WallOpening[] = []
  ) => {
    const sorted = [...openings].sort((a, b) => a.center - b.center);
    let cursor = start;

    const placeSegment = (
      segStart: number,
      segEnd: number,
      segBottom: number,
      segTop: number,
      collide = true
    ) => {
      const len = segEnd - segStart;
      const h = segTop - segBottom;
      if (len <= 0.02 || h <= 0.02) return;
      const mid = (segStart + segEnd) / 2;
      const cy = baseY + segBottom + h / 2;
      if (axis === 'x') {
        addMeshBox(root, len, h, WALL_THICK, mid, cy, fixedCoord, mat, collide, false, true);
      } else {
        addMeshBox(root, WALL_THICK, h, len, fixedCoord, cy, mid, mat, collide, false, true);
      }
    };

    for (const op of sorted) {
      const opStart = op.center - op.width / 2;
      const opEnd = op.center + op.width / 2;
      placeSegment(cursor, opStart, 0, WALL_HEIGHT, true);
      if (op.bottom > 0.02) {
        placeSegment(opStart, opEnd, 0, op.bottom, true);
      }
      if (op.top < WALL_HEIGHT - 0.02) {
        placeSegment(opStart, opEnd, op.top, WALL_HEIGHT, true);
      }
      if (op.isWindow) {
        const winH = op.top - op.bottom;
        const winY = baseY + op.bottom + winH / 2;
        const pane =
          axis === 'x'
            ? new THREE.Mesh(new THREE.BoxGeometry(op.width, winH, 0.04), mats.windowGlass)
            : new THREE.Mesh(new THREE.BoxGeometry(0.04, winH, op.width), mats.windowGlass);
        pane.position.set(
          axis === 'x' ? op.center : fixedCoord,
          winY,
          axis === 'x' ? fixedCoord : op.center
        );
        root.add(pane);
        const barMat = mats.darkWood;
        if (axis === 'x') {
          addMeshBox(root, op.width, 0.06, 0.1, op.center, winY, fixedCoord, barMat, true);
          addMeshBox(root, 0.06, winH, 0.1, op.center, winY, fixedCoord, barMat, false);
        } else {
          addMeshBox(root, 0.1, 0.06, op.width, fixedCoord, winY, op.center, barMat, true);
          addMeshBox(root, 0.1, winH, 0.06, fixedCoord, winY, op.center, barMat, false);
        }
      }
      cursor = opEnd;
    }
    placeSegment(cursor, end, 0, WALL_HEIGHT, true);
  };

  // =========================================================
  // 1. OUTDOOR GROUNDS, TREES & FRONT PORCH
  // =========================================================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mats.groundNight);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  root.add(ground);

  addMeshBox(root, 3.2, 0.06, 12.0, 0, -0.57, 23.0, mats.stoneExterior, false);
  addMeshBox(root, 6.4, 0.6, 3.2, 0, -0.3, 13.6, mats.stoneExterior, true);
  for (let i = 0; i < 4; i++) {
    const stepY = -0.075 - i * 0.15;
    const stepZ = 15.4 + i * 0.52;
    addMeshBox(root, 3.4, 0.15, 0.54, 0, stepY, stepZ, mats.stoneExterior, false);
  }
  for (const sx of [-2.4, 2.4]) {
    addMeshBox(root, 1.0, 0.75, 1.0, sx, 0.37, 14.3, mats.stoneExterior, true);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), mats.foliageDark);
    bush.position.set(sx, 1.05, 14.3);
    root.add(bush);
  }
  addMeshBox(root, 6.8, 0.25, 3.5, 0, 3.35, 13.7, mats.darkWood, false);
  for (const px of [-2.8, 2.8]) {
    addMeshBox(root, 0.26, 3.3, 0.26, px, 1.65, 15.0, mats.darkWood, true);
  }

  // Trainer Field Van parked along path
  const vanGroup = new THREE.Group();
  vanGroup.position.set(4.2, -0.6, 22.5);
  vanGroup.rotation.y = -0.25;
  const vanBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.9, 4.4), mats.ironMetal);
  vanBody.position.y = 1.25;
  vanGroup.add(vanBody);
  const vanCab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.2, 1.3), mats.ironMetal);
  vanCab.position.set(0, 0.9, -2.5);
  vanGroup.add(vanCab);
  for (const wx of [-1.05, 1.05]) {
    for (const wz of [-1.7, 1.4]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.25, 12),
        mats.ceilingDark
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.38, wz);
      vanGroup.add(wheel);
    }
  }
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.16, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  tailLight.position.set(0, 1.2, 2.22);
  vanGroup.add(tailLight);
  root.add(vanGroup);
  addBoxCollider(4.2, 0.5, 22.5, 3.0, 2.4, 5.2);
  interactables.push({
    id: 'extract_van',
    kind: 'extract_van',
    label: 'Return to Field Van',
    mesh: vanBody,
    worldPos: new THREE.Vector3(4.2, 0.6, 22.5),
    refId: 'extract_van',
  });

  const treeCount = 34;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 3.6, 7);
  const crownGeo = new THREE.ConeGeometry(1.6, 3.8, 7);
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.darkWood, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, mats.foliageDark, treeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const radius = 23 + (i % 4) * 5;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    if (Math.abs(tx) < 5 && tz > 14) {
      dummy.position.set(tx + 10, 1.2, tz);
    } else {
      dummy.position.set(tx, 1.2, tz);
    }
    const sc = 0.85 + (i % 5) * 0.14;
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = i * 0.7;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.y += 2.8 * sc;
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  }
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  root.add(trunks, crowns);

  addBoxCollider(0, 1, -30, 62, 4, 1);
  addBoxCollider(0, 1, 30, 62, 4, 1);
  addBoxCollider(-30, 1, 0, 1, 4, 62);
  addBoxCollider(30, 1, 0, 1, 4, 62);

  // =========================================================
  // 2. FLOOR 1 SLABS, ROOM FLOORS & WALLS
  // =========================================================
  addMeshBox(root, 20.4, 0.2, 24.4, 0, -0.1, 0, mats.stoneExterior, false);
  addMeshBox(root, 9.0, 0.02, 9.0, 0, 0.01, 7.5, mats.woodFloor, false);
  addMeshBox(root, 6.2, 0.02, 6.6, 0, 0.025, 7.5, mats.carpetRed, false);
  addMeshBox(root, 5.5, 0.02, 9.0, -7.25, 0.01, 7.5, mats.woodFloor, false);
  addMeshBox(root, 5.5, 0.02, 9.0, 7.25, 0.01, 7.5, mats.woodFloor, false);
  addMeshBox(root, 14.5, 0.02, 6.0, 2.75, 0.01, 0, mats.tileFloor, false);
  addMeshBox(root, 5.5, 0.02, 6.0, -7.25, 0.01, 0, mats.woodFloor, false);
  addMeshBox(root, 12.0, 0.02, 9.0, -4.0, 0.01, -7.5, mats.woodFloor, false);
  addMeshBox(root, 6.4, 0.02, 4.8, -4.2, 0.025, -7.5, mats.carpetRed, false);
  addMeshBox(root, 8.0, 0.02, 9.0, 6.0, 0.01, -7.5, mats.tileFloor, false);

  addWall('x', 12.0, -10, 10, FLOOR_1_Y, mats.wallPlaster, [
    { center: -7.25, width: 1.5, bottom: 0.9, top: 2.3, isWindow: true },
    { center: 0, width: 2.4, bottom: 0, top: DOOR_HEIGHT },
    { center: 7.25, width: 1.5, bottom: 0.9, top: 2.3, isWindow: true },
  ]);
  addWall('x', -12.0, -10, 10, FLOOR_1_Y, mats.wallPlaster, [
    { center: -4.0, width: 1.6, bottom: 0.9, top: 2.3, isWindow: true },
    { center: 6.0, width: 1.6, bottom: 0.9, top: 2.3, isWindow: true },
  ]);
  addWall('z', -10.0, -12, 12, FLOOR_1_Y, mats.wallPlaster, []);
  addWall('z', 10.0, -12, 12, FLOOR_1_Y, mats.wallPlaster, [
    { center: 0, width: 1.8, bottom: 0.9, top: 2.3, isWindow: true },
  ]);

  addWall('x', 3.0, -10, 10, FLOOR_1_Y, mats.wallPlaster, [
    { center: -5.9, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
    { center: -2.7, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
    { center: 5.7, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
  ]);
  addWall('x', -3.0, -10, 10, FLOOR_1_Y, mats.wallPlaster, [
    { center: 0.3, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
    { center: 4.2, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
  ]);
  addWall('z', -4.5, 3, 12, FLOOR_1_Y, mats.wallPlaster, []);
  addWall('z', 4.5, 3, 12, FLOOR_1_Y, mats.wallPlaster, []);
  addWall('z', 2.0, -12, -3, FLOOR_1_Y, mats.wallKitchen, []);

  // =========================================================
  // 3. STAIRCASE CONNECTING FLOOR 1 TO FLOOR 2
  // =========================================================
  const stepCount = 9;
  for (let i = 0; i < stepCount; i++) {
    const sx = -4.6 - (i + 0.5) * (3.6 / stepCount);
    const sy = ((i + 1) * 1.8) / stepCount;
    addMeshBox(root, 3.6 / stepCount + 0.04, sy, 1.7, sx, sy / 2, 1.0, mats.darkWood, false);
  }
  addMeshBox(root, 1.7, 1.8, 4.7, -9.05, 0.9, -0.5, mats.darkWood, true);
  for (let i = 0; i < stepCount; i++) {
    const sx = -8.2 + (i + 0.5) * (3.6 / stepCount);
    const topY = 1.8 + ((i + 1) * 1.8) / stepCount;
    addMeshBox(root, 3.6 / stepCount + 0.04, 0.22, 2.2, sx, topY - 0.11, -1.45, mats.darkWood, false);
  }
  addMeshBox(root, 3.6, 3.4, 0.22, -6.4, 1.7, -0.1, mats.darkWood, true);

  // =========================================================
  // 4. FLOOR 2 SLABS, ROOM FLOORS & WALLS
  // =========================================================
  const slabCenterY = FLOOR_2_Y - 0.1;
  addMeshBox(root, 20.0, 0.2, 9.0, 0, slabCenterY, -7.5, mats.ceilingDark, false);
  addMeshBox(root, 20.0, 0.2, 9.0, 0, slabCenterY, 7.5, mats.ceilingDark, false);
  addMeshBox(root, 14.5, 0.2, 6.0, 2.75, slabCenterY, 0, mats.ceilingDark, false);

  addMeshBox(root, 10.5, 0.02, 9.0, -4.75, FLOOR_2_Y + 0.01, -7.5, mats.woodFloor, false);
  addMeshBox(root, 5.2, 0.02, 4.6, -5.2, FLOOR_2_Y + 0.025, -9.2, mats.carpetBlue, false);
  addMeshBox(root, 9.5, 0.02, 9.0, 5.25, FLOOR_2_Y + 0.01, -7.5, mats.woodFloor, false);
  addMeshBox(root, 4.2, 0.02, 4.4, 6.5, FLOOR_2_Y + 0.025, -9.2, mats.carpetRed, false);
  addMeshBox(root, 9.0, 0.02, 6.0, 0, FLOOR_2_Y + 0.01, 0, mats.tileFloor, false);
  addMeshBox(root, 5.5, 0.02, 6.0, 7.25, FLOOR_2_Y + 0.01, 0, mats.bathTileFloor, false);
  addMeshBox(root, 11.5, 0.02, 9.0, -4.25, FLOOR_2_Y + 0.01, 7.5, mats.woodFloor, false);
  addMeshBox(root, 5.4, 0.02, 4.6, -4.2, FLOOR_2_Y + 0.025, 7.8, mats.carpetRed, false);
  addMeshBox(root, 8.5, 0.02, 9.0, 5.75, FLOOR_2_Y + 0.01, 7.5, mats.woodFloor, false);

  addMeshBox(root, 0.16, 1.05, 3.0, -4.5, FLOOR_2_Y + 0.52, 1.35, mats.darkWood, true);

  addWall('x', 12.0, -10, 10, FLOOR_2_Y, mats.wallUpper, [
    { center: -4.2, width: 1.5, bottom: 0.9, top: 2.3, isWindow: true },
    { center: 5.8, width: 1.5, bottom: 0.9, top: 2.3, isWindow: true },
  ]);
  addWall('x', -12.0, -10, 10, FLOOR_2_Y, mats.wallUpper, [
    { center: -5.0, width: 1.5, bottom: 0.9, top: 2.3, isWindow: true },
    { center: 5.2, width: 1.5, bottom: 0.9, top: 2.3, isWindow: true },
  ]);
  addWall('z', -10.0, -12, 12, FLOOR_2_Y, mats.wallUpper, []);
  addWall('z', 10.0, -12, 12, FLOOR_2_Y, mats.wallUpper, []);

  addWall('x', -3.0, -10, 10, FLOOR_2_Y, mats.wallUpper, [
    { center: -1.1, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
    { center: 2.2, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
  ]);
  addWall('x', 3.0, -10, 10, FLOOR_2_Y, mats.wallUpper, [
    { center: -0.5, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
    { center: 3.2, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
  ]);
  addWall('z', 0.5, -12, -3, FLOOR_2_Y, mats.wallUpper, []);
  addWall('z', 1.5, 3, 12, FLOOR_2_Y, mats.wallUpper, []);
  addWall('z', 4.5, -3, 3, FLOOR_2_Y, mats.bathTileFloor, [
    { center: 0, width: 1.4, bottom: 0, top: DOOR_HEIGHT },
  ]);

  addMeshBox(root, 20.6, 0.25, 24.6, 0, FLOOR_2_Y + WALL_HEIGHT + 0.12, 0, mats.ceilingDark, false);
  const roofPeak = new THREE.Mesh(new THREE.ConeGeometry(16.5, 4.2, 4), mats.stoneExterior);
  roofPeak.rotation.y = Math.PI / 4;
  roofPeak.position.set(0, FLOOR_2_Y + WALL_HEIGHT + 2.2, 0);
  root.add(roofPeak);

  // =========================================================
  // 5. DOORS
  // =========================================================
  for (const spec of DOOR_SPECS) {
    const pivot = new THREE.Group();
    pivot.position.set(spec.hingePos[0], spec.hingePos[1], spec.hingePos[2]);

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width - 0.04, spec.height - 0.04, 0.09),
      mats.doorWood
    );
    const knob1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.tarnishedBrass);
    const knob2 = knob1.clone();

    if (spec.axis === 'x') {
      const dirX = spec.id === 'door_front_right' ? -1 : 1;
      panel.position.set((dirX * spec.width) / 2, spec.height / 2, 0);
      knob1.position.set(dirX * (spec.width - 0.18), 1.05, 0.07);
      knob2.position.set(dirX * (spec.width - 0.18), 1.05, -0.07);
    } else {
      panel.rotation.y = Math.PI / 2;
      panel.position.set(0, spec.height / 2, spec.width / 2);
      knob1.position.set(0.07, 1.05, spec.width - 0.18);
      knob2.position.set(-0.07, 1.05, spec.width - 0.18);
    }

    panel.castShadow = !isSoftwareGl;
    panel.receiveShadow = true;
    pivot.add(panel, knob1, knob2);
    root.add(pivot);

    const closedBox: AABB =
      spec.axis === 'x'
        ? {
            minX:
              spec.id === 'door_front_right' ? spec.hingePos[0] - spec.width : spec.hingePos[0],
            maxX:
              spec.id === 'door_front_right' ? spec.hingePos[0] : spec.hingePos[0] + spec.width,
            minY: spec.hingePos[1],
            maxY: spec.hingePos[1] + spec.height,
            minZ: spec.hingePos[2] - 0.14,
            maxZ: spec.hingePos[2] + 0.14,
            tag: spec.id,
          }
        : {
            minX: spec.hingePos[0] - 0.14,
            maxX: spec.hingePos[0] + 0.14,
            minY: spec.hingePos[1],
            maxY: spec.hingePos[1] + spec.height,
            minZ: spec.hingePos[2],
            maxZ: spec.hingePos[2] + spec.width,
            tag: spec.id,
          };

    doors.set(spec.id, {
      spec,
      pivot,
      closedBox,
      currentAngle: 0,
      targetAngle: 0,
      isOpen: false,
      isLocked: Boolean(spec.requiredKeyId),
    });

    const center = new THREE.Vector3(
      (closedBox.minX + closedBox.maxX) / 2,
      spec.hingePos[1] + 1.15,
      (closedBox.minZ + closedBox.maxZ) / 2
    );
    interactables.push({
      id: spec.id,
      kind: 'door',
      label: spec.label,
      mesh: panel,
      worldPos: center,
      refId: spec.id,
    });
  }

  // =========================================================
  // 6. FURNITURE & STORY PROPS
  // =========================================================
  const addChair = (x: number, y: number, z: number, rotY: number, cushionMat: THREE.Material) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), cushionMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 0.08), mats.darkWood);
    back.position.set(0, 0.78, -0.24);
    g.add(seat, back);
    for (const lx of [-0.22, 0.22]) {
      for (const lz of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), mats.darkWood);
        leg.position.set(lx, 0.23, lz);
        g.add(leg);
      }
    }
    root.add(g);
    addBoxCollider(x, y + 0.45, z, 0.62, 0.9, 0.62);
  };

  const addBookshelf = (x: number, y: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.5), mats.darkWood);
    frame.position.y = 1.1;
    g.add(frame);
    const bookColors = [mats.fabricRed, mats.fabricBlue, mats.fabricGreen, mats.tarnishedBrass];
    for (let s = 0; s < 3; s++) {
      for (let b = 0; b < 5; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.28, 0.34),
          bookColors[(s + b) % bookColors.length]
        );
        book.position.set(-0.62 + b * 0.3, 0.55 + s * 0.58, 0.14);
        g.add(book);
      }
    }
    root.add(g);
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    addBoxCollider(x, y + 1.1, z, isRot ? 0.55 : 1.85, 2.2, isRot ? 1.85 : 0.55);
  };

  const addPainting = (x: number, y: number, z: number, rotY: number, variant: number) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 0.06), mats.paintings[variant % 3]);
    p.position.set(x, y, z);
    p.rotation.y = rotY;
    root.add(p);
  };

  const addCobweb = (x: number, y: number, z: number, rotY: number) => {
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), mats.cobweb);
    cw.position.set(x, y, z);
    cw.rotation.y = rotY;
    root.add(cw);
  };

  // --- HALL ROOM (1F) ---
  addMeshBox(root, 2.2, 0.8, 1.1, 0, 0.4, 7.2, mats.darkWood, true);
  addChair(-0.7, FLOOR_1_Y, 6.2, 0, mats.fabricRed);
  addChair(0.7, FLOOR_1_Y, 6.2, 0, mats.fabricRed);
  addMeshBox(root, 0.75, 1.5, 2.2, 4.05, 0.75, 7.5, mats.stoneExterior, true);
  addMeshBox(root, 0.5, 1.8, 1.2, 4.15, 2.4, 7.5, mats.stoneExterior, true);
  const chandelierGroup = new THREE.Group();
  chandelierGroup.position.set(0, 3.25, 7.5);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6), mats.tarnishedBrass);
  chain.position.y = -0.25;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.05, 6, 14), mats.tarnishedBrass);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.62;
  chandelierGroup.add(chain, ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 6), mats.pillowWhite);
    candle.position.set(Math.cos(a) * 0.7, -0.48, Math.sin(a) * 0.7);
    chandelierGroup.add(candle);
  }
  root.add(chandelierGroup);
  addPainting(0, 1.9, 3.16, 0, 0);
  addPainting(-4.33, 1.9, 7.5, Math.PI / 2, 1);

  // --- RUANG MAKAN (1F) ---
  addMeshBox(root, 3.6, 0.8, 1.8, -4.2, 0.4, -7.5, mats.darkWood, true);
  for (const cx of [-5.2, -4.2, -3.2]) {
    addChair(cx, FLOOR_1_Y, -6.2, Math.PI, mats.fabricRed);
    addChair(cx, FLOOR_1_Y, -8.8, 0, mats.fabricRed);
  }
  const plateProp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.05, 10), mats.porcelain);
  plateProp.position.set(-4.8, 0.83, -7.4);
  root.add(plateProp);
  movableProps.set('prop_dining_plate', plateProp);
  addMeshBox(root, 0.65, 0.6, 0.65, -9.1, 0.3, -11.1, mats.darkWood, true);
  const plantMakan = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), mats.foliageDark);
  plantMakan.position.set(-9.1, 0.9, -11.1);
  root.add(plantMakan);

  // --- DAPUR (1F) + 3D REFRIGERATOR SECRET PHONE NOTE ---
  addMeshBox(root, 6.8, 0.9, 0.95, 6.0, 0.45, -11.35, mats.darkWood, true);
  addMeshBox(root, 0.9, 0.95, 0.9, 3.4, 0.48, -11.35, mats.ironMetal, true);
  addMeshBox(root, 0.9, 0.95, 0.9, 8.2, 0.48, -11.35, mats.ironMetal, true);
  addMeshBox(root, 0.95, 0.9, 3.2, 9.35, 0.45, -7.2, mats.lightWood, true);
  addMeshBox(root, 1.15, 2.05, 1.1, 9.15, 1.02, -4.1, mats.porcelain, true); // Broken refrigerator
  const potProp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.25, 10), mats.ironMetal);
  potProp.position.set(3.4, 1.08, -11.35);
  root.add(potProp);
  movableProps.set('prop_kitchen_pot', potProp);

  // 3D Refrigerator Note on West face with custom note texture + blue magnetic pin
  const phoneSecretMesh = new THREE.Group();
  phoneSecretMesh.position.set(8.56, 1.48, -4.1);
  const fridgeNoteBacking = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.34, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.3 })
  );
  const fridgeNoteTex = loadCustomTexture(texLoader, SECRET_PHONE_NOTE.imagePath, maxAnisotropy);
  const fridgeNotePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.32),
    new THREE.MeshStandardMaterial({
      map: fridgeNoteTex,
      transparent: true,
      alphaTest: 0.1,
      roughness: 0.85,
    })
  );
  fridgeNotePlane.rotation.y = -Math.PI / 2;
  fridgeNotePlane.position.x = -0.011;
  const magnetPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 })
  );
  magnetPin.rotation.z = Math.PI / 2;
  magnetPin.position.set(-0.016, 0.11, 0);
  phoneSecretMesh.add(fridgeNoteBacking, fridgeNotePlane, magnetPin);
  root.add(phoneSecretMesh);
  interactables.push({
    id: 'secret_phone_note',
    kind: 'phone_secret',
    label: 'Read Note Attached to Refrigerator',
    mesh: fridgeNoteBacking,
    worldPos: new THREE.Vector3(8.56, 1.48, -4.1),
    refId: 'secret_phone_note',
  });

  // --- GUDANG 1F ---
  addBookshelf(-9.4, FLOOR_1_Y, 5.5, Math.PI / 2);
  addBookshelf(-9.4, FLOOR_1_Y, 8.0, Math.PI / 2);
  addMeshBox(root, 1.1, 1.0, 1.1, -6.5, 0.5, 6.2, mats.lightWood, true);
  addMeshBox(root, 1.0, 1.0, 1.0, -6.5, 0.5, 8.2, mats.lightWood, true);
  addMeshBox(root, 0.9, 0.8, 0.9, -9.0, 0.4, 6.2, mats.darkWood, true);
  const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10), mats.darkWood);
  barrel1.position.set(-9.1, 0.48, 10.9);
  root.add(barrel1);
  addBoxCollider(-9.1, 0.48, 10.9, 0.9, 0.95, 0.9);
  addMeshBox(root, 0.08, 1.4, 0.08, -7.4, 2.7, 9.6, mats.ironMetal, false);
  addCobweb(-9.5, 3.0, 11.5, Math.PI / 4);
  addCobweb(-4.9, 3.0, 3.5, -Math.PI / 4);

  // --- RUANG STUDI (1F) ---
  addBookshelf(9.4, FLOOR_1_Y, 5.2, -Math.PI / 2);
  addMeshBox(root, 1.0, 0.78, 2.1, 8.9, 0.39, 8.0, mats.darkWood, true);
  addChair(7.7, FLOOR_1_Y, 8.0, Math.PI / 2, mats.fabricRed);
  addMeshBox(root, 0.6, 0.6, 0.6, 9.1, 0.3, 11.1, mats.darkWood, true);
  const plantStudi = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mats.foliageDark);
  plantStudi.position.set(9.1, 0.85, 11.1);
  root.add(plantStudi);

  // --- KORIDOR PAINTINGS ---
  addPainting(2.0, 1.9, -2.84, 0, 2);
  addPainting(6.0, 1.9, 2.84, Math.PI, 1);
  addPainting(0.0, FLOOR_2_Y + 1.9, -2.84, 0, 2);
  addPainting(1.8, FLOOR_2_Y + 1.9, 2.84, Math.PI, 0);

  // --- KAMAR UTAMA (2F) ---
  addMeshBox(root, 2.3, 0.55, 2.6, -5.2, FLOOR_2_Y + 0.28, -10.2, mats.fabricBlue, true);
  addMeshBox(root, 2.35, 1.15, 0.16, -5.2, FLOOR_2_Y + 0.58, -11.6, mats.darkWood, true);
  addMeshBox(root, 0.8, 0.18, 0.5, -5.7, FLOOR_2_Y + 0.62, -11.1, mats.pillowWhite, false);
  addMeshBox(root, 0.8, 0.18, 0.5, -4.7, FLOOR_2_Y + 0.62, -11.1, mats.pillowWhite, false);
  addMeshBox(root, 0.75, 0.62, 0.75, -8.8, FLOOR_2_Y + 0.31, -11.1, mats.darkWood, true);
  addMeshBox(root, 0.9, 2.1, 1.8, -9.3, FLOOR_2_Y + 1.05, -6.5, mats.darkWood, true);
  addMeshBox(root, 1.5, 0.85, 0.7, -1.5, FLOOR_2_Y + 0.42, -11.2, mats.darkWood, true);

  // --- KAMAR TAMU (2F) ---
  addMeshBox(root, 1.35, 0.52, 2.3, 6.5, FLOOR_2_Y + 0.26, -10.2, mats.fabricGreen, true);
  addMeshBox(root, 0.85, 0.18, 0.48, 6.5, FLOOR_2_Y + 0.58, -11.1, mats.pillowWhite, false);
  addMeshBox(root, 0.75, 0.62, 0.75, 2.0, FLOOR_2_Y + 0.31, -11.2, mats.darkWood, true);
  addMeshBox(root, 0.9, 0.45, 0.6, 8.6, FLOOR_2_Y + 0.22, -5.2, mats.fabricRed, true);
  const toyProp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), mats.fabricBlue);
  toyProp.position.set(5.0, FLOOR_2_Y + 0.14, -7.8);
  root.add(toyProp);
  movableProps.set('prop_aya_toy', toyProp);

  // --- KAMAR MANDI (2F) ---
  addMeshBox(root, 0.7, 0.85, 1.1, 9.4, FLOOR_2_Y + 0.42, -1.8, mats.porcelain, true);
  addMeshBox(root, 0.08, 1.1, 0.9, 9.82, FLOOR_2_Y + 1.55, -1.8, mats.windowGlass, false);
  addMeshBox(root, 0.65, 0.65, 0.65, 9.4, FLOOR_2_Y + 0.32, 0.1, mats.porcelain, true);
  addMeshBox(root, 1.2, 0.62, 2.0, 9.1, FLOOR_2_Y + 0.31, 1.8, mats.porcelain, true);

  // --- RUANG SANTAI / LOUNGE (2F) + PLACEMENT TABLE + VINTAGE TELEPHONE ---
  addMeshBox(root, 2.6, 0.75, 1.0, -4.2, FLOOR_2_Y + 0.38, 6.4, mats.fabricRed, true);
  const loungeTableMesh = addMeshBox(root, 1.6, 0.48, 0.9, -4.2, FLOOR_2_Y + 0.24, 8.3, mats.darkWood, true);
  addBookshelf(-9.4, FLOOR_2_Y, 8.6, Math.PI / 2);
  addMeshBox(root, 1.1, 0.9, 0.75, -4.2, FLOOR_2_Y + 0.45, 11.1, mats.ironMetal, true);
  const tvScreenMat = new THREE.MeshStandardMaterial({
    color: 0x151b26,
    emissive: 0x4f6d8a,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.62), tvScreenMat);
  tvScreen.position.set(-4.2, FLOOR_2_Y + 0.5, 10.71);
  tvScreen.rotation.y = Math.PI;
  root.add(tvScreen);

  interactables.push({
    id: 'lounge_table',
    kind: 'lounge_table',
    label: 'Lounge Small Table',
    mesh: loungeTableMesh,
    worldPos: new THREE.Vector3(-4.2, FLOOR_2_Y + 0.55, 8.3),
    refId: 'lounge_table',
  });

  // Side table + Vintage Rotary Telephone in Lounge Room (next to Sofa)
  addMeshBox(root, 0.7, 0.65, 0.7, -2.3, FLOOR_2_Y + 0.32, 6.4, mats.darkWood, true);
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-2.3, FLOOR_2_Y + 0.65, 6.4);
  const phoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), mats.ironMetal);
  phoneBase.position.y = 0.06;
  const phoneDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12),
    mats.tarnishedBrass
  );
  phoneDial.rotation.x = 0.45;
  phoneDial.position.set(0, 0.11, 0.09);
  const handset = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.07), mats.ironMetal);
  handset.position.set(0, 0.16, -0.02);
  phoneGroup.add(phoneBase, phoneDial, handset);
  root.add(phoneGroup);
  interactables.push({
    id: 'lounge_telephone',
    kind: 'telephone',
    label: 'Use Vintage Telephone',
    mesh: phoneBase,
    worldPos: new THREE.Vector3(-2.3, FLOOR_2_Y + 0.78, 6.4),
    refId: 'telephone',
  });

  // --- GUDANG 2F (UPPER STORAGE) + 3D LOCKED CHEST ---
  addMeshBox(root, 1.2, 1.1, 1.2, 8.6, FLOOR_2_Y + 0.55, 5.2, mats.lightWood, true);
  addMeshBox(root, 1.1, 1.1, 1.1, 8.6, FLOOR_2_Y + 0.55, 7.2, mats.lightWood, true);
  addMeshBox(root, 1.0, 0.9, 1.0, 8.6, FLOOR_2_Y + 1.55, 5.2, mats.darkWood, false);
  const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.0, 10), mats.darkWood);
  barrel2.position.set(2.8, FLOOR_2_Y + 0.5, 10.8);
  root.add(barrel2);
  addBoxCollider(2.8, FLOOR_2_Y + 0.5, 10.8, 1.0, 1.0, 1.0);
  addCobweb(9.5, FLOOR_2_Y + 3.0, 11.5, Math.PI / 4);

  // Detailed 3D Weathered Slate-Blue & Brass Chest in 2F Gudang
  const chestWoodMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3d, roughness: 0.78 });
  const chestGroup = new THREE.Group();
  chestGroup.position.set(7.1, FLOOR_2_Y, 10.2);
  const chestBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 0.72), chestWoodMat);
  chestBase.position.y = 0.26;
  const chestBandL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.54, 0.75), mats.tarnishedBrass);
  chestBandL.position.set(-0.46, 0.27, 0);
  const chestBandR = chestBandL.clone();
  chestBandR.position.x = 0.46;
  const chestLock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.06), mats.tarnishedBrass);
  chestLock.position.set(0, 0.45, -0.37);
  chestGroup.add(chestBase, chestBandL, chestBandR, chestLock);

  const chestLidPivot = new THREE.Group();
  chestLidPivot.position.set(0, 0.52, 0.36);
  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 0.74), chestWoodMat);
  chestLid.position.set(0, 0.09, -0.36);
  const lidBandL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.76), mats.tarnishedBrass);
  lidBandL.position.set(-0.46, 0.09, -0.36);
  const lidBandR = lidBandL.clone();
  lidBandR.position.x = 0.46;
  const chestCrest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16),
    mats.pillowWhite
  );
  chestCrest.position.set(0, 0.185, -0.36);
  const chestCrestBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.024, 0.04),
    chestWoodMat
  );
  chestCrestBand.position.set(0, 0.186, -0.36);
  chestLidPivot.add(chestLid, lidBandL, lidBandR, chestCrest, chestCrestBand);
  chestGroup.add(chestLidPivot);
  root.add(chestGroup);
  addBoxCollider(7.1, FLOOR_2_Y + 0.35, 10.2, 1.2, 0.75, 0.8);

  interactables.push({
    id: 'locked_chest',
    kind: 'chest',
    label: 'Locked Antique Chest',
    mesh: chestBase,
    worldPos: new THREE.Vector3(7.1, FLOOR_2_Y + 0.5, 10.2),
    refId: 'locked_chest',
  });

  // =========================================================
  // 6B. ALL 12 CANDIDATE ITEMS IN 3D
  // =========================================================
  let musicBoxParts: MusicBoxAnimationParts = {
    lidPivot: new THREE.Group(),
    ballerina: new THREE.Group(),
    cylinder: new THREE.Mesh(),
    crankPivot: new THREE.Group(),
  };

  for (const itemDef of CANDIDATE_ITEMS) {
    const built = createCandidateItemVisual(itemDef.id, mats, texLoader, maxAnisotropy);
    built.group.position.set(...itemDef.defaultPosition);
    built.group.visible = itemDef.id !== 'music_box';
    root.add(built.group);
    itemMeshes.set(itemDef.id, built.group);
    if (built.musicBoxParts) {
      musicBoxParts = built.musicBoxParts;
    }

    const inter: InteractableTarget = {
      id: `pickup_${itemDef.id}`,
      kind: 'pickup_item',
      label: itemDef.name,
      mesh: built.group,
      worldPos: new THREE.Vector3(
        itemDef.defaultPosition[0],
        itemDef.defaultPosition[1] + 0.12,
        itemDef.defaultPosition[2]
      ),
      refId: itemDef.id,
    };
    interactables.push(inter);
    itemInteractables.set(itemDef.id, inter);
  }

  // =========================================================
  // 7. ORIGINAL OWNER (HANA) 3D MODEL FOR TRUE END REUNION
  // =========================================================
  const ownerRoot = new THREE.Group();
  ownerRoot.position.set(-0.5, FLOOR_2_Y, 3.3);
  ownerRoot.visible = false;
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xd9a773, roughness: 0.75 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x3b2f38, roughness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6c1a5, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x231b1b, roughness: 0.85 });

  const ownerTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), coatMat);
  ownerTorso.position.y = 1.05;
  const ownerHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), skinMat);
  ownerHead.position.y = 1.54;
  const ownerHair = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.24, 0.29), hairMat);
  ownerHair.position.set(0, 1.62, -0.02);
  const ownerLeftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.68, 0.16), skirtMat);
  ownerLeftLeg.position.set(-0.1, 0.35, 0);
  const ownerRightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.68, 0.16), skirtMat);
  ownerRightLeg.position.set(0.1, 0.35, 0);
  const ownerLeftArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), coatMat);
  ownerLeftArm.position.set(-0.29, 1.05, 0);
  const ownerRightArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), coatMat);
  ownerRightArm.position.set(0.29, 1.05, 0);

  ownerRoot.add(
    ownerTorso,
    ownerHead,
    ownerHair,
    ownerLeftLeg,
    ownerRightLeg,
    ownerLeftArm,
    ownerRightArm
  );
  root.add(ownerRoot);

  // =========================================================
  // 8. ROOM LIGHTS & LIGHT SWITCHES
  // =========================================================
  const lightRange = graphicsQuality === 'low' ? 7.5 : 9.5;
  for (const room of ROOM_ZONES) {
    const isInitiallyOn =
      room.id === 'front_porch' || room.id === 'koridor_1f' || room.id === 'koridor_2f';
    const baseIntensity = room.id === 'front_porch' ? 1.5 : 2.1;
    const pt = new THREE.PointLight(
      room.id === 'front_porch' ? 0xffb366 : 0xffd599,
      isInitiallyOn ? baseIntensity : 0,
      lightRange,
      1.6
    );
    pt.position.set(room.lightPos[0], room.lightPos[1], room.lightPos[2]);
    pt.castShadow = false;
    scene.add(pt);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: isInitiallyOn ? 0xffdf9e : 0x262933 })
    );
    bulb.position.copy(pt.position);
    root.add(bulb);

    roomLights.set(room.id, {
      roomId: room.id,
      pointLight: pt,
      bulbMesh: bulb,
      isOn: isInitiallyOn,
      flickering: room.id === 'koridor_1f' || room.id === 'koridor_2f',
      baseIntensity,
    });

    if (room.switchPos) {
      const sw = addMeshBox(
        root,
        0.12,
        0.18,
        0.12,
        room.switchPos[0],
        room.switchPos[1],
        room.switchPos[2],
        mats.tarnishedBrass,
        false
      );
      interactables.push({
        id: `switch_${room.id}`,
        kind: 'light_switch',
        label: `Toggle ${room.label} Light`,
        mesh: sw,
        worldPos: new THREE.Vector3(room.switchPos[0], room.switchPos[1], room.switchPos[2]),
        refId: room.id,
      });
    }
  }

  // =========================================================
  // 9. FIVE MAIN CLUES (3D TEXTURED PROPS), 3 KEYS & UV MARKINGS
  // =========================================================
  for (const clue of CLUE_DEFINITIONS) {
    const g = new THREE.Group();
    g.position.set(clue.position[0], clue.position[1], clue.position[2]);
    const clueTex = loadCustomTexture(texLoader, clue.imagePath, maxAnisotropy);
    const artworkMat = new THREE.MeshStandardMaterial({
      map: clueTex,
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.72,
    });

    if (clue.id === 'clue_old_diary') {
      // 3D Leather Diary with spine, pages, strap & textured cover
      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a28, roughness: 0.85 });
      const backCover = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.36), leatherMat);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.34), mats.pillowWhite);
      pages.position.y = 0.025;
      const topCover = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.36), leatherMat);
      topCover.position.y = 0.05;
      const coverArt = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.35), artworkMat);
      coverArt.rotation.x = -Math.PI / 2;
      coverArt.position.y = 0.06;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, 0.05), mats.tarnishedBrass);
      strap.position.set(0.135, 0.045, 0);
      g.add(backCover, pages, topCover, coverArt, strap);
    } else if (clue.id === 'clue_family_photo') {
      // 3D Wood Frame tilted up on stand with Family Photo artwork
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.04), mats.darkWood);
      frame.position.y = 0.16;
      frame.rotation.x = -0.25;
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.34), artworkMat);
      pic.position.set(0, 0.16, 0.024);
      pic.rotation.x = -0.25;
      const easel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.02), mats.darkWood);
      easel.position.set(0, 0.1, -0.06);
      easel.rotation.x = 0.36;
      g.add(frame, pic, easel);
    } else if (clue.id === 'clue_forgotten_friend_photo') {
      // 3D Thick Polaroid / vintage print slightly angled
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.33), mats.pillowWhite);
      const print = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.32), artworkMat);
      print.rotation.x = -Math.PI / 2;
      print.position.y = 0.009;
      g.rotation.y = 0.25;
      g.add(card, print);
    } else if (clue.id === 'clue_moving_inventory') {
      // 3D Clipboard + metallic top clip + Moving Service manifest
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.42), mats.darkWood);
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.06), mats.ironMetal);
      clip.position.set(0, 0.02, -0.17);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.39), artworkMat);
      sheet.rotation.x = -Math.PI / 2;
      sheet.position.y = 0.015;
      g.add(board, clip, sheet);
    } else {
      // clue_melody_note: 3D parchment note on Study desk
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.01, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xd8c3a5, roughness: 0.9 })
      );
      const note = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.35), artworkMat);
      note.rotation.x = -Math.PI / 2;
      note.position.y = 0.008;
      g.rotation.y = -0.35;
      g.add(paper, note);
    }

    root.add(g);
    clueMeshes.set(clue.id, g);
    interactables.push({
      id: clue.id,
      kind: 'clue',
      label: `Inspect ${clue.title}`,
      mesh: g,
      worldPos: new THREE.Vector3(...clue.position),
      refId: clue.id,
    });
  }

  for (const k of KEY_DEFINITIONS) {
    const g = new THREE.Group();
    g.position.set(k.position[0], k.position[1], k.position[2]);
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 14), mats.tarnishedBrass);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.2), mats.tarnishedBrass);
    shaft.position.z = 0.14;
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.016, 0.024), mats.tarnishedBrass);
    tooth1.position.set(0.025, 0, 0.21);
    const tooth2 = tooth1.clone();
    tooth2.position.z = 0.17;
    g.add(head, shaft, tooth1, tooth2);
    if (k.id === 'key_chest') {
      // Poké-crest crossbar & central jewel matching chest_key.png
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.018), mats.tarnishedBrass);
      const centerDot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.022, 10),
        mats.tarnishedBrass
      );
      g.add(crossbar, centerDot);
    }
    g.rotation.x = Math.PI / 2;
    root.add(g);
    keyMeshes.set(k.id, g);
    interactables.push({
      id: k.id,
      kind: 'key',
      label: `Pick Up ${k.name}`,
      mesh: g,
      worldPos: new THREE.Vector3(...k.position),
      refId: k.id,
    });
  }

  for (const uv of UV_MARK_DEFINITIONS) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 160, 64);
    ctx.fillStyle = '#c084fc';
    if (uv.wallMounted) {
      ctx.font = 'bold 14px monospace';
      ctx.fillText(
        uv.id === 'uv_study_wall' ? 'WHY LEAVE ME' : 'I HID TOO LONG',
        6,
        36
      );
    } else {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(24 + i * 32, i % 2 === 0 ? 22 : 42, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.7), mat);
    mesh.position.set(uv.position[0], uv.position[1], uv.position[2]);
    if (!uv.wallMounted) {
      mesh.rotation.x = -Math.PI / 2;
    } else {
      mesh.rotation.y = uv.rotationY;
    }
    root.add(mesh);
    uvMeshes.set(uv.id, { mesh, mat });
  }

  // =========================================================
  // 10. FLOATING DUST MOTES
  // =========================================================
  const dustCount = graphicsQuality === 'low' ? 120 : graphicsQuality === 'medium' ? 240 : 420;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 19;
    dustPositions[i * 3 + 1] = Math.random() * 6.6 + 0.2;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 23;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xcbd5e1,
    size: 0.04,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const dustParticles = new THREE.Points(dustGeo, dustMat);
  root.add(dustParticles);

  scene.add(root);

  return {
    root,
    colliders,
    doors,
    roomLights,
    interactables,
    clueMeshes,
    keyMeshes,
    uvMeshes,
    movableProps,
    chestLidPivot,
    itemMeshes,
    itemInteractables,
    musicBoxParts,
    phoneSecretMesh,
    ownerRig: {
      root: ownerRoot,
      leftArm: ownerLeftArm,
      rightArm: ownerRightArm,
      leftLeg: ownerLeftLeg,
      rightLeg: ownerRightLeg,
    },
    tvScreenMat,
    dustParticles,
    chandelierGroup,
  };
}
