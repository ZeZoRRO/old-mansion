export type SurfaceType = 'wood' | 'tile' | 'carpet' | 'stone';

export interface RoomZone {
  id: string;
  label: string;
  floor: 1 | 2;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  surface: SurfaceType;
  lightPos: [number, number, number];
  switchPos?: [number, number, number];
}

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface DoorSpec {
  id: string;
  floor: 1 | 2;
  axis: 'x' | 'z'; // 'x' = wall runs along X (door blocks Z), 'z' = wall runs along Z (door blocks X)
  hingePos: [number, number, number];
  width: number;
  height: number;
  swingDir: 1 | -1;
  label: string;
  requiredKeyId?: string;
}

export interface NavNode {
  id: string;
  roomId: string;
  pos: [number, number, number];
  neighbors: string[];
}

export const FLOOR_1_Y = 0;
export const FLOOR_2_Y = 3.6;
export const WALL_HEIGHT = 3.4;
export const WALL_THICK = 0.26;
export const DOOR_HEIGHT = 2.35;

export const ROOM_ZONES: RoomZone[] = [
  {
    id: 'front_porch',
    label: 'Front Porch',
    floor: 1,
    minX: -3.4,
    maxX: 3.4,
    minZ: 12.0,
    maxZ: 18.0,
    surface: 'stone',
    lightPos: [0, 3.1, 13.6],
  },
  {
    id: 'hall_room',
    label: 'Hall Room',
    floor: 1,
    minX: -4.5,
    maxX: 4.5,
    minZ: 3.0,
    maxZ: 12.0,
    surface: 'carpet',
    lightPos: [0, 3.05, 7.5],
    switchPos: [-1.8, 1.35, 11.82],
  },
  {
    id: 'gudang_1f',
    label: '1st Floor Gudang',
    floor: 1,
    minX: -10.0,
    maxX: -4.5,
    minZ: 3.0,
    maxZ: 12.0,
    surface: 'wood',
    lightPos: [-7.25, 3.1, 7.5],
    switchPos: [-4.72, 1.35, 3.6],
  },
  {
    id: 'ruang_studi',
    label: 'Ruang Studi',
    floor: 1,
    minX: 4.5,
    maxX: 10.0,
    minZ: 3.0,
    maxZ: 12.0,
    surface: 'wood',
    lightPos: [7.25, 3.1, 7.5],
    switchPos: [4.75, 1.35, 3.6],
  },
  {
    id: 'staircase',
    label: 'Main Staircase',
    floor: 1,
    minX: -10.0,
    maxX: -4.5,
    minZ: -3.0,
    maxZ: 3.0,
    surface: 'wood',
    lightPos: [-7.5, 5.8, 0],
    switchPos: [-4.65, 1.35, 2.75],
  },
  {
    id: 'koridor_1f',
    label: '1st Floor Koridor',
    floor: 1,
    minX: -4.5,
    maxX: 10.0,
    minZ: -3.0,
    maxZ: 3.0,
    surface: 'tile',
    lightPos: [2.5, 3.1, 0],
    switchPos: [-4.0, 1.35, 2.82],
  },
  {
    id: 'ruang_makan',
    label: 'Ruang Makan',
    floor: 1,
    minX: -10.0,
    maxX: 2.0,
    minZ: -12.0,
    maxZ: -3.0,
    surface: 'carpet',
    lightPos: [-4.0, 3.1, -7.5],
    switchPos: [1.45, 1.35, -3.2],
  },
  {
    id: 'dapur',
    label: 'Dapur',
    floor: 1,
    minX: 2.0,
    maxX: 10.0,
    minZ: -12.0,
    maxZ: -3.0,
    surface: 'tile',
    lightPos: [6.0, 3.1, -7.5],
    switchPos: [3.0, 1.35, -3.2],
  },
  {
    id: 'koridor_2f',
    label: '2nd Floor Koridor',
    floor: 2,
    minX: -4.5,
    maxX: 4.5,
    minZ: -3.0,
    maxZ: 3.0,
    surface: 'tile',
    lightPos: [0, 6.7, 0],
    switchPos: [-4.1, 4.95, -2.82],
  },
  {
    id: 'kamar_utama',
    label: 'Kamar Utama',
    floor: 2,
    minX: -10.0,
    maxX: 0.5,
    minZ: -12.0,
    maxZ: -3.0,
    surface: 'carpet',
    lightPos: [-4.8, 6.7, -7.5],
    switchPos: [-2.2, 4.95, -3.2],
  },
  {
    id: 'kamar_tamu',
    label: 'Kamar Tamu',
    floor: 2,
    minX: 0.5,
    maxX: 10.0,
    minZ: -12.0,
    maxZ: -3.0,
    surface: 'carpet',
    lightPos: [5.2, 6.7, -7.5],
    switchPos: [1.0, 4.95, -3.2],
  },
  {
    id: 'kamar_mandi',
    label: 'Kamar Mandi',
    floor: 2,
    minX: 4.5,
    maxX: 10.0,
    minZ: -3.0,
    maxZ: 3.0,
    surface: 'tile',
    lightPos: [7.25, 6.7, 0],
    switchPos: [4.75, 4.95, 1.2],
  },
  {
    id: 'ruang_santai',
    label: 'Ruang Santai',
    floor: 2,
    minX: -10.0,
    maxX: 1.5,
    minZ: 3.0,
    maxZ: 12.0,
    surface: 'carpet',
    lightPos: [-4.2, 6.7, 7.5],
    switchPos: [-1.7, 4.95, 3.2],
  },
  {
    id: 'gudang_2f',
    label: '2nd Floor Gudang',
    floor: 2,
    minX: 1.5,
    maxX: 10.0,
    minZ: 3.0,
    maxZ: 12.0,
    surface: 'wood',
    lightPos: [5.75, 6.7, 7.5],
    switchPos: [2.0, 4.95, 3.2],
  },
];

export const DOOR_SPECS: DoorSpec[] = [
  {
    id: 'door_front_left',
    floor: 1,
    axis: 'x',
    hingePos: [-1.2, FLOOR_1_Y, 12.0],
    width: 1.2,
    height: DOOR_HEIGHT,
    swingDir: -1,
    label: 'Front Entrance Door',
  },
  {
    id: 'door_front_right',
    floor: 1,
    axis: 'x',
    hingePos: [1.2, FLOOR_1_Y, 12.0],
    width: 1.2,
    height: DOOR_HEIGHT,
    swingDir: 1,
    label: 'Front Entrance Door',
  },
  {
    id: 'door_hall_koridor',
    floor: 1,
    axis: 'x',
    hingePos: [-3.4, FLOOR_1_Y, 3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: -1,
    label: 'Hall — Koridor Door',
  },
  {
    id: 'door_koridor_makan',
    floor: 1,
    axis: 'x',
    hingePos: [-0.4, FLOOR_1_Y, -3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: -1,
    label: 'Ruang Makan Door',
  },
  {
    id: 'door_koridor_dapur',
    floor: 1,
    axis: 'x',
    hingePos: [3.5, FLOOR_1_Y, -3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: -1,
    label: 'Dapur Door',
  },
  {
    id: 'door_koridor_studi',
    floor: 1,
    axis: 'x',
    hingePos: [5.0, FLOOR_1_Y, 3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: 1,
    label: 'Ruang Studi Door',
  },
  {
    id: 'door_koridor_gudang1',
    floor: 1,
    axis: 'x',
    hingePos: [-6.6, FLOOR_1_Y, 3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: 1,
    label: '1st Floor Gudang Door',
    requiredKeyId: 'key_storage',
  },
  {
    id: 'door_2f_utama',
    floor: 2,
    axis: 'x',
    hingePos: [-1.8, FLOOR_2_Y, -3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: -1,
    label: 'Kamar Utama Door',
  },
  {
    id: 'door_2f_tamu',
    floor: 2,
    axis: 'x',
    hingePos: [1.5, FLOOR_2_Y, -3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: -1,
    label: 'Kamar Tamu Door',
  },
  {
    id: 'door_2f_mandi',
    floor: 2,
    axis: 'z',
    hingePos: [4.5, FLOOR_2_Y, -0.7],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: 1,
    label: 'Kamar Mandi Door',
  },
  {
    id: 'door_2f_santai',
    floor: 2,
    axis: 'x',
    hingePos: [-1.2, FLOOR_2_Y, 3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: 1,
    label: 'Ruang Santai Door',
  },
  {
    id: 'door_2f_gudang2',
    floor: 2,
    axis: 'x',
    hingePos: [2.5, FLOOR_2_Y, 3.0],
    width: 1.4,
    height: DOOR_HEIGHT,
    swingDir: 1,
    label: '2nd Floor Gudang Door',
    requiredKeyId: 'key_attic',
  },
];

// Waypoint graph spanning all rooms, doors, and both staircase flights for Banette AI navigation
export const NAV_GRAPH: Record<string, NavNode> = {
  hall_center: {
    id: 'hall_center',
    roomId: 'hall_room',
    pos: [0, 1.3, 8.8],
    neighbors: ['hall_north', 'hall_porch'],
  },
  hall_porch: {
    id: 'hall_porch',
    roomId: 'front_porch',
    pos: [0, 1.3, 13.0],
    neighbors: ['hall_center'],
  },
  hall_north: {
    id: 'hall_north',
    roomId: 'hall_room',
    pos: [-2.7, 1.3, 4.2],
    neighbors: ['hall_center', 'kor1_west'],
  },
  kor1_west: {
    id: 'kor1_west',
    roomId: 'koridor_1f',
    pos: [-2.7, 1.3, 0.8],
    neighbors: ['hall_north', 'kor1_mid', 'stair_vestibule', 'stair_bot'],
  },
  kor1_mid: {
    id: 'kor1_mid',
    roomId: 'koridor_1f',
    pos: [1.5, 1.3, 0.0],
    neighbors: ['kor1_west', 'kor1_east', 'makan_center', 'dapur_door'],
  },
  kor1_east: {
    id: 'kor1_east',
    roomId: 'koridor_1f',
    pos: [5.7, 1.3, 0.5],
    neighbors: ['kor1_mid', 'dapur_door', 'studi_center'],
  },
  makan_center: {
    id: 'makan_center',
    roomId: 'ruang_makan',
    pos: [0.3, 1.3, -6.5],
    neighbors: ['kor1_mid', 'makan_far'],
  },
  makan_far: {
    id: 'makan_far',
    roomId: 'ruang_makan',
    pos: [-6.5, 1.3, -7.5],
    neighbors: ['makan_center'],
  },
  dapur_door: {
    id: 'dapur_door',
    roomId: 'dapur',
    pos: [4.2, 1.3, -5.0],
    neighbors: ['kor1_mid', 'kor1_east', 'dapur_back'],
  },
  dapur_back: {
    id: 'dapur_back',
    roomId: 'dapur',
    pos: [6.8, 1.3, -8.5],
    neighbors: ['dapur_door'],
  },
  studi_center: {
    id: 'studi_center',
    roomId: 'ruang_studi',
    pos: [6.0, 1.3, 6.2],
    neighbors: ['kor1_east'],
  },
  stair_vestibule: {
    id: 'stair_vestibule',
    roomId: 'staircase',
    pos: [-5.8, 1.3, 2.35],
    neighbors: ['kor1_west', 'gudang1_center'],
  },
  gudang1_center: {
    id: 'gudang1_center',
    roomId: 'gudang_1f',
    pos: [-6.2, 1.3, 5.2],
    neighbors: ['stair_vestibule', 'gudang1_deep'],
  },
  gudang1_deep: {
    id: 'gudang1_deep',
    roomId: 'gudang_1f',
    pos: [-7.5, 1.3, 9.2],
    neighbors: ['gudang1_center'],
  },
  stair_bot: {
    id: 'stair_bot',
    roomId: 'staircase',
    pos: [-4.7, 1.3, 1.0],
    neighbors: ['kor1_west', 'stair_mid'],
  },
  stair_mid: {
    id: 'stair_mid',
    roomId: 'staircase',
    pos: [-9.0, 3.1, 0.0],
    neighbors: ['stair_bot', 'stair_top'],
  },
  stair_top: {
    id: 'stair_top',
    roomId: 'koridor_2f',
    pos: [-4.3, 4.9, -1.4],
    neighbors: ['stair_mid', 'kor2_west'],
  },
  kor2_west: {
    id: 'kor2_west',
    roomId: 'koridor_2f',
    pos: [-1.1, 4.9, -0.5],
    neighbors: ['stair_top', 'kor2_east', 'utama_center', 'santai_center'],
  },
  kor2_east: {
    id: 'kor2_east',
    roomId: 'koridor_2f',
    pos: [2.6, 4.9, 0.0],
    neighbors: ['kor2_west', 'tamu_center', 'mandi_center', 'gudang2_center'],
  },
  utama_center: {
    id: 'utama_center',
    roomId: 'kamar_utama',
    pos: [-1.5, 4.9, -6.2],
    neighbors: ['kor2_west', 'utama_deep'],
  },
  utama_deep: {
    id: 'utama_deep',
    roomId: 'kamar_utama',
    pos: [-6.5, 4.9, -7.2],
    neighbors: ['utama_center'],
  },
  tamu_center: {
    id: 'tamu_center',
    roomId: 'kamar_tamu',
    pos: [2.5, 4.9, -6.2],
    neighbors: ['kor2_east', 'tamu_deep'],
  },
  tamu_deep: {
    id: 'tamu_deep',
    roomId: 'kamar_tamu',
    pos: [5.5, 4.9, -7.5],
    neighbors: ['tamu_center'],
  },
  mandi_center: {
    id: 'mandi_center',
    roomId: 'kamar_mandi',
    pos: [6.8, 4.9, 0.0],
    neighbors: ['kor2_east'],
  },
  santai_center: {
    id: 'santai_center',
    roomId: 'ruang_santai',
    pos: [-1.0, 4.9, 6.2],
    neighbors: ['kor2_west', 'santai_deep'],
  },
  santai_deep: {
    id: 'santai_deep',
    roomId: 'ruang_santai',
    pos: [-6.5, 4.9, 7.8],
    neighbors: ['santai_center'],
  },
  gudang2_center: {
    id: 'gudang2_center',
    roomId: 'gudang_2f',
    pos: [3.6, 4.9, 5.8],
    neighbors: ['kor2_east', 'gudang2_deep'],
  },
  gudang2_deep: {
    id: 'gudang2_deep',
    roomId: 'gudang_2f',
    pos: [5.8, 4.9, 8.6],
    neighbors: ['gudang2_center'],
  },
};

export function getRoomAtPosition(x: number, y: number, z: number): RoomZone | null {
  const floor: 1 | 2 = y >= 2.8 ? 2 : 1;
  for (const room of ROOM_ZONES) {
    if (room.floor !== floor) continue;
    if (x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ) {
      return room;
    }
  }
  if (x >= -10 && x <= -4.5 && z >= -3 && z <= 3) {
    return ROOM_ZONES.find((r) => r.id === 'staircase') ?? null;
  }
  return null;
}

export function getSurfaceAt(x: number, y: number, z: number): SurfaceType {
  const room = getRoomAtPosition(x, y, z);
  if (!room) return 'stone';
  if (room.id === 'hall_room' && Math.abs(x) < 3.0 && z > 4.2 && z < 10.8) return 'carpet';
  if (room.id === 'hall_room') return 'wood';
  if (room.id === 'ruang_makan' && x > -7.2 && x < -1.2 && z > -9.8 && z < -5.2) return 'carpet';
  if (room.id === 'ruang_makan') return 'wood';
  return room.surface;
}

export function findNearestNavNode(pos: [number, number, number]): string {
  let bestId = 'hall_center';
  let bestDist = Infinity;
  for (const [id, node] of Object.entries(NAV_GRAPH)) {
    const dx = node.pos[0] - pos[0];
    const dy = (node.pos[1] - pos[1]) * 2.2;
    const dz = node.pos[2] - pos[2];
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bestDist) {
      bestDist = d;
      bestId = id;
    }
  }
  return bestId;
}

export function findNavPath(startId: string, goalId: string): string[] {
  if (startId === goalId) return [goalId];
  const queue: string[] = [startId];
  const prev = new Map<string, string | null>([[startId, null]]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === goalId) break;
    const node = NAV_GRAPH[cur];
    if (!node) continue;
    for (const next of node.neighbors) {
      if (!prev.has(next)) {
        prev.set(next, cur);
        queue.push(next);
      }
    }
  }
  if (!prev.has(goalId)) return [goalId];
  const path: string[] = [];
  let step: string | null = goalId;
  while (step) {
    path.push(step);
    step = prev.get(step) ?? null;
  }
  return path.reverse();
}
