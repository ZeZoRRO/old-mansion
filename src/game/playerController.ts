import * as THREE from 'three';
import { FLOOR_1_Y, FLOOR_2_Y, getSurfaceAt } from './mansionLayout.ts';
import type { AABB, SurfaceType } from './mansionLayout.ts';
import type { DoorRuntime } from './mansionBuilder.ts';

export interface PlayerMovementOutput {
  position: THREE.Vector3;
  yaw: number;
  pitch: number;
  crouching: boolean;
  speed: number;
  stamina: number;
  steppedSurface: SurfaceType | null;
  isSprinting: boolean;
}

const PLAYER_RADIUS = 0.35;
const STAND_EYE_HEIGHT = 1.62;
const CROUCH_EYE_HEIGHT = 1.02;

export class FirstPersonController {
  public position = new THREE.Vector3(0, 0.25, 14.5);
  public velocity = new THREE.Vector3();
  public yaw = 0;
  public pitch = 0;
  public stamina = 100;
  public crouching = false;
  public eyeHeight = STAND_EYE_HEIGHT;

  private verticalVel = 0;
  private grounded = true;
  private headBobPhase = 0;
  private lastBobSign = 1;
  private targetYaw = 0;
  private targetPitch = 0;
  private swayRoll = 0;
  private keys = new Set<string>();
  private sensitivity = 0.0021;
  private sprintExhausted = false;

  constructor(spawnPos: [number, number, number]) {
    this.position.set(spawnPos[0], spawnPos[1], spawnPos[2]);
  }

  public setSensitivity(sens: number): void {
    this.sensitivity = 0.0008 + sens * 0.0026;
  }

  public handleKeyDown(code: string): void {
    this.keys.add(code);
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
      this.crouching = true;
    }
  }

  public handleKeyUp(code: string): void {
    this.keys.delete(code);
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
      this.crouching = false;
    }
  }

  public clearInputs(): void {
    this.keys.clear();
    this.crouching = false;
  }

  public handleMouseMove(dx: number, dy: number): void {
    this.targetYaw -= dx * this.sensitivity;
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch - dy * this.sensitivity,
      -Math.PI * 0.44,
      Math.PI * 0.44
    );
  }

  public getFloorElevation(x: number, z: number, curY: number): number {
    // Exterior grounds & front porch steps
    if (z > 15.1) {
      if (Math.abs(x) <= 1.8 && z <= 17.5) {
        const t = THREE.MathUtils.clamp((z - 15.1) / 2.4, 0, 1);
        return THREE.MathUtils.lerp(0, -0.6, t);
      }
      return -0.6;
    }
    if (z > 12.0 && Math.abs(x) <= 3.3) {
      return FLOOR_1_Y;
    }
    if (z > 12.0) return -0.6;

    // Inside Mansion Footprint
    // Staircase zone: X in [-10, -4.5], Z in [-3, 3]
    if (x >= -10 && x <= -4.5 && z >= -3 && z <= 3) {
      // West landing
      if (x <= -8.2 && z <= 1.9) {
        return 1.8;
      }
      // Lower flight: Z in [0.1, 1.9], X from -4.6 to -8.2
      if (z >= 0.1 && z <= 1.9 && x > -8.2 && x <= -4.5) {
        const t = THREE.MathUtils.clamp((-4.6 - x) / 3.6, 0, 1);
        return t * 1.8;
      }
      // Upper flight: Z in [-2.6, -0.3], X from -8.2 to -4.5
      if (z >= -2.6 && z <= -0.3 && x > -8.2 && x <= -4.5) {
        const t = THREE.MathUtils.clamp((x - -8.2) / 3.6, 0, 1);
        return 1.8 + t * 1.8;
      }
      // Flat vestibule walkway to 1F Gudang
      return FLOOR_1_Y;
    }

    // Standard 2F vs 1F based on player's current elevation
    if (curY >= 2.65) {
      return FLOOR_2_Y;
    }
    return FLOOR_1_Y;
  }

  private resolveCollisions(
    nx: number,
    ny: number,
    nz: number,
    staticColliders: AABB[],
    doors: Map<string, DoorRuntime>
  ): [number, number] {
    let x = nx;
    let z = nz;
    const playerMinY = ny + 0.28; // allow stepping up stair risers cleanly
    const playerMaxY = ny + (this.crouching ? 1.15 : 1.75);

    const pushOut = (box: AABB) => {
      if (playerMaxY <= box.minY || playerMinY >= box.maxY) return;
      const closestX = Math.max(box.minX, Math.min(x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
        if (distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const overlap = PLAYER_RADIUS - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          // Center inside box: eject along shallowest axis
          const penLeft = Math.abs(x - box.minX);
          const penRight = Math.abs(box.maxX - x);
          const penTop = Math.abs(z - box.minZ);
          const penBot = Math.abs(box.maxZ - z);
          const m = Math.min(penLeft, penRight, penTop, penBot);
          if (m === penLeft) x = box.minX - PLAYER_RADIUS;
          else if (m === penRight) x = box.maxX + PLAYER_RADIUS;
          else if (m === penTop) z = box.minZ - PLAYER_RADIUS;
          else z = box.maxZ + PLAYER_RADIUS;
        }
      }
    };

    for (let pass = 0; pass < 2; pass++) {
      for (const box of staticColliders) {
        pushOut(box);
      }
      for (const door of doors.values()) {
        if (!door.isOpen) {
          pushOut(door.closedBox);
        }
      }
    }

    return [x, z];
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    staticColliders: AABB[],
    doors: Map<string, DoorRuntime>,
    incapacitated: boolean,
    fearLevel: number
  ): PlayerMovementOutput {
    // Smooth angular inertia (prevents jarring snaps)
    this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 26, dt);
    this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 26, dt);

    let forwardInput = 0;
    let strafeInput = 0;
    if (!incapacitated) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeInput += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeInput -= 1;
    }

    const wantsMove = forwardInput !== 0 || strafeInput !== 0;
    const wantsSprint =
      !this.crouching &&
      !incapacitated &&
      wantsMove &&
      forwardInput > 0 &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      !this.sprintExhausted &&
      this.stamina > 2;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
      if (this.stamina <= 0.5) this.sprintExhausted = true;
    } else {
      this.stamina = Math.min(100, this.stamina + (wantsMove ? 10 : 17) * dt);
      if (this.stamina > 24) this.sprintExhausted = false;
    }

    const targetSpeed = incapacitated
      ? 0
      : this.crouching
      ? 1.85
      : wantsSprint
      ? 5.35
      : 3.15;

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    // Forward vector is (-sinY, 0, -cosY), Right vector is (cosY, 0, -sinY)
    let wishX = -sinY * forwardInput + cosY * strafeInput;
    let wishZ = -cosY * forwardInput - sinY * strafeInput;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0.001) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    const accel = wantsMove ? 16 : 12;
    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, wishX * targetSpeed, accel, dt);
    this.velocity.z = THREE.MathUtils.damp(this.velocity.z, wishZ * targetSpeed, accel, dt);

    // Jump (subtle hop)
    if (!incapacitated && this.grounded && this.keys.has('Space') && !this.crouching) {
      this.verticalVel = 4.1;
      this.grounded = false;
    }

    const nextX = this.position.x + this.velocity.x * dt;
    const nextZ = this.position.z + this.velocity.z * dt;
    const [resolvedX, resolvedZ] = this.resolveCollisions(
      nextX,
      this.position.y,
      nextZ,
      staticColliders,
      doors
    );

    this.position.x = resolvedX;
    this.position.z = resolvedZ;

    const floorY = this.getFloorElevation(this.position.x, this.position.z, this.position.y);
    if (!this.grounded) {
      this.verticalVel -= 14.5 * dt;
      this.position.y += this.verticalVel * dt;
      if (this.position.y <= floorY) {
        this.position.y = floorY;
        this.verticalVel = 0;
        this.grounded = true;
      }
    } else {
      // Smooth stair-step follow
      this.position.y = THREE.MathUtils.damp(this.position.y, floorY, 22, dt);
    }

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const targetEye = incapacitated ? 0.55 : this.crouching ? CROUCH_EYE_HEIGHT : STAND_EYE_HEIGHT;
    this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 11, dt);

    // Natural subtle head bob & footstep cadence
    let steppedSurface: SurfaceType | null = null;
    let bobY = 0;
    let bobX = 0;
    if (horizSpeed > 0.35 && this.grounded) {
      const freq = wantsSprint ? 11.8 : this.crouching ? 5.6 : 7.8;
      this.headBobPhase += dt * freq;
      const ampY = wantsSprint ? 0.048 : this.crouching ? 0.018 : 0.028;
      const ampX = wantsSprint ? 0.026 : 0.014;
      bobY = Math.sin(this.headBobPhase) * ampY;
      bobX = Math.cos(this.headBobPhase * 0.5) * ampX;
      const sign = Math.sin(this.headBobPhase) >= 0 ? 1 : -1;
      if (sign === -1 && this.lastBobSign === 1) {
        steppedSurface = getSurfaceAt(this.position.x, this.position.y, this.position.z);
      }
      this.lastBobSign = sign;
    } else {
      this.headBobPhase = 0;
    }

    // Subtle camera strafe roll inertia + high-fear micro-tremor
    const targetRoll = -strafeInput * 0.012;
    this.swayRoll = THREE.MathUtils.damp(this.swayRoll, targetRoll, 10, dt);
    const fearShake = fearLevel > 65 ? ((fearLevel - 65) / 35) * 0.005 : 0;
    const shakeX = fearShake > 0 ? (Math.random() - 0.5) * fearShake : 0;
    const shakeY = fearShake > 0 ? (Math.random() - 0.5) * fearShake : 0;

    camera.position.set(
      this.position.x + Math.cos(this.yaw) * bobX + shakeX,
      this.position.y + this.eyeHeight + bobY + shakeY,
      this.position.z - Math.sin(this.yaw) * bobX
    );
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw;
    camera.rotation.x = this.pitch;
    camera.rotation.z = this.swayRoll;

    return {
      position: this.position,
      yaw: this.yaw,
      pitch: this.pitch,
      crouching: this.crouching,
      speed: horizSpeed,
      stamina: this.stamina,
      steppedSurface,
      isSprinting: wantsSprint,
    };
  }
}
