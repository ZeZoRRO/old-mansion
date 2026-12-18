import * as THREE from 'three';
import type { PlayerState } from '../shared/protocol.ts';

export interface RemotePlayerAvatar {
  playerId: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headMesh: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  rightArm: THREE.Group;
  carriedIndicator: THREE.Mesh;
  flashlight: THREE.SpotLight;
  flashlightTarget: THREE.Object3D;
  labelSprite: THREE.Sprite;
  walkPhase: number;
}

function createNameTagSprite(name: string, colorHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(9, 10, 15, 0.78)';
  ctx.fillRect(18, 14, 220, 36);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 14, 220, 36);
  ctx.fillStyle = '#E6DFD3';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 16), 128, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.15, 0.28, 1);
  sprite.position.set(0, 2.05, 0);
  return sprite;
}

export function createRemotePlayerAvatar(
  scene: THREE.Scene,
  player: PlayerState
): RemotePlayerAvatar {
  const root = new THREE.Group();
  root.position.set(...player.position);

  const bodyGroup = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(player.color),
    roughness: 0.75,
    metalness: 0.08,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2430, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b396, roughness: 0.7 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.24), jacketMat);
  torso.position.y = 1.08;
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat);
  headMesh.position.y = 1.56;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.31), pantsMat);
  cap.position.set(0, 1.71, -0.02);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.19), pantsMat);
  leftLeg.position.set(-0.11, 0.38, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.19), pantsMat);
  rightLeg.position.set(0.11, 0.38, 0);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), jacketMat);
  leftArm.position.set(-0.3, 1.06, 0);

  const carriedIndicator = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.16, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 })
  );
  carriedIndicator.position.set(-0.32, 0.82, -0.18);
  carriedIndicator.visible = false;

  const rightArm = new THREE.Group();
  rightArm.position.set(0.3, 1.32, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.15), jacketMat);
  rightArmMesh.position.set(0, -0.24, 0);
  const torchBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.035, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0x333842, metalness: 0.7, roughness: 0.4 })
  );
  torchBody.rotation.x = Math.PI / 2;
  torchBody.position.set(0, -0.45, -0.1);
  rightArm.add(rightArmMesh, torchBody);

  const flashlight = new THREE.SpotLight(0xfff1d6, 0, 16, Math.PI / 5.5, 0.5, 1.6);
  flashlight.castShadow = false;
  flashlight.position.set(0, -0.45, -0.22);
  const flashlightTarget = new THREE.Object3D();
  flashlightTarget.position.set(0, -0.45, -4);
  rightArm.add(flashlight, flashlightTarget);
  flashlight.target = flashlightTarget;

  bodyGroup.add(torso, headMesh, cap, leftLeg, rightLeg, leftArm, carriedIndicator, rightArm);
  root.add(bodyGroup);

  const labelSprite = createNameTagSprite(player.name, player.color);
  root.add(labelSprite);

  scene.add(root);

  return {
    playerId: player.id,
    root,
    bodyGroup,
    headMesh,
    leftLeg,
    rightLeg,
    rightArm,
    carriedIndicator,
    flashlight,
    flashlightTarget,
    labelSprite,
    walkPhase: 0,
  };
}

export function updateRemotePlayerAvatar(
  avatar: RemotePlayerAvatar,
  state: PlayerState,
  dt: number
): void {
  avatar.root.visible = state.connected;
  if (!state.connected) return;

  avatar.root.position.x = THREE.MathUtils.damp(avatar.root.position.x, state.position[0], 14, dt);
  avatar.root.position.y = THREE.MathUtils.damp(avatar.root.position.y, state.position[1], 14, dt);
  avatar.root.position.z = THREE.MathUtils.damp(avatar.root.position.z, state.position[2], 14, dt);

  const angleDiff = Math.atan2(
    Math.sin(state.yaw - avatar.root.rotation.y),
    Math.cos(state.yaw - avatar.root.rotation.y)
  );
  avatar.root.rotation.y += angleDiff * Math.min(1, dt * 14);

  if (state.incapacitated) {
    avatar.bodyGroup.rotation.x = THREE.MathUtils.damp(avatar.bodyGroup.rotation.x, -Math.PI / 2.2, 8, dt);
    avatar.bodyGroup.position.y = THREE.MathUtils.damp(avatar.bodyGroup.position.y, 0.25, 8, dt);
    avatar.flashlight.intensity = 0;
    avatar.carriedIndicator.visible = false;
    return;
  }

  avatar.carriedIndicator.visible = state.carriedItem !== null;
  if (state.carriedItem) {
    const colorMap: Record<string, number> = {
      music_box: 0xb45309,
      pokeball: 0xdc2626,
      pikachu_plush: 0xfacc15,
      scarf: 0xbe123c,
      family_photo_item: 0x78350f,
      diary_item: 0x1e3a8a,
      gameboy: 0xe11d48,
      flower_bouquet: 0xf472b6,
      teddy_bear: 0xb07d48,
      clothing: 0x7c74b8,
      hat: 0xef4444,
      lunch_box: 0xf9a8d4,
    };
    (avatar.carriedIndicator.material as THREE.MeshStandardMaterial).color.setHex(
      colorMap[state.carriedItem] ?? 0xd97706
    );
  }

  avatar.bodyGroup.rotation.x = THREE.MathUtils.damp(avatar.bodyGroup.rotation.x, 0, 10, dt);
  const crouchScale = state.stance === 'crouching' ? 0.68 : 1.0;
  avatar.bodyGroup.scale.y = THREE.MathUtils.damp(avatar.bodyGroup.scale.y, crouchScale, 10, dt);
  avatar.bodyGroup.position.y = THREE.MathUtils.damp(avatar.bodyGroup.position.y, 0, 10, dt);

  if (state.speed > 0.25) {
    avatar.walkPhase += dt * state.speed * 2.6;
    const swing = Math.sin(avatar.walkPhase) * 0.48;
    avatar.leftLeg.rotation.x = swing;
    avatar.rightLeg.rotation.x = -swing;
  } else {
    avatar.leftLeg.rotation.x = THREE.MathUtils.damp(avatar.leftLeg.rotation.x, 0, 10, dt);
    avatar.rightLeg.rotation.x = THREE.MathUtils.damp(avatar.rightLeg.rotation.x, 0, 10, dt);
  }

  avatar.rightArm.rotation.x = THREE.MathUtils.damp(
    avatar.rightArm.rotation.x,
    Math.PI / 2 + state.pitch * 0.8,
    14,
    dt
  );
  avatar.flashlight.intensity = state.flashlightOn ? 1.8 : 0;
}

export function disposeRemotePlayerAvatar(scene: THREE.Scene, avatar: RemotePlayerAvatar): void {
  scene.remove(avatar.root);
}
