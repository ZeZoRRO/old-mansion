import * as THREE from 'three';
import type {
  BanetteAIState,
  BanetteSyncState,
  ParanormalEventPayload,
  PlayerState,
} from '../shared/protocol.ts';
import { NAV_GRAPH, findNavPath, findNearestNavNode } from './mansionLayout.ts';
import type { DoorRuntime } from './mansionBuilder.ts';

export interface BanetteVisualRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  auraLight: THREE.PointLight;
  eyeMaterials: THREE.MeshStandardMaterial[];
  bodyMaterials: THREE.MeshStandardMaterial[];
}

export function createBanetteModel(scene: THREE.Scene): BanetteVisualRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();

  const purpleDollMat = new THREE.MeshStandardMaterial({
    color: 0x3b2d54,
    roughness: 0.78,
    metalness: 0.08,
    transparent: true,
    opacity: 1,
  });
  const darkPatchMat = new THREE.MeshStandardMaterial({
    color: 0x241a35,
    roughness: 0.88,
    metalness: 0.05,
    transparent: true,
    opacity: 1,
  });
  const zipperGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.72,
    emissive: 0x4a2f00,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 1,
  });
  const eyeCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xff1f3d,
    emissive: 0xff1133,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    transparent: true,
    opacity: 1,
  });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), purpleDollMat);
  torso.scale.set(0.95, 1.15, 0.82);
  torso.position.y = 0.62;
  bodyGroup.add(torso);

  for (const lx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.18, 4, 8), darkPatchMat);
    leg.position.set(lx, 0.22, 0);
    bodyGroup.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 6), darkPatchMat);
  tail.rotation.x = -Math.PI * 0.62;
  tail.position.set(0, 0.45, -0.26);
  bodyGroup.add(tail);

  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.29, 0.78, 0.04);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), purpleDollMat);
    upper.rotation.z = side * 0.45;
    upper.position.set(side * 0.14, -0.1, 0.06);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 8), zipperGoldMat);
    cuff.rotation.z = side * 0.45;
    cuff.position.set(side * 0.24, -0.2, 0.09);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), darkPatchMat);
    hand.position.set(side * 0.29, -0.27, 0.11);
    arm.add(upper, cuff, hand);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyGroup.add(leftArm, rightArm);

  headGroup.position.set(0, 1.08, 0.02);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), purpleDollMat);
  cranium.scale.set(1.06, 0.96, 0.98);
  headGroup.add(cranium);

  const mainCrest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 7), darkPatchMat);
  mainCrest.rotation.x = -0.35;
  mainCrest.position.set(0, 0.36, -0.12);
  const leftTuft = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 6), purpleDollMat);
  leftTuft.rotation.z = 0.72;
  leftTuft.position.set(-0.22, 0.22, -0.04);
  const rightTuft = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 6), purpleDollMat);
  rightTuft.rotation.z = -0.72;
  rightTuft.position.set(0.22, 0.22, -0.04);
  headGroup.add(mainCrest, leftTuft, rightTuft);

  for (const ex of [-0.11, 0.11]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), darkPatchMat);
    socket.scale.set(1.1, 0.85, 0.5);
    socket.position.set(ex, 0.05, 0.23);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), eyeCrimsonMat);
    iris.scale.set(1.1, 0.8, 0.5);
    iris.position.set(ex, 0.05, 0.255);
    headGroup.add(socket, iris);
  }

  const mouthBand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.08), zipperGoldMat);
  mouthBand.position.set(0, -0.09, 0.245);
  headGroup.add(mouthBand);
  for (let i = -3; i <= 3; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.085, 0.09), darkPatchMat);
    tooth.position.set(i * 0.04, -0.09, 0.25);
    headGroup.add(tooth);
  }
  const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.04), zipperGoldMat);
  zipPull.position.set(0.15, -0.15, 0.27);
  zipPull.rotation.z = -0.3;
  headGroup.add(zipPull);

  bodyGroup.add(headGroup);
  root.add(bodyGroup);

  const auraLight = new THREE.PointLight(0x9333ea, 0, 7, 1.8);
  auraLight.position.set(0, 1.1, 0.2);
  root.add(auraLight);

  scene.add(root);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    auraLight,
    eyeMaterials: [eyeCrimsonMat],
    bodyMaterials: [purpleDollMat, darkPatchMat, zipperGoldMat],
  };
}

export class BanetteAIDirector {
  public syncState: BanetteSyncState;
  private path: string[] = [];
  private pathIdx = 0;
  private stateTimer = 0;
  private eventCooldown = 4;
  private attackCooldown = 0;
  private illuminatedTime = 0;

  constructor(initial: BanetteSyncState) {
    this.syncState = { ...initial };
  }

  public updateHost(
    dt: number,
    players: PlayerState[],
    doors: Map<string, DoorRuntime>,
    cluesFoundCount: number,
    musicBoxActivated: boolean,
    reunionActive: boolean,
    emitEvent: (ev: ParanormalEventPayload) => void,
    onDamagePlayer: (playerId: string, amount: number) => void,
    onDoorToggle: (doorId: string) => void,
    onPropNudge: (propId: string, pos: [number, number, number]) => void
  ): void {
    // Emotional Calmed / Reunion State after Music Box is activated
    if (musicBoxActivated || this.syncState.state === 'Calmed') {
      this.syncState.state = 'Calmed';
      this.syncState.animationMode = 'soothed';
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 1.0, 4, dt);
      this.syncState.aggression = 0;

      // Float gently beside the Lounge coffee table (or toward Hana during reunion!)
      const dest: [number, number, number] = reunionActive
        ? [-3.7, 4.75, 8.6]
        : [-4.2, 4.85, 9.4];
      this.syncState.position[0] = THREE.MathUtils.damp(this.syncState.position[0], dest[0], 3.5, dt);
      this.syncState.position[1] = THREE.MathUtils.damp(this.syncState.position[1], dest[1], 3.5, dt);
      this.syncState.position[2] = THREE.MathUtils.damp(this.syncState.position[2], dest[2], 3.5, dt);
      this.syncState.yaw = reunionActive ? 0.65 : Math.PI;
      return;
    }

    const alivePlayers = players.filter((p) => p.connected && !p.incapacitated);
    if (alivePlayers.length === 0) return;

    this.stateTimer += dt;
    this.eventCooldown -= dt;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    let avgFear = 0;
    let nearestPlayer = alivePlayers[0];
    let nearestDist = Infinity;
    for (const p of alivePlayers) {
      avgFear += p.fear;
      const d = Math.hypot(
        p.position[0] - this.syncState.position[0],
        (p.position[1] - this.syncState.position[1]) * 1.4,
        p.position[2] - this.syncState.position[2]
      );
      if (d < nearestDist) {
        nearestDist = d;
        nearestPlayer = p;
      }
    }
    avgFear /= alivePlayers.length;

    const anyInside = alivePlayers.some((p) => p.position[2] < 12.0);
    // Behavior shifts once Trainers uncover 3+ clues: less erratic rage, more sorrowful lingering
    const understoodBehavior = cluesFoundCount >= 3;

    if (anyInside) {
      const rate = understoodBehavior ? 0.25 : 0.45;
      this.syncState.aggression = THREE.MathUtils.clamp(
        this.syncState.aggression + dt * (rate + avgFear * 0.012),
        0,
        100
      );
    }

    let beingShoneOn = false;
    if (
      (this.syncState.state === 'Observation' || this.syncState.state === 'Stalking') &&
      nearestDist < 9.5
    ) {
      for (const p of alivePlayers) {
        if (!p.flashlightOn && !p.uvOn) continue;
        const dx = this.syncState.position[0] - p.position[0];
        const dz = this.syncState.position[2] - p.position[2];
        const dist = Math.hypot(dx, dz);
        if (dist > 9.5 || Math.abs(p.position[1] - this.syncState.position[1]) > 2.0) continue;
        const dirToBanetteYaw = Math.atan2(-dx, -dz);
        const angleDiff = Math.abs(
          Math.atan2(Math.sin(dirToBanetteYaw - p.yaw), Math.cos(dirToBanetteYaw - p.yaw))
        );
        if (angleDiff < 0.34) {
          beingShoneOn = true;
          break;
        }
      }
    }

    if (beingShoneOn) {
      this.illuminatedTime += dt;
      if (this.illuminatedTime > 1.35 && this.syncState.state !== 'Retreat') {
        this.transitionTo('Retreat', nearestPlayer, understoodBehavior);
        this.illuminatedTime = 0;
        emitEvent({
          kind: 'banette_cry',
          position: [...this.syncState.position],
          roomId: this.syncState.targetRoomId,
        });
      }
    } else {
      this.illuminatedTime = Math.max(0, this.illuminatedTime - dt * 0.6);
    }

    const state = this.syncState.state;
    if (state === 'Dormant') {
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 0.0, 5, dt);
      this.syncState.animationMode = 'float';
      if (anyInside && this.stateTimer > 8) {
        this.transitionTo(
          understoodBehavior
            ? 'Observation'
            : this.syncState.aggression > 35
            ? 'Disturbance'
            : 'Observation',
          nearestPlayer,
          understoodBehavior
        );
      }
    } else if (state === 'Observation') {
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 0.78, 4, dt);
      this.syncState.animationMode = 'peek';
      this.lookAt(nearestPlayer.position);
      if (nearestDist < (understoodBehavior ? 3.2 : 4.6) || this.stateTimer > 13) {
        this.transitionTo('Disturbance', nearestPlayer, understoodBehavior);
      }
    } else if (state === 'Disturbance') {
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 0.16, 4, dt);
      this.syncState.animationMode = 'float';
      if (this.eventCooldown <= 0) {
        this.eventCooldown = 5.5 + Math.random() * 4.0;
        this.triggerParanormalDisturbance(
          nearestPlayer,
          doors,
          understoodBehavior,
          emitEvent,
          onDoorToggle,
          onPropNudge
        );
      }
      if (this.stateTimer > 13) {
        this.transitionTo(
          this.syncState.aggression > (understoodBehavior ? 66 : 52) ? 'Stalking' : 'Observation',
          nearestPlayer,
          understoodBehavior
        );
      }
    } else if (state === 'Stalking') {
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 0.9, 5, dt);
      this.syncState.animationMode = 'stalk';
      this.navigateTowardPlayer(dt, nearestPlayer, understoodBehavior ? 1.9 : 2.3);
      const huntThreshold = understoodBehavior ? 86 : 70;
      if (
        this.syncState.aggression > huntThreshold &&
        avgFear > 42 &&
        this.stateTimer > 9 &&
        nearestPlayer.position[2] < 11.8
      ) {
        this.transitionTo('Manifestation', nearestPlayer, understoodBehavior);
        emitEvent({
          kind: 'hunt_start',
          position: [...this.syncState.position],
          roomId: nearestPlayer.currentRoom,
        });
      } else if (this.stateTimer > 15) {
        this.transitionTo('Disturbance', nearestPlayer, understoodBehavior);
      }
    } else if (state === 'Manifestation') {
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 1.0, 6, dt);
      this.syncState.animationMode = 'chase';
      this.navigateTowardPlayer(dt, nearestPlayer, 3.05);
      if (nearestDist < 6.5 || this.stateTimer > 4.5) {
        this.transitionTo('Attack', nearestPlayer, understoodBehavior);
      }
    } else if (state === 'Attack') {
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 1.0, 8, dt);
      this.syncState.animationMode = nearestDist < 2.2 ? 'lunge' : 'chase';
      this.navigateTowardPlayer(dt, nearestPlayer, 3.5);

      if (this.eventCooldown <= 0) {
        this.eventCooldown = 3.2;
        emitEvent({
          kind: 'banette_cry',
          position: [...this.syncState.position],
          roomId: nearestPlayer.currentRoom,
        });
      }

      if (nearestDist < 1.3 && this.attackCooldown <= 0 && nearestPlayer.position[2] < 12.2) {
        this.attackCooldown = 3.5;
        onDamagePlayer(nearestPlayer.id, 45);
        this.transitionTo('Retreat', nearestPlayer, understoodBehavior);
      } else if (this.stateTimer > 15 || nearestPlayer.position[2] >= 12.6) {
        this.transitionTo('Retreat', nearestPlayer, understoodBehavior);
      }
    } else if (state === 'Retreat') {
      this.syncState.visibilityAlpha = THREE.MathUtils.damp(this.syncState.visibilityAlpha, 0.0, 4, dt);
      this.syncState.animationMode = 'recoil';
      this.syncState.aggression = Math.max(15, this.syncState.aggression - dt * 6);
      this.moveAlongPath(dt, 3.2);
      if (this.stateTimer > 6.0) {
        this.transitionTo('Dormant', nearestPlayer, understoodBehavior);
      }
    }
  }

  private transitionTo(
    next: BanetteAIState,
    targetPlayer: PlayerState,
    understoodBehavior: boolean
  ): void {
    this.syncState.state = next;
    this.stateTimer = 0;
    this.syncState.targetPlayerId = targetPlayer.id;

    const currentNode = findNearestNavNode(this.syncState.position);
    if (next === 'Retreat' || next === 'Dormant') {
      const retreatNodes = understoodBehavior
        ? ['santai_deep', 'tamu_deep']
        : ['gudang_2f', 'gudang1_deep', 'makan_far', 'utama_deep'];
      const pick = retreatNodes[Math.floor(Math.random() * retreatNodes.length)];
      const goalNode = findNearestNavNode(NAV_GRAPH[pick]?.pos ?? [5.8, 4.9, 8.6]);
      this.path = findNavPath(currentNode, goalNode);
      this.pathIdx = 0;
    } else if (next === 'Observation') {
      const pNodeId = findNearestNavNode(targetPlayer.position);
      const pNode = NAV_GRAPH[pNodeId];
      const vantage = pNode?.neighbors[0] ?? pNodeId;
      this.path = findNavPath(currentNode, vantage);
      this.pathIdx = 0;
    } else {
      const pNodeId = findNearestNavNode(targetPlayer.position);
      this.path = findNavPath(currentNode, pNodeId);
      this.pathIdx = 0;
    }
  }

  private navigateTowardPlayer(dt: number, player: PlayerState, speed: number): void {
    const dist = Math.hypot(
      player.position[0] - this.syncState.position[0],
      player.position[2] - this.syncState.position[2]
    );
    const sameFloor = Math.abs(player.position[1] - this.syncState.position[1]) < 1.6;
    if (sameFloor && dist < 4.2) {
      const dx = player.position[0] - this.syncState.position[0];
      const dz = player.position[2] - this.syncState.position[2];
      const len = Math.max(0.01, Math.hypot(dx, dz));
      this.syncState.position[0] += (dx / len) * speed * dt;
      this.syncState.position[2] += (dz / len) * speed * dt;
      this.syncState.position[1] = THREE.MathUtils.damp(
        this.syncState.position[1],
        player.position[1] + 1.15,
        6,
        dt
      );
      this.lookAt(player.position);
      return;
    }

    if (this.path.length === 0 || this.pathIdx >= this.path.length) {
      const start = findNearestNavNode(this.syncState.position);
      const goal = findNearestNavNode(player.position);
      this.path = findNavPath(start, goal);
      this.pathIdx = 0;
    }
    this.moveAlongPath(dt, speed);
  }

  private moveAlongPath(dt: number, speed: number): void {
    if (this.pathIdx >= this.path.length) return;
    const node = NAV_GRAPH[this.path[this.pathIdx]];
    if (!node) return;
    const dx = node.pos[0] - this.syncState.position[0];
    const dy = node.pos[1] - this.syncState.position[1];
    const dz = node.pos[2] - this.syncState.position[2];
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.45) {
      this.pathIdx++;
      this.syncState.targetRoomId = node.roomId;
      return;
    }
    this.syncState.position[0] += (dx / dist) * speed * dt;
    this.syncState.position[1] += (dy / dist) * speed * dt;
    this.syncState.position[2] += (dz / dist) * speed * dt;
    this.syncState.yaw = Math.atan2(dx, dz);
  }

  private lookAt(target: [number, number, number]): void {
    const dx = target[0] - this.syncState.position[0];
    const dz = target[2] - this.syncState.position[2];
    this.syncState.yaw = Math.atan2(dx, dz);
  }

  private triggerParanormalDisturbance(
    player: PlayerState,
    doors: Map<string, DoorRuntime>,
    understoodBehavior: boolean,
    emitEvent: (ev: ParanormalEventPayload) => void,
    onDoorToggle: (doorId: string) => void,
    onPropNudge: (propId: string, pos: [number, number, number]) => void
  ): void {
    const roll = Math.random();
    if (understoodBehavior && roll < 0.55) {
      // Sorrowful whispers / subtle music-room cues instead of purely violent slamming
      emitEvent({ kind: 'whisper', position: [...this.syncState.position], roomId: player.currentRoom });
      return;
    }
    if (roll < 0.3) {
      for (const door of doors.values()) {
        if (!door.isLocked && door.spec.floor === (player.position[1] > 2.6 ? 2 : 1)) {
          const d = Math.hypot(
            door.spec.hingePos[0] - player.position[0],
            door.spec.hingePos[2] - player.position[2]
          );
          if (d < 8.5) {
            onDoorToggle(door.spec.id);
            break;
          }
        }
      }
      emitEvent({ kind: 'creak', position: [...this.syncState.position], roomId: player.currentRoom });
    } else if (roll < 0.55) {
      emitEvent({ kind: 'flicker', position: [...player.position], roomId: player.currentRoom });
    } else if (roll < 0.78) {
      const props: Array<[string, [number, number, number]]> = [
        [
          'prop_dining_plate',
          [-4.3 + (Math.random() - 0.5) * 0.8, 0.83, -7.2 + (Math.random() - 0.5) * 0.6],
        ],
        ['prop_kitchen_pot', [3.7 + (Math.random() - 0.5) * 0.5, 1.08, -11.2]],
        [
          'prop_aya_toy',
          [5.2 + (Math.random() - 0.5) * 1.4, 3.74, -7.4 + (Math.random() - 0.5) * 1.2],
        ],
      ];
      const chosen = props[Math.floor(Math.random() * props.length)];
      onPropNudge(chosen[0], chosen[1]);
      emitEvent({ kind: 'throw', position: chosen[1], roomId: player.currentRoom });
    } else {
      emitEvent({ kind: 'whisper', position: [...this.syncState.position], roomId: player.currentRoom });
    }
  }
}

export function updateBanetteVisualRig(
  rig: BanetteVisualRig,
  sync: BanetteSyncState,
  elapsed: number,
  dt: number
): void {
  rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, sync.position[0], 10, dt);
  rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, sync.position[1] - 0.85, 10, dt);
  rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, sync.position[2], 10, dt);

  const angleDiff = Math.atan2(
    Math.sin(sync.yaw - rig.root.rotation.y),
    Math.cos(sync.yaw - rig.root.rotation.y)
  );
  rig.root.rotation.y += angleDiff * Math.min(1, dt * 8);

  const bob = Math.sin(elapsed * (sync.animationMode === 'soothed' ? 1.8 : 3.1)) * 0.08;
  rig.bodyGroup.position.y = bob;

  if (sync.animationMode === 'soothed') {
    rig.headGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.14;
    rig.leftArm.rotation.x = 0.1 + Math.sin(elapsed * 1.6) * 0.08;
    rig.rightArm.rotation.x = 0.1 - Math.sin(elapsed * 1.6) * 0.08;
  } else if (sync.animationMode === 'peek') {
    rig.headGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.25 + 0.18;
    rig.leftArm.rotation.x = -0.3;
    rig.rightArm.rotation.x = -0.3;
  } else if (sync.animationMode === 'chase' || sync.animationMode === 'lunge') {
    rig.headGroup.rotation.z = Math.sin(elapsed * 12) * 0.14;
    rig.leftArm.rotation.x = -1.25 + Math.sin(elapsed * 10) * 0.25;
    rig.rightArm.rotation.x = -1.25 - Math.sin(elapsed * 10) * 0.25;
  } else if (sync.animationMode === 'recoil') {
    rig.headGroup.rotation.z = -0.45;
    rig.leftArm.rotation.x = -1.6;
    rig.rightArm.rotation.x = -1.6;
  } else {
    rig.headGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.08;
    rig.leftArm.rotation.x = -0.35 + Math.sin(elapsed * 2.5) * 0.12;
    rig.rightArm.rotation.x = -0.35 - Math.sin(elapsed * 2.5) * 0.12;
  }

  const alpha = sync.visibilityAlpha;
  rig.root.visible = alpha > 0.03;
  for (const m of rig.bodyMaterials) {
    m.opacity = alpha;
  }
  for (const em of rig.eyeMaterials) {
    em.opacity = Math.min(1, alpha * 1.35);
    if (sync.state === 'Calmed') {
      em.color.setHex(0xfbbf24);
      em.emissive.setHex(0xf59e0b);
      em.emissiveIntensity = 1.4;
    } else {
      em.color.setHex(0xff1f3d);
      em.emissive.setHex(0xff1133);
      em.emissiveIntensity = sync.state === 'Attack' ? 3.4 : 2.1;
    }
  }
  rig.auraLight.color.setHex(sync.state === 'Calmed' ? 0xf59e0b : 0x9333ea);
  rig.auraLight.intensity = alpha * (sync.state === 'Attack' ? 2.4 : sync.state === 'Calmed' ? 1.5 : 0.9);
}
