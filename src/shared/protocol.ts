export type EquipmentId =
  | 'hand'
  | 'flashlight'
  | 'emf'
  | 'uv'
  | 'spiritbox'
  | 'recorder'
  | 'camera';

export type CandidateItemId =
  | 'music_box'
  | 'pokeball'
  | 'pikachu_plush'
  | 'scarf'
  | 'family_photo_item'
  | 'diary_item'
  | 'gameboy'
  | 'flower_bouquet'
  | 'teddy_bear'
  | 'clothing'
  | 'hat'
  | 'lunch_box';

export type CarryableItemId = null | CandidateItemId;

export type Stance = 'standing' | 'crouching';

export type BanetteAIState =
  | 'Dormant'
  | 'Observation'
  | 'Disturbance'
  | 'Stalking'
  | 'Manifestation'
  | 'Attack'
  | 'Retreat'
  | 'Calmed';

export type BanetteAnimationMode =
  | 'float'
  | 'peek'
  | 'stalk'
  | 'chase'
  | 'lunge'
  | 'recoil'
  | 'soothed';

export type EndingType = null | 'bad' | 'good' | 'true';

export interface PlayerState {
  id: string;
  name: string;
  color: string;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
  position: [number, number, number];
  yaw: number;
  pitch: number;
  stance: Stance;
  speed: number;
  flashlightOn: boolean;
  uvOn: boolean;
  activeTool: EquipmentId;
  carriedItem: CarryableItemId;
  health: number;
  stamina: number;
  fear: number;
  sanity: number;
  incapacitated: boolean;
  currentRoom: string;
}

export interface DoorState {
  isOpen: boolean;
  isLocked: boolean;
  requiredKeyId?: string;
}

export interface LightState {
  isOn: boolean;
  flickering: boolean;
}

export interface PhotoEvidence {
  id: string;
  subject: string;
  room: string;
  timestamp: number;
  takenBy: string;
  caption: string;
}

export interface AudioEvidence {
  id: string;
  title: string;
  room: string;
  transcript: string;
  capturedBy: string;
  timestamp: number;
}

export interface ClueHistoryEntry {
  foundBy: string;
  foundAt: number;
}

export interface WorldCandidateItemState {
  id: CandidateItemId;
  location: 'chest' | 'world' | 'carried' | 'table' | 'consumed';
  position: [number, number, number];
  carrierId: string | null;
}

export interface PuzzleState {
  chestUnlocked: boolean;
  chestOpened: boolean;
  worldItems: Record<CandidateItemId, WorldCandidateItemState>;
  inspectedItems: CandidateItemId[];
  loungeTableItem: CarryableItemId;
  musicBoxActivated: boolean;
  wrongObjectAttempts: number;
  phoneSecretFound: boolean;
  ownerCalled: boolean;
  reunionActive: boolean;
  movedProps: Record<string, [number, number, number]>;
}

export interface WorldState {
  doors: Record<string, DoorState>;
  lights: Record<string, LightState>;
  collectedClues: string[];
  clueHistory: Record<string, ClueHistoryEntry>;
  collectedKeys: string[];
  uvMarksRevealed: string[];
  spiritResponses: string[];
  photos: PhotoEvidence[];
  audioLogs: AudioEvidence[];
  puzzleState: PuzzleState;
}

export interface BanetteSyncState {
  state: BanetteAIState;
  animationMode: BanetteAnimationMode;
  position: [number, number, number];
  yaw: number;
  targetRoomId: string;
  targetPlayerId: string | null;
  aggression: number;
  visibilityAlpha: number;
  lastEventText: string | null;
}

export interface RoomSnapshot {
  roomCode: string;
  hostId: string;
  phase: 'lobby' | 'playing' | 'ended';
  endingType: EndingType;
  players: Record<string, PlayerState>;
  world: WorldState;
  banette: BanetteSyncState;
  startedAt: number | null;
}

export interface ParanormalEventPayload {
  kind:
    | 'knock'
    | 'laugh'
    | 'whisper'
    | 'creak'
    | 'flicker'
    | 'throw'
    | 'banette_cry'
    | 'hunt_start'
    | 'music_box'
    | 'angry_roar';
  position: [number, number, number];
  roomId: string;
  message?: string;
}

export type ClientMessage =
  | { type: 'room:create'; playerId: string; playerName: string }
  | { type: 'room:join'; roomCode: string; playerId: string; playerName: string }
  | { type: 'room:reconnect'; roomCode: string; playerId: string; playerName: string }
  | { type: 'room:ready'; ready: boolean }
  | { type: 'room:start' }
  | { type: 'room:restart' }
  | { type: 'room:leave' }
  | {
      type: 'player:transform';
      position: [number, number, number];
      yaw: number;
      pitch: number;
      stance: Stance;
      speed: number;
      flashlightOn: boolean;
      uvOn: boolean;
      activeTool: EquipmentId;
      carriedItem: CarryableItemId;
      health: number;
      stamina: number;
      fear: number;
      sanity: number;
      incapacitated: boolean;
      currentRoom: string;
    }
  | { type: 'world:toggle_door'; doorId: string }
  | { type: 'world:toggle_light'; roomId: string }
  | { type: 'world:collect_clue'; clueId: string }
  | { type: 'world:collect_key'; keyId: string }
  | { type: 'world:reveal_uv'; markId: string }
  | { type: 'world:add_photo'; photo: PhotoEvidence }
  | { type: 'world:add_audio'; audio: AudioEvidence }
  | { type: 'world:spirit_response'; responseId: string }
  | { type: 'world:open_chest' }
  | { type: 'world:pickup_item'; itemId: CandidateItemId }
  | { type: 'world:drop_item'; position: [number, number, number] }
  | { type: 'world:inspect_item'; itemId: CandidateItemId }
  | { type: 'world:place_on_table' }
  | { type: 'world:activate_table_item' }
  | { type: 'world:discover_phone_secret' }
  | { type: 'world:call_owner' }
  | { type: 'world:revive_player'; targetPlayerId: string }
  | { type: 'world:prop_move'; propId: string; position: [number, number, number] }
  | { type: 'world:trigger_ending'; ending: EndingType }
  | { type: 'banette:sync'; banette: BanetteSyncState }
  | { type: 'banette:event'; event: ParanormalEventPayload }
  | { type: 'game:damage_player'; targetPlayerId: string; amount: number };

export type ServerMessage =
  | { type: 'room:snapshot'; snapshot: RoomSnapshot; selfId: string }
  | { type: 'room:error'; message: string }
  | { type: 'player:joined'; player: PlayerState }
  | { type: 'player:left'; playerId: string; connected: boolean; newHostId: string }
  | { type: 'player:ready_changed'; playerId: string; ready: boolean }
  | {
      type: 'player:transformed';
      playerId: string;
      data: Omit<Extract<ClientMessage, { type: 'player:transform' }>, 'type'>;
    }
  | { type: 'game:started'; startedAt: number }
  | { type: 'world:door_updated'; doorId: string; door: DoorState; actorName?: string }
  | { type: 'world:light_updated'; roomId: string; light: LightState }
  | {
      type: 'world:updated';
      world: WorldState;
      toast?: string;
      playerCarried?: Record<string, CarryableItemId>;
    }
  | { type: 'banette:synced'; banette: BanetteSyncState }
  | { type: 'banette:event'; event: ParanormalEventPayload }
  | { type: 'player:damaged'; targetPlayerId: string; health: number; incapacitated: boolean }
  | { type: 'game:ended'; ending: EndingType };

export function createInitialDoors(): Record<string, DoorState> {
  return {
    door_front_left: { isOpen: false, isLocked: false },
    door_front_right: { isOpen: false, isLocked: false },
    door_hall_koridor: { isOpen: false, isLocked: false },
    door_koridor_makan: { isOpen: false, isLocked: false },
    door_koridor_dapur: { isOpen: false, isLocked: false },
    door_koridor_studi: { isOpen: false, isLocked: false },
    door_koridor_gudang1: { isOpen: false, isLocked: true, requiredKeyId: 'key_storage' },
    door_2f_utama: { isOpen: false, isLocked: false },
    door_2f_tamu: { isOpen: false, isLocked: false },
    door_2f_mandi: { isOpen: false, isLocked: false },
    door_2f_santai: { isOpen: false, isLocked: false },
    door_2f_gudang2: { isOpen: false, isLocked: true, requiredKeyId: 'key_attic' },
  };
}

export function createInitialLights(): Record<string, LightState> {
  return {
    front_porch: { isOn: true, flickering: false },
    hall_room: { isOn: false, flickering: false },
    koridor_1f: { isOn: true, flickering: true },
    ruang_makan: { isOn: false, flickering: false },
    dapur: { isOn: false, flickering: false },
    gudang_1f: { isOn: false, flickering: false },
    ruang_studi: { isOn: false, flickering: false },
    staircase: { isOn: false, flickering: false },
    koridor_2f: { isOn: true, flickering: true },
    kamar_utama: { isOn: false, flickering: false },
    kamar_tamu: { isOn: false, flickering: false },
    kamar_mandi: { isOn: false, flickering: false },
    ruang_santai: { isOn: false, flickering: false },
    gudang_2f: { isOn: false, flickering: false },
  };
}

export function createInitialWorldItems(): Record<CandidateItemId, WorldCandidateItemState> {
  return {
    music_box: {
      id: 'music_box',
      location: 'chest',
      position: [7.1, 4.13, 10.2],
      carrierId: null,
    },
    pokeball: {
      id: 'pokeball',
      location: 'world',
      position: [-9.0, 0.81, 6.2],
      carrierId: null,
    },
    pikachu_plush: {
      id: 'pikachu_plush',
      location: 'world',
      position: [-4.2, 4.36, 6.25],
      carrierId: null,
    },
    scarf: {
      id: 'scarf',
      location: 'world',
      position: [-0.75, 0.81, 7.25],
      carrierId: null,
    },
    family_photo_item: {
      id: 'family_photo_item',
      location: 'world',
      position: [-3.0, 0.81, -7.6],
      carrierId: null,
    },
    diary_item: {
      id: 'diary_item',
      location: 'world',
      position: [8.85, 0.79, 8.75],
      carrierId: null,
    },
    gameboy: {
      id: 'gameboy',
      location: 'world',
      position: [6.5, 4.13, -9.8],
      carrierId: null,
    },
    flower_bouquet: {
      id: 'flower_bouquet',
      location: 'world',
      position: [-5.5, 0.81, -7.5],
      carrierId: null,
    },
    teddy_bear: {
      id: 'teddy_bear',
      location: 'world',
      position: [2.8, 4.61, 10.8],
      carrierId: null,
    },
    clothing: {
      id: 'clothing',
      location: 'world',
      position: [-5.2, 4.16, -9.5],
      carrierId: null,
    },
    hat: {
      id: 'hat',
      location: 'world',
      position: [9.35, 0.91, -7.2],
      carrierId: null,
    },
    lunch_box: {
      id: 'lunch_box',
      location: 'world',
      position: [6.0, 0.91, -11.35],
      carrierId: null,
    },
  };
}

export function createInitialWorldState(): WorldState {
  return {
    doors: createInitialDoors(),
    lights: createInitialLights(),
    collectedClues: [],
    clueHistory: {},
    collectedKeys: [],
    uvMarksRevealed: [],
    spiritResponses: [],
    photos: [],
    audioLogs: [],
    puzzleState: {
      chestUnlocked: false,
      chestOpened: false,
      worldItems: createInitialWorldItems(),
      inspectedItems: [],
      loungeTableItem: null,
      musicBoxActivated: false,
      wrongObjectAttempts: 0,
      phoneSecretFound: false,
      ownerCalled: false,
      reunionActive: false,
      movedProps: {},
    },
  };
}

export function createInitialBanetteState(): BanetteSyncState {
  return {
    state: 'Dormant',
    animationMode: 'float',
    position: [5.5, 4.9, 7.5],
    yaw: Math.PI,
    targetRoomId: 'gudang_2f',
    targetPlayerId: null,
    aggression: 15,
    visibilityAlpha: 0,
    lastEventText: null,
  };
}
