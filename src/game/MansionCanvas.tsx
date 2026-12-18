import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  BanetteSyncState,
  CandidateItemId,
  CarryableItemId,
  EquipmentId,
  ParanormalEventPayload,
  PlayerState,
  RoomSnapshot,
} from '../shared/protocol.ts';
import { createMansionMaterials } from './textures.ts';
import { buildOldMansion, createCandidateItemVisual } from './mansionBuilder.ts';
import type { InteractableTarget } from './mansionBuilder.ts';
import { FirstPersonController } from './playerController.ts';
import { HorrorAudioEngine } from './audioEngine.ts';
import { BanetteAIDirector, createBanetteModel, updateBanetteVisualRig } from './banetteAI.ts';
import {
  createRemotePlayerAvatar,
  disposeRemotePlayerAvatar,
  updateRemotePlayerAvatar,
} from './remotePlayers.ts';
import type { RemotePlayerAvatar } from './remotePlayers.ts';
import { getRoomAtPosition } from './mansionLayout.ts';
import {
  CANDIDATE_ITEMS,
  CLUE_DEFINITIONS,
  getCandidateItemLabel,
  ROOM_LABELS,
  SECRET_PHONE_NOTE,
  SPIRIT_BOX_RESPONSES,
  UV_MARK_DEFINITIONS,
} from './storyData.ts';

export interface HudLiveStats {
  health: number;
  stamina: number;
  fear: number;
  sanity: number;
  battery: number;
  flashlightOn: boolean;
  uvOn: boolean;
  activeTool: EquipmentId;
  carriedItem: CarryableItemId;
  emfLevel: number;
  currentRoomLabel: string;
  interactPrompt: string | null;
  pointerLocked: boolean;
  banetteAlert: string | null;
  incapacitated: boolean;
  spiritReply: string | null;
  reunionActive: boolean;
  musicBoxActivated: boolean;
  phoneSecretFound: boolean;
  cluesFound: number;
}

export interface GameSettings {
  graphics: 'low' | 'medium' | 'high';
  sensitivity: number;
  volume: number;
  muted: boolean;
}

interface MansionCanvasProps {
  mode: 'title' | 'lobby' | 'playing' | 'ended';
  isPaused: boolean;
  snapshot: RoomSnapshot;
  selfId: string;
  settings: GameSettings;
  audioEngine: HorrorAudioEngine;
  activeTool: EquipmentId;
  onSelectTool: (tool: EquipmentId) => void;
  onHudUpdate: (stats: HudLiveStats) => void;
  onInspectClue: (clueId: string) => void;
  onInspectItem: (itemId: CandidateItemId) => void;
  onToast: (msg: string) => void;
  onAction: {
    toggleDoor: (doorId: string) => void;
    toggleLight: (roomId: string) => void;
    collectClue: (clueId: string) => void;
    collectKey: (keyId: string) => void;
    revealUv: (markId: string) => void;
    addPhoto: (subject: string, room: string, caption: string) => void;
    addAudio: (title: string, room: string, transcript: string) => void;
    spiritResponse: (responseId: string) => void;
    openChest: () => void;
    pickupItem: (itemId: CandidateItemId) => void;
    dropItem: (position: [number, number, number]) => void;
    inspectItem: (itemId: CandidateItemId) => void;
    placeOnTable: () => void;
    activateTableItem: () => void;
    discoverPhoneSecret: () => void;
    callOwner: () => void;
    revivePlayer: (targetPlayerId: string) => void;
    propMove: (propId: string, pos: [number, number, number]) => void;
    triggerEnding: (ending: 'bad' | 'good') => void;
    syncTransform: (
      data: Omit<PlayerState, 'id' | 'name' | 'color' | 'ready' | 'connected' | 'isHost'>
    ) => void;
    syncBanette: (banette: BanetteSyncState) => void;
    emitParanormalEvent: (ev: ParanormalEventPayload) => void;
    damagePlayer: (playerId: string, amount: number) => void;
  };
  incomingEventRef: React.MutableRefObject<ParanormalEventPayload | null>;
}

function getCarryableLabel(item: CarryableItemId): string {
  return getCandidateItemLabel(item);
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function MansionCanvas({
  mode,
  isPaused,
  snapshot,
  selfId,
  settings,
  audioEngine,
  activeTool,
  onSelectTool,
  onHudUpdate,
  onInspectClue,
  onInspectItem,
  onToast,
  onAction,
  incomingEventRef,
}: MansionCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    mode,
    isPaused,
    snapshot,
    selfId,
    settings,
    activeTool,
    onSelectTool,
    onHudUpdate,
    onInspectClue,
    onInspectItem,
    onToast,
    onAction,
  });
  propsRef.current = {
    mode,
    isPaused,
    snapshot,
    selfId,
    settings,
    activeTool,
    onSelectTool,
    onHudUpdate,
    onInspectClue,
    onInspectItem,
    onToast,
    onAction,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && propsRef.current.settings.graphics !== 'low',
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio, propsRef.current.settings.graphics === 'high' ? 2 : 1.5)
    );
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl && propsRef.current.settings.graphics !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0f);
    scene.fog = new THREE.FogExp2(0x090a0f, 0.044);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      70,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.08,
      95
    );
    scene.add(camera);

    const hemiLight = new THREE.HemisphereLight(0x4b6396, 0x161210, 0.42);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0x9ab4e8, 0.68);
    moonLight.position.set(16, 26, 22);
    moonLight.castShadow = !isSoftwareGl && propsRef.current.settings.graphics !== 'low';
    moonLight.shadow.mapSize.set(
      propsRef.current.settings.graphics === 'high' ? 1024 : 512,
      propsRef.current.settings.graphics === 'high' ? 1024 : 512
    );
    moonLight.shadow.camera.left = -18;
    moonLight.shadow.camera.right = 18;
    moonLight.shadow.camera.top = 18;
    moonLight.shadow.camera.bottom = -18;
    moonLight.shadow.bias = -0.0005;
    moonLight.shadow.normalBias = 0.02;
    scene.add(moonLight);

    const materials = createMansionMaterials(renderer);
    const mansion = buildOldMansion(
      scene,
      materials,
      propsRef.current.settings.graphics,
      isSoftwareGl,
      renderer.capabilities.getMaxAnisotropy()
    );
    const banetteRig = createBanetteModel(scene);
    const banetteDirector = new BanetteAIDirector(propsRef.current.snapshot.banette);

    const flashlight = new THREE.SpotLight(0xfff1d6, 3.4, 21, Math.PI / 5.4, 0.48, 1.35);
    flashlight.position.set(0.18, -0.14, -0.1);
    const flashTarget = new THREE.Object3D();
    flashTarget.position.set(0, -0.06, -6);
    camera.add(flashlight, flashTarget);
    flashlight.target = flashTarget;

    const uvLight = new THREE.SpotLight(0xa855f7, 0, 9.5, Math.PI / 4.8, 0.55, 1.4);
    uvLight.position.set(0.16, -0.14, -0.1);
    camera.add(uvLight);
    uvLight.target = flashTarget;

    const cameraFlashLight = new THREE.PointLight(0xffffff, 0, 14, 1.5);
    cameraFlashLight.position.set(0, 0, -0.2);
    camera.add(cameraFlashLight);

    // 3D Held Equipment Viewmodel (lower-right)
    const toolGroup = new THREE.Group();
    toolGroup.position.set(0.24, -0.22, -0.38);
    camera.add(toolGroup);

    const toolBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x262a36, roughness: 0.45, metalness: 0.6 })
    );
    const emfLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const emfLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.01), emfLedMat);
    emfLed.position.set(0, 0.03, 0.028);
    toolGroup.add(toolBody, emfLed);

    // 3D Held Carryable Item Viewmodel (lower-left) for all 12 items
    const carryGroup = new THREE.Group();
    carryGroup.position.set(-0.22, -0.22, -0.38);
    carryGroup.visible = false;
    camera.add(carryGroup);

    const carriedModels = new Map<CandidateItemId, THREE.Group>();
    for (const itemDef of CANDIDATE_ITEMS) {
      const built = createCandidateItemVisual(itemDef.id, materials);
      built.group.scale.setScalar(0.5);
      built.group.visible = false;
      carryGroup.add(built.group);
      carriedModels.set(itemDef.id, built.group);
    }

    const controller = new FirstPersonController([0, 0.25, 14.5]);
    const remoteAvatars = new Map<string, RemotePlayerAvatar>();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let flashlightOn = true;
    let uvOn = false;
    let battery = 100;
    let fear = 6;
    let health = 100;
    let cameraFlashTimer = 0;
    let spiritCooldown = 0;
    let recorderCooldown = 0;
    let emfTimer = 0;
    let lastDisturbanceTime = -99;
    let lastDisturbancePos = new THREE.Vector3(0, 0, 0);
    let spiritReplyText: string | null = null;
    let spiritReplyTimer = 0;
    let netSyncTimer = 0;
    let hudSyncTimer = 0;
    let lastMode = propsRef.current.mode;
    let pointerLocked = false;
    let reunionTime = 0;

    const raycaster = new THREE.Raycaster();
    const _center = new THREE.Vector2(0, 0);
    const _forward = new THREE.Vector3();
    const _up = new THREE.Vector3(0, 1, 0);
    const _camGoal = new THREE.Vector3();
    const _lookGoal = new THREE.Vector3(-3.6, 4.55, 8.4);

    const getActiveInteractable = (): {
      target: InteractableTarget | null;
      reviveTargetId: string | null;
      prompt: string | null;
    } => {
      const snap = propsRef.current.snapshot;
      const ps = snap.world.puzzleState;
      if (ps.reunionActive) {
        return { target: null, reviveTargetId: null, prompt: null };
      }

      const selfPlayer = snap.players[propsRef.current.selfId];

      for (const p of Object.values(snap.players)) {
        if (p.id === propsRef.current.selfId || !p.connected || !p.incapacitated) continue;
        const d = Math.hypot(
          p.position[0] - controller.position.x,
          p.position[1] - controller.position.y,
          p.position[2] - controller.position.z
        );
        if (d < 2.2) {
          return {
            target: null,
            reviveTargetId: p.id,
            prompt: `[ E ] Revive ${p.name}`,
          };
        }
      }

      raycaster.setFromCamera(_center, camera);
      let best: InteractableTarget | null = null;
      let bestDist = 2.75;

      for (const item of mansion.interactables) {
        if (item.kind === 'clue' && snap.world.collectedClues.includes(item.refId)) continue;
        if (item.kind === 'key' && snap.world.collectedKeys.includes(item.refId)) continue;
        if (item.kind === 'chest' && ps.chestOpened) continue;
        if (item.kind === 'pickup_item') {
          const itemId = item.refId as CandidateItemId;
          const itemState = ps.worldItems?.[itemId];
          if (!itemState) continue;
          if (itemId === 'music_box' && !ps.chestOpened) continue;
          if (
            itemState.location !== 'world' &&
            !(itemId === 'music_box' && itemState.location === 'chest' && ps.chestOpened)
          ) {
            continue;
          }
        }
        if (item.kind === 'telephone' && ps.ownerCalled) continue;

        const dist = camera.position.distanceTo(item.worldPos);
        if (dist > 2.75) continue;
        const dirTo = item.worldPos.clone().sub(camera.position).normalize();
        const dot = raycaster.ray.direction.dot(dirTo);
        if (dot > 0.85 && dist < bestDist) {
          bestDist = dist;
          best = item;
        }
      }

      if (!best) return { target: null, reviveTargetId: null, prompt: null };

      if (best.kind === 'door') {
        const doorState = snap.world.doors[best.refId];
        if (doorState?.isLocked) {
          const hasKey = doorState.requiredKeyId
            ? snap.world.collectedKeys.includes(doorState.requiredKeyId)
            : false;
          return {
            target: best,
            reviveTargetId: null,
            prompt: hasKey ? `[ E ] Unlock ${best.label}` : `[ E ] Locked (Requires Key)`,
          };
        }
        return {
          target: best,
          reviveTargetId: null,
          prompt: doorState?.isOpen ? `[ E ] Close ${best.label}` : `[ E ] Open ${best.label}`,
        };
      }

      if (best.kind === 'chest') {
        const hasChestKey = snap.world.collectedKeys.includes('key_chest');
        return {
          target: best,
          reviveTargetId: null,
          prompt: hasChestKey
            ? '[ E ] Unlock Antique Chest'
            : '[ E ] Locked Chest (Needs Antique Brass Chest Key)',
        };
      }

      if (best.kind === 'pickup_item') {
        return {
          target: best,
          reviveTargetId: null,
          prompt: `[ E ] Pick Up ${best.label} · [ I ] Inspect`,
        };
      }

      if (best.kind === 'lounge_table') {
        const carried = selfPlayer?.carriedItem ?? null;
        if (carried) {
          return {
            target: best,
            reviveTargetId: null,
            prompt: `[ E ] Place ${getCarryableLabel(carried)} on Lounge Table`,
          };
        }
        if (ps.loungeTableItem && !ps.musicBoxActivated) {
          return {
            target: best,
            reviveTargetId: null,
            prompt: `[ E ] Activate ${getCarryableLabel(ps.loungeTableItem)} · [ I ] Inspect`,
          };
        }
        if (ps.musicBoxActivated) {
          return {
            target: best,
            reviveTargetId: null,
            prompt: ps.phoneSecretFound
              ? '[ E ] Complete Investigation (Good End) · Or Use Telephone for True End'
              : '[ E ] Complete Investigation (Good End)',
          };
        }
        return {
          target: best,
          reviveTargetId: null,
          prompt: '[ E ] Lounge Small Table (Place Keepsake Here)',
        };
      }

      if (best.kind === 'telephone') {
        if (!ps.musicBoxActivated) {
          return {
            target: best,
            reviveTargetId: null,
            prompt: '[ E ] Vintage Telephone (Calm Banette First)',
          };
        }
        if (!ps.phoneSecretFound) {
          return {
            target: best,
            reviveTargetId: null,
            prompt: '[ E ] Vintage Telephone (No Phone Number)',
          };
        }
        return {
          target: best,
          reviveTargetId: null,
          prompt: `[ E ] Call Original Owner (${SECRET_PHONE_NOTE.phoneNumber})`,
        };
      }

      if (best.kind === 'extract_van') {
        return {
          target: best,
          reviveTargetId: null,
          prompt: ps.musicBoxActivated
            ? '[ E ] Complete Investigation at Van (Good End)'
            : '[ E ] Flee to Field Van (Bad End — Abort)',
        };
      }

      return { target: best, reviveTargetId: null, prompt: `[ E ] ${best.label}` };
    };

    const handleInteract = () => {
      const p = propsRef.current;
      if (p.mode !== 'playing' || p.isPaused) return;
      if (p.snapshot.world.puzzleState.reunionActive) return;

      const selfPlayer = p.snapshot.players[p.selfId];
      if (selfPlayer?.incapacitated) return;

      const { target, reviveTargetId } = getActiveInteractable();
      if (reviveTargetId) {
        p.onAction.revivePlayer(reviveTargetId);
        audioEngine.playPickupChime();
        p.onToast('Teammate revived!');
        return;
      }
      if (!target) return;

      const ps = p.snapshot.world.puzzleState;

      if (target.kind === 'door') {
        const doorState = p.snapshot.world.doors[target.refId];
        const lockedWithoutKey =
          doorState?.isLocked &&
          !(doorState.requiredKeyId && p.snapshot.world.collectedKeys.includes(doorState.requiredKeyId));
        audioEngine.playDoorCreak(
          [target.worldPos.x, target.worldPos.y, target.worldPos.z],
          !doorState?.isOpen,
          Boolean(lockedWithoutKey)
        );
        if (lockedWithoutKey) {
          p.onToast('Door is locked. Search the mansion for its key.');
        }
        p.onAction.toggleDoor(target.refId);
      } else if (target.kind === 'light_switch') {
        p.onAction.toggleLight(target.refId);
        audioEngine.playPickupChime();
      } else if (target.kind === 'clue') {
        p.onAction.collectClue(target.refId);
        audioEngine.playPickupChime();
        p.onInspectClue(target.refId);
      } else if (target.kind === 'key') {
        p.onAction.collectKey(target.refId);
        audioEngine.playPickupChime();
      } else if (target.kind === 'chest') {
        if (!p.snapshot.world.collectedKeys.includes('key_chest')) {
          audioEngine.playDoorCreak(
            [target.worldPos.x, target.worldPos.y, target.worldPos.z],
            false,
            true
          );
        } else {
          audioEngine.playDoorCreak(
            [target.worldPos.x, target.worldPos.y, target.worldPos.z],
            true,
            false
          );
        }
        p.onAction.openChest();
      } else if (target.kind === 'pickup_item') {
        p.onAction.pickupItem(target.refId as CandidateItemId);
        audioEngine.playPickupChime();
      } else if (target.kind === 'lounge_table') {
        if (selfPlayer?.carriedItem) {
          p.onAction.placeOnTable();
          audioEngine.playPickupChime();
        } else if (ps.loungeTableItem && !ps.musicBoxActivated) {
          const placed = ps.loungeTableItem;
          p.onAction.activateTableItem();
          if (p.snapshot.roomCode === 'SOLO') {
            if (placed === 'music_box') {
              audioEngine.playMusicBoxLullaby([-4.2, 4.2, 8.3]);
            } else {
              audioEngine.playPositionalEvent('flicker', [-4.2, 6.2, 8.3]);
              audioEngine.playPositionalEvent('angry_roar', [-4.2, 4.8, 7.5]);
            }
          }
        } else if (ps.musicBoxActivated) {
          p.onAction.triggerEnding('good');
        } else {
          p.onToast('Bring Banette’s favorite keepsake here and place it on the table.');
        }
      } else if (target.kind === 'phone_secret') {
        p.onAction.discoverPhoneSecret();
        p.onInspectClue('secret_phone_note');
        audioEngine.playPickupChime();
      } else if (target.kind === 'telephone') {
        if (!ps.musicBoxActivated) {
          p.onToast('Banette is still hostile. Calm it with the music box in the Lounge first.');
        } else if (!ps.phoneSecretFound) {
          p.onToast('You need the original owner’s phone number. Search the Mansion carefully.');
        } else if (!ps.ownerCalled) {
          p.onAction.callOwner();
          audioEngine.playPhoneCallReunion();
        }
      } else if (target.kind === 'extract_van') {
        p.onAction.triggerEnding(ps.musicBoxActivated ? 'good' : 'bad');
      }
    };

    const handleInspectCurrentOrTarget = () => {
      const p = propsRef.current;
      if (p.mode !== 'playing' || p.isPaused) return;
      const ps = p.snapshot.world.puzzleState;
      if (ps.reunionActive) return;

      const { target } = getActiveInteractable();
      if (target?.kind === 'clue') {
        p.onAction.collectClue(target.refId);
        p.onInspectClue(target.refId);
        audioEngine.playPickupChime();
        return;
      }
      if (target?.kind === 'phone_secret') {
        p.onAction.discoverPhoneSecret();
        p.onInspectClue('secret_phone_note');
        audioEngine.playPickupChime();
        return;
      }
      if (target?.kind === 'pickup_item') {
        const itemId = target.refId as CandidateItemId;
        p.onAction.inspectItem(itemId);
        p.onInspectItem(itemId);
        audioEngine.playPickupChime();
        return;
      }
      if (target?.kind === 'lounge_table' && ps.loungeTableItem) {
        p.onAction.inspectItem(ps.loungeTableItem);
        p.onInspectItem(ps.loungeTableItem);
        audioEngine.playPickupChime();
        return;
      }

      const selfPlayer = p.snapshot.players[p.selfId];
      if (selfPlayer?.carriedItem) {
        p.onAction.inspectItem(selfPlayer.carriedItem);
        p.onInspectItem(selfPlayer.carriedItem);
        audioEngine.playPickupChime();
      }
    };

    const handleDropCarriedItem = () => {
      const p = propsRef.current;
      if (p.mode !== 'playing' || p.isPaused) return;
      if (p.snapshot.world.puzzleState.reunionActive) return;
      const selfPlayer = p.snapshot.players[p.selfId];
      if (!selfPlayer?.carriedItem || selfPlayer.incapacitated) return;
      camera.getWorldDirection(_forward);
      const dropX = controller.position.x + _forward.x * 0.65;
      const dropZ = controller.position.z + _forward.z * 0.65;
      const floorY = controller.position.y >= 2.8 ? 3.63 : 0.03;
      p.onAction.dropItem([dropX, floorY, dropZ]);
      audioEngine.playPickupChime();
    };

    const handleUseActiveEquipment = () => {
      const p = propsRef.current;
      if (p.mode !== 'playing' || p.isPaused) return;
      if (p.snapshot.world.puzzleState.reunionActive) return;
      const tool = p.activeTool;
      const room = getRoomAtPosition(
        controller.position.x,
        controller.position.y,
        controller.position.z
      );
      const roomLabel = room?.label ?? 'Mansion Grounds';

      if (tool === 'flashlight') {
        flashlightOn = !flashlightOn;
        if (flashlightOn) uvOn = false;
      } else if (tool === 'uv') {
        uvOn = !uvOn;
        if (uvOn) flashlightOn = false;
      } else if (tool === 'camera') {
        if (cameraFlashTimer > 0) return;
        cameraFlashTimer = 0.5;
        cameraFlashLight.intensity = 6.5;
        audioEngine.playCameraShutter();

        const bPos = new THREE.Vector3(...p.snapshot.banette.position);
        const distB = camera.position.distanceTo(bPos);
        const dirB = bPos.clone().sub(camera.position).normalize();
        raycaster.setFromCamera(_center, camera);
        if (
          p.snapshot.banette.visibilityAlpha > 0.2 &&
          distB < 10 &&
          raycaster.ray.direction.dot(dirB) > 0.72
        ) {
          p.onAction.addPhoto(
            'Banette Manifestation',
            roomLabel,
            'Captured a clear silhouette of the zipper-mouthed doll Pokémon.'
          );
          return;
        }

        for (const uv of UV_MARK_DEFINITIONS) {
          const uPos = new THREE.Vector3(...uv.position);
          if (
            camera.position.distanceTo(uPos) < 5.2 &&
            raycaster.ray.direction.dot(uPos.clone().sub(camera.position).normalize()) > 0.72
          ) {
            p.onAction.addPhoto(uv.label, uv.roomLabel, uv.message);
            return;
          }
        }

        p.onToast('Snapshot taken (no paranormal anomaly detected in frame).');
      } else if (tool === 'spiritbox') {
        if (spiritCooldown > 0) return;
        spiritCooldown = 2.0;
        const bPos = new THREE.Vector3(...p.snapshot.banette.position);
        const nearBanette =
          camera.position.distanceTo(bPos) < 9.5 || p.snapshot.banette.state !== 'Dormant';
        const roomLightOn = room ? p.snapshot.world.lights[room.id]?.isOn : false;
        const success = nearBanette && !roomLightOn;
        audioEngine.playSpiritBoxSweep(success);
        if (success) {
          const uncollected =
            SPIRIT_BOX_RESPONSES.find((r) => !p.snapshot.world.spiritResponses.includes(r.id)) ??
            SPIRIT_BOX_RESPONSES[Math.floor(Math.random() * SPIRIT_BOX_RESPONSES.length)];
          spiritReplyText = `${uncollected.question} → ${uncollected.answer}`;
          spiritReplyTimer = 5.0;
          p.onAction.spiritResponse(uncollected.id);
        } else {
          spiritReplyText = '...static hiss... (Try in a dark room closer to paranormal activity)';
          spiritReplyTimer = 3.0;
        }
      } else if (tool === 'recorder') {
        if (recorderCooldown > 0) return;
        recorderCooldown = 2.5;
        const recentEvent = performance.now() / 1000 - lastDisturbanceTime < 14;
        const bDist = camera.position.distanceTo(
          new THREE.Vector3(...p.snapshot.banette.position)
        );
        if (recentEvent || bDist < 10) {
          const idx = p.snapshot.world.audioLogs.length;
          const transcripts = [
            'EVP Capture: Faint music box notes followed by a trembling voice: "Why did you leave me?"',
            'EVP Capture: Rapid scratching near the upstairs closet and a low zipper rasp.',
            'EVP Capture: Soft footsteps pacing around the Lounge table, waiting for a familiar song.',
          ];
          p.onAction.addAudio(
            `Paranormal EVP #${idx + 1}`,
            roomLabel,
            transcripts[idx % transcripts.length]
          );
          audioEngine.playPickupChime();
        } else {
          p.onToast('Ghost Recorder: Only faint wind static detected right now.');
        }
      } else if (tool === 'emf') {
        p.onToast('EMF Detector is active — watch the LED readout and listen for spikes.');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const p = propsRef.current;
      if (p.mode !== 'playing' || p.isPaused) return;
      controller.handleKeyDown(e.code);

      if (e.code === 'KeyF') {
        flashlightOn = !flashlightOn;
        if (flashlightOn) uvOn = false;
      } else if (e.code === 'KeyE') {
        handleInteract();
      } else if (e.code === 'KeyI') {
        handleInspectCurrentOrTarget();
      } else if (e.code === 'KeyQ') {
        handleDropCarriedItem();
      } else if (e.code === 'KeyG') {
        handleUseActiveEquipment();
      } else if (e.code === 'Digit1') p.onSelectTool('flashlight');
      else if (e.code === 'Digit2') p.onSelectTool('emf');
      else if (e.code === 'Digit3') p.onSelectTool('uv');
      else if (e.code === 'Digit4') p.onSelectTool('spiritbox');
      else if (e.code === 'Digit5') p.onSelectTool('recorder');
      else if (e.code === 'Digit6') p.onSelectTool('camera');
      else if (e.code === 'Digit7') p.onSelectTool('hand');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      controller.handleKeyUp(e.code);
    };

    const onBlur = () => {
      controller.clearInputs();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (
        document.pointerLockElement === renderer.domElement &&
        propsRef.current.mode === 'playing' &&
        !propsRef.current.isPaused &&
        !propsRef.current.snapshot.world.puzzleState.reunionActive
      ) {
        controller.handleMouseMove(e.movementX, e.movementY);
      }
    };

    const onCanvasClick = () => {
      audioEngine.init();
      const p = propsRef.current;
      if (p.mode !== 'playing' || p.isPaused || p.snapshot.world.puzzleState.reunionActive) return;
      if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock?.();
      } else {
        handleUseActiveEquipment();
      }
    };

    const onPointerLockChange = () => {
      pointerLocked = document.pointerLockElement === renderer.domElement;
    };

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('click', onCanvasClick);

    const clock = new THREE.Clock();
    let frameId = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = clock.getElapsedTime();
      const p = propsRef.current;
      const ps = p.snapshot.world.puzzleState;

      audioEngine.setVolume(p.settings.volume);
      audioEngine.setMuted(p.settings.muted);
      controller.setSensitivity(p.settings.sensitivity);

      mansion.tvScreenMat.emissiveIntensity = 0.25 + Math.random() * 0.45;
      mansion.chandelierGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.025;
      mansion.dustParticles.rotation.y = elapsed * 0.015;

      if (p.mode === 'playing' && lastMode !== 'playing') {
        const selfP = p.snapshot.players[p.selfId];
        if (selfP) {
          controller.position.set(...selfP.position);
          health = selfP.health;
          fear = selfP.fear;
          battery = 100;
          reunionTime = 0;
        }
      }
      lastMode = p.mode;

      if (
        (p.isPaused || p.mode !== 'playing' || ps.reunionActive) &&
        document.pointerLockElement === renderer.domElement
      ) {
        document.exitPointerLock?.();
      }

      // Sync Doors
      for (const [doorId, doorRuntime] of mansion.doors.entries()) {
        const netDoor = p.snapshot.world.doors[doorId];
        if (netDoor) {
          doorRuntime.isOpen = netDoor.isOpen;
          doorRuntime.isLocked = netDoor.isLocked;
          doorRuntime.targetAngle = netDoor.isOpen
            ? doorRuntime.spec.swingDir * Math.PI * 0.52
            : 0;
        }
        doorRuntime.currentAngle = THREE.MathUtils.damp(
          doorRuntime.currentAngle,
          doorRuntime.targetAngle,
          10,
          dt
        );
        doorRuntime.pivot.rotation.y = doorRuntime.currentAngle;
      }

      // Sync Room Lights & Warm Calm Glow in Lounge during musicBox / reunion
      for (const [roomId, lightRt] of mansion.roomLights.entries()) {
        const netLight = p.snapshot.world.lights[roomId];
        if (netLight) {
          lightRt.isOn = netLight.isOn;
          lightRt.flickering = netLight.flickering;
        }
        const banetteNear =
          Math.hypot(
            p.snapshot.banette.position[0] - lightRt.pointLight.position.x,
            p.snapshot.banette.position[2] - lightRt.pointLight.position.z
          ) < 6.5 &&
          p.snapshot.banette.state !== 'Dormant' &&
          p.snapshot.banette.state !== 'Calmed';
        const isFlickering = !ps.musicBoxActivated && (lightRt.flickering || banetteNear);
        let mult = lightRt.isOn ? 1 : 0;
        if (roomId === 'ruang_santai' && ps.musicBoxActivated) {
          mult = Math.max(mult, 0.85);
        } else if (lightRt.isOn && isFlickering) {
          mult = Math.sin(elapsed * 29 + roomId.length) > -0.35 ? 0.95 : 0.12;
        }
        lightRt.pointLight.intensity = lightRt.baseIntensity * mult;
        (lightRt.bulbMesh.material as THREE.MeshBasicMaterial).color.setHex(
          mult > 0.4 ? 0xffdf9e : 0x262933
        );
      }

      // Sync Clues, Keys, Chest, Music Box, Decoys, Lounge Table Props
      for (const [cid, mesh] of mansion.clueMeshes.entries()) {
        mesh.visible = !p.snapshot.world.collectedClues.includes(cid);
      }
      for (const [kid, mesh] of mansion.keyMeshes.entries()) {
        mesh.visible = !p.snapshot.world.collectedKeys.includes(kid);
      }

      mansion.chestLidPivot.rotation.x = THREE.MathUtils.damp(
        mansion.chestLidPivot.rotation.x,
        ps.chestOpened ? -Math.PI * 0.58 : 0,
        8,
        dt
      );

      // Sync all 12 candidate 3D meshes & interactables
      for (const itemDef of CANDIDATE_ITEMS) {
        const mesh = mansion.itemMeshes.get(itemDef.id);
        const inter = mansion.itemInteractables.get(itemDef.id);
        const st = ps.worldItems?.[itemDef.id];
        if (!mesh || !inter) continue;

        if (!st) {
          mesh.visible = false;
          continue;
        }

        if (st.location === 'table' || ps.loungeTableItem === itemDef.id) {
          mesh.visible = true;
          mesh.position.set(-4.2, 4.09, 8.3);
        } else if (st.location === 'chest') {
          mesh.visible = ps.chestOpened;
          mesh.position.set(st.position[0], st.position[1], st.position[2]);
          inter.worldPos.set(st.position[0], st.position[1] + 0.12, st.position[2]);
        } else if (st.location === 'world') {
          mesh.visible = true;
          mesh.position.set(st.position[0], st.position[1], st.position[2]);
          inter.worldPos.set(st.position[0], st.position[1] + 0.12, st.position[2]);
        } else {
          mesh.visible = false;
        }
      }

      // Animate the Music Box mechanism when placed and activated on the Lounge table
      const musicBoxOnTable = ps.loungeTableItem === 'music_box';
      const targetLidAngle = musicBoxOnTable && ps.musicBoxActivated ? -Math.PI * 0.62 : -0.45;
      mansion.musicBoxParts.lidPivot.rotation.x = THREE.MathUtils.damp(
        mansion.musicBoxParts.lidPivot.rotation.x,
        targetLidAngle,
        6,
        dt
      );
      if (musicBoxOnTable && ps.musicBoxActivated) {
        mansion.musicBoxParts.ballerina.rotation.y += dt * 2.1;
        mansion.musicBoxParts.cylinder.rotation.x += dt * 3.2;
        mansion.musicBoxParts.crankPivot.rotation.z -= dt * 3.0;
      }

      for (const [propId, pos] of Object.entries(ps.movedProps)) {
        const m = mansion.movableProps.get(propId);
        if (m) {
          m.position.x = THREE.MathUtils.damp(m.position.x, pos[0], 8, dt);
          m.position.y = THREE.MathUtils.damp(m.position.y, pos[1], 8, dt);
          m.position.z = THREE.MathUtils.damp(m.position.z, pos[2], 8, dt);
        }
      }

      if (incomingEventRef.current) {
        const ev = incomingEventRef.current;
        incomingEventRef.current = null;
        lastDisturbanceTime = elapsed;
        lastDisturbancePos.set(...ev.position);
        audioEngine.playPositionalEvent(ev.kind, ev.position);
      }

      if (p.mode === 'title' || p.mode === 'lobby') {
        const angle = Math.sin(elapsed * 0.18) * 0.42;
        camera.position.set(Math.sin(angle) * 9.5, 3.6 + Math.sin(elapsed * 0.25) * 0.35, 22.5);
        camera.lookAt(0, 2.2, 10.5);
        flashlight.intensity = 0;
        uvLight.intensity = 0;
        toolGroup.visible = false;
        carryGroup.visible = false;
        mansion.ownerRig.root.visible = false;
      } else {
        const selfP = p.snapshot.players[p.selfId];
        if (selfP) {
          health = selfP.health;
        }
        const incapacitated = Boolean(selfP?.incapacitated);
        const carried = selfP?.carriedItem ?? null;

        // Held Carryable Viewmodel
        carryGroup.visible = !ps.reunionActive && carried !== null && !incapacitated;
        for (const [itemId, model] of carriedModels.entries()) {
          model.visible = carried === itemId;
        }
        carryGroup.position.y = -0.22 + Math.sin(elapsed * 2.2) * 0.008;

        // Emotional True Ending Reunion Cinematic
        if (ps.reunionActive) {
          reunionTime += dt;
          mansion.ownerRig.root.visible = true;
          const walkProg = Math.min(1, reunionTime / 4.5);
          const ox = THREE.MathUtils.lerp(-0.5, -3.25, walkProg);
          const oz = THREE.MathUtils.lerp(3.3, 8.2, walkProg);
          mansion.ownerRig.root.position.set(ox, 3.6, oz);

          if (walkProg < 1) {
            mansion.ownerRig.root.rotation.y = Math.atan2(-3.25 - -0.5, 8.2 - 3.3);
            const swing = Math.sin(reunionTime * 7.0) * 0.45;
            mansion.ownerRig.leftLeg.rotation.x = swing;
            mansion.ownerRig.rightLeg.rotation.x = -swing;
            mansion.ownerRig.leftArm.rotation.x = -swing * 0.6;
            mansion.ownerRig.rightArm.rotation.x = swing * 0.6;
          } else {
            // Turn gently toward Banette at [-3.7, 4.75, 8.6] and hold out arms
            mansion.ownerRig.root.rotation.y = Math.atan2(-3.7 - ox, 8.6 - oz);
            mansion.ownerRig.leftLeg.rotation.x = THREE.MathUtils.damp(
              mansion.ownerRig.leftLeg.rotation.x,
              0,
              8,
              dt
            );
            mansion.ownerRig.rightLeg.rotation.x = THREE.MathUtils.damp(
              mansion.ownerRig.rightLeg.rotation.x,
              0,
              8,
              dt
            );
            const embrace = -0.95 + Math.sin(elapsed * 2.0) * 0.05;
            mansion.ownerRig.leftArm.rotation.x = THREE.MathUtils.damp(
              mansion.ownerRig.leftArm.rotation.x,
              embrace,
              5,
              dt
            );
            mansion.ownerRig.rightArm.rotation.x = THREE.MathUtils.damp(
              mansion.ownerRig.rightArm.rotation.x,
              embrace,
              5,
              dt
            );
          }

          toolGroup.visible = false;
          flashlight.intensity = 1.6;
          uvLight.intensity = 0;

          // Cinematic camera glide framing Hana, Banette & Music Box
          _camGoal.set(-1.35, 5.15, 10.65);
          camera.position.lerp(_camGoal, Math.min(1, dt * 2.6));
          camera.lookAt(_lookGoal);
        } else {
          reunionTime = 0;
          mansion.ownerRig.root.visible = false;
          toolGroup.visible = true;
        }

        const moveOut = ps.reunionActive
          ? {
              speed: 0,
              stamina: 100,
              crouching: false,
              steppedSurface: null,
              isSprinting: false,
            }
          : controller.update(
              dt,
              camera,
              mansion.colliders,
              mansion.doors,
              incapacitated,
              fear
            );

        if (moveOut.steppedSurface) {
          audioEngine.playFootstep(
            moveOut.steppedSurface,
            moveOut.isSprinting,
            moveOut.crouching
          );
        }

        camera.getWorldDirection(_forward);
        audioEngine.updateListener(
          [camera.position.x, camera.position.y, camera.position.z],
          [_forward.x, _forward.y, _forward.z],
          [_up.x, _up.y, _up.z]
        );

        if (!ps.reunionActive) {
          if (flashlightOn && !incapacitated) {
            battery = Math.max(0, battery - dt * 0.42);
            if (battery <= 0.1) flashlightOn = false;
          } else if (!flashlightOn && battery < 100) {
            battery = Math.min(100, battery + dt * 0.65);
          }
          const banetteDist = camera.position.distanceTo(
            new THREE.Vector3(...p.snapshot.banette.position)
          );
          const flashFlicker =
            banetteDist < 6.5 &&
            p.snapshot.banette.state !== 'Dormant' &&
            p.snapshot.banette.state !== 'Calmed'
              ? Math.sin(elapsed * 34) > -0.45
                ? 1
                : 0.18
              : 1;
          flashlight.intensity = flashlightOn && !incapacitated ? 3.4 * flashFlicker : 0;

          const activeUv = (uvOn || p.activeTool === 'uv') && !flashlightOn && !incapacitated;
          uvLight.intensity = activeUv ? 3.1 : 0;
          for (const uvDef of UV_MARK_DEFINITIONS) {
            const entry = mansion.uvMeshes.get(uvDef.id);
            if (!entry) continue;
            const d = camera.position.distanceTo(entry.mesh.position);
            const dir = entry.mesh.position.clone().sub(camera.position).normalize();
            const aimed = activeUv && d < 5.0 && _forward.dot(dir) > 0.75;
            entry.mat.opacity = THREE.MathUtils.damp(
              entry.mat.opacity,
              aimed ? 0.92 : 0.02,
              10,
              dt
            );
            if (aimed && !p.snapshot.world.uvMarksRevealed.includes(uvDef.id)) {
              p.onAction.revealUv(uvDef.id);
              audioEngine.playPickupChime();
            }
          }
        }

        if (cameraFlashTimer > 0) {
          cameraFlashTimer = Math.max(0, cameraFlashTimer - dt);
          cameraFlashLight.intensity = THREE.MathUtils.damp(
            cameraFlashLight.intensity,
            0,
            14,
            dt
          );
        }
        spiritCooldown = Math.max(0, spiritCooldown - dt);
        recorderCooldown = Math.max(0, recorderCooldown - dt);
        if (spiritReplyTimer > 0) {
          spiritReplyTimer -= dt;
          if (spiritReplyTimer <= 0) spiritReplyText = null;
        }

        const room = getRoomAtPosition(
          controller.position.x,
          controller.position.y,
          controller.position.z
        );
        const roomLightOn = room ? p.snapshot.world.lights[room.id]?.isOn : false;
        const nearTeammate = Object.values(p.snapshot.players).some(
          (other) =>
            other.id !== p.selfId &&
            other.connected &&
            Math.hypot(
              other.position[0] - controller.position.x,
              other.position[2] - controller.position.z
            ) < 6.5
        );
        const banetteDist = camera.position.distanceTo(
          new THREE.Vector3(...p.snapshot.banette.position)
        );

        let fearDelta = ps.musicBoxActivated ? -12.0 : -2.8;
        if (!ps.musicBoxActivated && controller.position.z < 12.0 && !roomLightOn && !flashlightOn) {
          fearDelta += 4.6;
        }
        if (!ps.musicBoxActivated && controller.position.z < 12.0 && !nearTeammate) {
          fearDelta += 1.4;
        }
        if (
          !ps.musicBoxActivated &&
          banetteDist < 8.5 &&
          p.snapshot.banette.visibilityAlpha > 0.25
        ) {
          fearDelta += p.snapshot.banette.state === 'Attack' ? 14 : 6.5;
        }
        fear = THREE.MathUtils.clamp(fear + fearDelta * dt, 0, 100);
        audioEngine.updateFearHeartbeat(dt, fear);

        let emfLevel = 1;
        const distToAnomaly = Math.min(
          banetteDist,
          elapsed - lastDisturbanceTime < 12
            ? camera.position.distanceTo(lastDisturbancePos)
            : 99
        );
        if (p.snapshot.banette.state === 'Calmed') emfLevel = 2;
        else if (distToAnomaly < 2.8 || p.snapshot.banette.state === 'Attack') emfLevel = 5;
        else if (distToAnomaly < 5.0) emfLevel = 4;
        else if (distToAnomaly < 7.8) emfLevel = 3;
        else if (distToAnomaly < 11.0) emfLevel = 2;

        if (p.activeTool === 'emf' && emfLevel > 1) {
          emfTimer += dt;
          const cadence = Math.max(0.16, 0.85 - emfLevel * 0.14);
          if (emfTimer >= cadence) {
            emfTimer = 0;
            audioEngine.playEmfBeep(emfLevel);
          }
          emfLedMat.color.setHex(
            emfLevel >= 4 ? 0xef4444 : emfLevel === 3 ? 0xf59e0b : 0x22c55e
          );
        } else {
          emfLedMat.color.setHex(p.activeTool === 'uv' ? 0xa855f7 : 0x334155);
        }

        toolGroup.position.y =
          -0.22 + Math.sin(elapsed * (moveOut.speed > 0.5 ? 8 : 1.5)) * 0.008;
        if (!ps.reunionActive) {
          toolGroup.visible = p.activeTool !== 'hand';
        }

        if (p.snapshot.hostId === p.selfId && p.mode === 'playing') {
          banetteDirector.updateHost(
            dt,
            Object.values(p.snapshot.players),
            mansion.doors,
            p.snapshot.world.collectedClues.length,
            ps.musicBoxActivated,
            ps.reunionActive,
            (ev) => {
              lastDisturbanceTime = elapsed;
              lastDisturbancePos.set(...ev.position);
              audioEngine.playPositionalEvent(ev.kind, ev.position);
              p.onAction.emitParanormalEvent(ev);
            },
            (pid, amt) => p.onAction.damagePlayer(pid, amt),
            (doorId) => p.onAction.toggleDoor(doorId),
            (propId, pos) => p.onAction.propMove(propId, pos)
          );
          updateBanetteVisualRig(banetteRig, banetteDirector.syncState, elapsed, dt);
        } else {
          updateBanetteVisualRig(banetteRig, p.snapshot.banette, elapsed, dt);
        }

        const activeRemoteIds = new Set<string>();
        for (const pl of Object.values(p.snapshot.players)) {
          if (pl.id === p.selfId) continue;
          activeRemoteIds.add(pl.id);
          let av = remoteAvatars.get(pl.id);
          if (!av) {
            av = createRemotePlayerAvatar(scene, pl);
            remoteAvatars.set(pl.id, av);
          }
          updateRemotePlayerAvatar(av, pl, dt);
        }
        for (const [rid, av] of remoteAvatars.entries()) {
          if (!activeRemoteIds.has(rid)) {
            disposeRemotePlayerAvatar(scene, av);
            remoteAvatars.delete(rid);
          }
        }

        netSyncTimer += dt;
        if (netSyncTimer >= 0.05) {
          netSyncTimer = 0;
          const roomId = room?.id ?? 'outdoor';
          p.onAction.syncTransform({
            position: [controller.position.x, controller.position.y, controller.position.z],
            yaw: controller.yaw,
            pitch: controller.pitch,
            stance: moveOut.crouching ? 'crouching' : 'standing',
            speed: moveOut.speed,
            flashlightOn,
            uvOn: (uvOn || p.activeTool === 'uv') && !flashlightOn,
            activeTool: p.activeTool,
            carriedItem: carried,
            health,
            stamina: moveOut.stamina,
            fear,
            sanity: Math.max(0, 100 - fear * 0.9),
            incapacitated,
            currentRoom: roomId,
          });
          if (p.snapshot.hostId === p.selfId && !ps.musicBoxActivated) {
            p.onAction.syncBanette({ ...banetteDirector.syncState });
          }
        }

        hudSyncTimer += dt;
        if (hudSyncTimer >= 0.08) {
          hudSyncTimer = 0;
          const inter = getActiveInteractable();
          const roomLabel = room ? ROOM_LABELS[room.id] ?? room.label : 'Mansion Grounds';
          p.onHudUpdate({
            health: Math.round(health),
            stamina: Math.round(moveOut.stamina),
            fear: Math.round(fear),
            sanity: Math.round(Math.max(0, 100 - fear * 0.9)),
            battery: Math.round(battery),
            flashlightOn,
            uvOn: (uvOn || p.activeTool === 'uv') && !flashlightOn,
            activeTool: p.activeTool,
            carriedItem: carried,
            emfLevel,
            currentRoomLabel: roomLabel,
            interactPrompt: inter.prompt,
            pointerLocked,
            banetteAlert:
              p.snapshot.banette.state === 'Attack'
                ? 'BANETTE IS HUNTING — BREAK LINE OF SIGHT!'
                : p.snapshot.banette.state === 'Manifestation'
                ? 'Cold air surges... Banette has manifested!'
                : null,
            incapacitated,
            spiritReply: spiritReplyText,
            reunionActive: ps.reunionActive,
            musicBoxActivated: ps.musicBoxActivated,
            phoneSecretFound: ps.phoneSecretFound,
            cluesFound: p.snapshot.world.collectedClues.length,
          });
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [audioEngine, incomingEventRef]);

  return <div ref={mountRef} className="fixed inset-0 w-full h-full bg-[#090A0F]" />;
}
