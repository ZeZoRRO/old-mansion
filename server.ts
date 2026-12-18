import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  createInitialBanetteState,
  createInitialWorldState,
} from './src/shared/protocol.ts';
import type {
  ClientMessage,
  PlayerState,
  RoomSnapshot,
  ServerMessage,
} from './src/shared/protocol.ts';

const PORT = Number(process.env.PORT || 3000);
const PLAYER_COLORS = ['#F59E0B', '#38BDF8', '#34D399', '#F472B6'];

interface RoomRecord {
  snapshot: RoomSnapshot;
  sockets: Map<string, WebSocket>;
  cleanupTimer?: ReturnType<typeof setTimeout>;
  reunionTimer?: ReturnType<typeof setTimeout>;
}

const rooms = new Map<string, RoomRecord>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendTo(ws: WebSocket | undefined, msg: ServerMessage): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room: RoomRecord, msg: ServerMessage, excludePlayerId?: string): void {
  const raw = JSON.stringify(msg);
  for (const [pid, sock] of room.sockets.entries()) {
    if (pid !== excludePlayerId && sock.readyState === WebSocket.OPEN) {
      sock.send(raw);
    }
  }
}

function createDefaultPlayer(
  id: string,
  name: string,
  colorIndex: number,
  isHost: boolean
): PlayerState {
  const spawnOffsetX = ((colorIndex % 4) - 1.5) * 0.9;
  return {
    id,
    name: name.trim().slice(0, 18) || `Trainer ${colorIndex + 1}`,
    color: PLAYER_COLORS[colorIndex % PLAYER_COLORS.length],
    ready: isHost,
    connected: true,
    isHost,
    position: [spawnOffsetX, 0.25, 14.5],
    yaw: 0,
    pitch: 0,
    stance: 'standing',
    speed: 0,
    flashlightOn: true,
    uvOn: false,
    activeTool: 'flashlight',
    carriedItem: null,
    health: 100,
    stamina: 100,
    fear: 0,
    sanity: 100,
    incapacitated: false,
    currentRoom: 'front_porch',
  };
}

function checkTeamWipe(room: RoomRecord): void {
  if (room.snapshot.phase !== 'playing') return;
  const connectedPlayers = Object.values(room.snapshot.players).filter((p) => p.connected);
  if (connectedPlayers.length > 0 && connectedPlayers.every((p) => p.incapacitated)) {
    room.snapshot.phase = 'ended';
    room.snapshot.endingType = 'bad';
    broadcast(room, { type: 'game:ended', ending: 'bad' });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let activeRoomCode: string | null = null;
    let activePlayerId: string | null = null;

    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'room:create') {
        const roomCode = generateRoomCode();
        const player = createDefaultPlayer(msg.playerId, msg.playerName, 0, true);
        const snapshot: RoomSnapshot = {
          roomCode,
          hostId: player.id,
          phase: 'lobby',
          endingType: null,
          players: { [player.id]: player },
          world: createInitialWorldState(),
          banette: createInitialBanetteState(),
          startedAt: null,
        };
        const record: RoomRecord = {
          snapshot,
          sockets: new Map([[player.id, ws]]),
        };
        rooms.set(roomCode, record);
        activeRoomCode = roomCode;
        activePlayerId = player.id;
        sendTo(ws, { type: 'room:snapshot', snapshot, selfId: player.id });
        return;
      }

      if (msg.type === 'room:join' || msg.type === 'room:reconnect') {
        const code = msg.roomCode.trim().toUpperCase();
        const record = rooms.get(code);
        if (!record) {
          sendTo(ws, { type: 'room:error', message: `Room "${code}" not found.` });
          return;
        }
        if (record.cleanupTimer) {
          clearTimeout(record.cleanupTimer);
          record.cleanupTimer = undefined;
        }

        const existing = record.snapshot.players[msg.playerId];
        if (!existing) {
          const currentCount = Object.values(record.snapshot.players).filter((p) => p.connected).length;
          if (currentCount >= 4) {
            sendTo(ws, { type: 'room:error', message: 'Room is full (4/4 Trainers).' });
            return;
          }
          if (record.snapshot.phase === 'ended') {
            sendTo(ws, { type: 'room:error', message: 'That investigation has already concluded.' });
            return;
          }
          const idx = Object.keys(record.snapshot.players).length;
          const newPlayer = createDefaultPlayer(msg.playerId, msg.playerName, idx, false);
          record.snapshot.players[newPlayer.id] = newPlayer;
          record.sockets.set(newPlayer.id, ws);
          activeRoomCode = code;
          activePlayerId = newPlayer.id;
          sendTo(ws, { type: 'room:snapshot', snapshot: record.snapshot, selfId: newPlayer.id });
          broadcast(record, { type: 'player:joined', player: newPlayer }, newPlayer.id);
        } else {
          existing.connected = true;
          if (msg.playerName.trim()) {
            existing.name = msg.playerName.trim().slice(0, 18);
          }
          record.sockets.set(existing.id, ws);
          activeRoomCode = code;
          activePlayerId = existing.id;
          sendTo(ws, { type: 'room:snapshot', snapshot: record.snapshot, selfId: existing.id });
          broadcast(record, { type: 'player:joined', player: existing }, existing.id);
        }
        return;
      }

      if (!activeRoomCode || !activePlayerId) return;
      const record = rooms.get(activeRoomCode);
      if (!record) return;
      const player = record.snapshot.players[activePlayerId];
      if (!player) return;

      switch (msg.type) {
        case 'room:ready': {
          player.ready = msg.ready;
          broadcast(record, {
            type: 'player:ready_changed',
            playerId: activePlayerId,
            ready: msg.ready,
          });
          break;
        }

        case 'room:start': {
          if (record.snapshot.hostId !== activePlayerId) return;
          record.snapshot.phase = 'playing';
          record.snapshot.startedAt = Date.now();
          broadcast(record, { type: 'game:started', startedAt: record.snapshot.startedAt });
          break;
        }

        case 'room:restart': {
          if (record.snapshot.hostId !== activePlayerId) return;
          if (record.reunionTimer) {
            clearTimeout(record.reunionTimer);
            record.reunionTimer = undefined;
          }
          record.snapshot.phase = 'playing';
          record.snapshot.endingType = null;
          record.snapshot.startedAt = Date.now();
          record.snapshot.world = createInitialWorldState();
          record.snapshot.banette = createInitialBanetteState();
          let i = 0;
          for (const p of Object.values(record.snapshot.players)) {
            p.position = [((i % 4) - 1.5) * 0.9, 0.25, 14.5];
            p.yaw = 0;
            p.pitch = 0;
            p.carriedItem = null;
            p.health = 100;
            p.stamina = 100;
            p.fear = 0;
            p.sanity = 100;
            p.incapacitated = false;
            p.currentRoom = 'front_porch';
            i++;
          }
          for (const [pid, sock] of record.sockets.entries()) {
            sendTo(sock, { type: 'room:snapshot', snapshot: record.snapshot, selfId: pid });
          }
          break;
        }

        case 'room:leave': {
          handleDisconnect(activeRoomCode, activePlayerId);
          activeRoomCode = null;
          activePlayerId = null;
          break;
        }

        case 'player:transform': {
          player.position = msg.position;
          player.yaw = msg.yaw;
          player.pitch = msg.pitch;
          player.stance = msg.stance;
          player.speed = msg.speed;
          player.flashlightOn = msg.flashlightOn;
          player.uvOn = msg.uvOn;
          player.activeTool = msg.activeTool;
          player.health = msg.health;
          player.stamina = msg.stamina;
          player.fear = msg.fear;
          player.sanity = msg.sanity;
          player.incapacitated = msg.incapacitated;
          player.currentRoom = msg.currentRoom;
          const { type: _t, ...rest } = msg;
          const data = { ...rest, carriedItem: player.carriedItem };
          broadcast(
            record,
            { type: 'player:transformed', playerId: activePlayerId, data },
            activePlayerId
          );
          break;
        }

        case 'world:toggle_door': {
          const door = record.snapshot.world.doors[msg.doorId];
          if (!door) return;
          if (door.isLocked) {
            if (door.requiredKeyId && record.snapshot.world.collectedKeys.includes(door.requiredKeyId)) {
              door.isLocked = false;
              door.isOpen = true;
              broadcast(record, {
                type: 'world:door_updated',
                doorId: msg.doorId,
                door,
                actorName: player.name,
              });
              broadcast(record, {
                type: 'world:updated',
                world: record.snapshot.world,
                toast: `${player.name} unlocked the door.`,
              });
            } else {
              broadcast(record, { type: 'world:door_updated', doorId: msg.doorId, door });
            }
            return;
          }
          door.isOpen = !door.isOpen;
          broadcast(record, {
            type: 'world:door_updated',
            doorId: msg.doorId,
            door,
            actorName: player.name,
          });
          break;
        }

        case 'world:toggle_light': {
          const light = record.snapshot.world.lights[msg.roomId];
          if (!light) return;
          light.isOn = !light.isOn;
          broadcast(record, { type: 'world:light_updated', roomId: msg.roomId, light });
          break;
        }

        case 'world:collect_clue': {
          if (!record.snapshot.world.collectedClues.includes(msg.clueId)) {
            record.snapshot.world.collectedClues.push(msg.clueId);
            record.snapshot.world.clueHistory[msg.clueId] = {
              foundBy: player.name,
              foundAt: Date.now(),
            };
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: `${player.name} logged a key clue in the shared Notebook.`,
            });
          }
          break;
        }

        case 'world:collect_key': {
          if (!record.snapshot.world.collectedKeys.includes(msg.keyId)) {
            record.snapshot.world.collectedKeys.push(msg.keyId);
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: `${player.name} found a mansion key.`,
            });
          }
          break;
        }

        case 'world:reveal_uv': {
          if (!record.snapshot.world.uvMarksRevealed.includes(msg.markId)) {
            record.snapshot.world.uvMarksRevealed.push(msg.markId);
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: `${player.name} uncovered UV markings.`,
            });
          }
          break;
        }

        case 'world:add_photo': {
          if (!record.snapshot.world.photos.some((p) => p.id === msg.photo.id)) {
            record.snapshot.world.photos.push(msg.photo);
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: `${player.name} photographed: ${msg.photo.subject}.`,
            });
          }
          break;
        }

        case 'world:add_audio': {
          if (!record.snapshot.world.audioLogs.some((a) => a.id === msg.audio.id)) {
            record.snapshot.world.audioLogs.push(msg.audio);
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: `${player.name} recorded EVP audio: ${msg.audio.title}.`,
            });
          }
          break;
        }

        case 'world:spirit_response': {
          if (!record.snapshot.world.spiritResponses.includes(msg.responseId)) {
            record.snapshot.world.spiritResponses.push(msg.responseId);
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: 'Spirit Box captured a voice through the static.',
            });
          }
          break;
        }

        case 'world:open_chest': {
          const ps = record.snapshot.world.puzzleState;
          if (ps.chestOpened) return;
          if (!record.snapshot.world.collectedKeys.includes('key_chest')) {
            sendTo(ws, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: 'The antique chest is locked. Find the Antique Brass Chest Key.',
            });
            return;
          }
          ps.chestUnlocked = true;
          ps.chestOpened = true;
          if (ps.worldItems.music_box && ps.worldItems.music_box.location === 'chest') {
            ps.worldItems.music_box.location = 'world';
          }
          broadcast(record, {
            type: 'world:updated',
            world: record.snapshot.world,
            toast: `${player.name} unlocked the storage chest! Inside lies an antique wooden music box.`,
          });
          break;
        }

        case 'world:inspect_item': {
          const ps = record.snapshot.world.puzzleState;
          if (!ps.inspectedItems.includes(msg.itemId)) {
            ps.inspectedItems.push(msg.itemId);
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
            });
          }
          break;
        }

        case 'world:pickup_item': {
          const ps = record.snapshot.world.puzzleState;
          const itemState = ps.worldItems[msg.itemId];
          if (!itemState) return;
          if (player.carriedItem) {
            sendTo(ws, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: 'Hands full! Drop [Q] or place your carried item on the 2F Lounge table first.',
            });
            return;
          }
          if (msg.itemId === 'music_box' && !ps.chestOpened) return;
          if (itemState.location !== 'world' && !(msg.itemId === 'music_box' && itemState.location === 'chest' && ps.chestOpened)) {
            return;
          }
          itemState.location = 'carried';
          itemState.carrierId = player.id;
          player.carriedItem = msg.itemId;
          if (!ps.inspectedItems.includes(msg.itemId)) {
            ps.inspectedItems.push(msg.itemId);
          }
          const playerCarried = Object.fromEntries(
            Object.entries(record.snapshot.players).map(([pid, pl]) => [pid, pl.carriedItem])
          );
          broadcast(record, {
            type: 'world:updated',
            world: record.snapshot.world,
            playerCarried,
            toast: `${player.name} picked up an item. Carry it to the 2F Lounge table or press [Q] to drop.`,
          });
          break;
        }

        case 'world:drop_item': {
          const ps = record.snapshot.world.puzzleState;
          if (!player.carriedItem) return;
          const droppedId = player.carriedItem;
          const itemState = ps.worldItems[droppedId];
          if (itemState) {
            itemState.location = 'world';
            itemState.position = msg.position;
            itemState.carrierId = null;
          }
          player.carriedItem = null;
          const playerCarried = Object.fromEntries(
            Object.entries(record.snapshot.players).map(([pid, pl]) => [pid, pl.carriedItem])
          );
          broadcast(record, {
            type: 'world:updated',
            world: record.snapshot.world,
            playerCarried,
            toast: `${player.name} set the item down.`,
          });
          break;
        }

        case 'world:place_on_table': {
          const ps = record.snapshot.world.puzzleState;
          if (!player.carriedItem) return;
          const placingId = player.carriedItem;
          const prevOnTable = ps.loungeTableItem;
          if (prevOnTable && ps.worldItems[prevOnTable]) {
            ps.worldItems[prevOnTable].location = 'carried';
            ps.worldItems[prevOnTable].carrierId = player.id;
          }
          if (ps.worldItems[placingId]) {
            ps.worldItems[placingId].location = 'table';
            ps.worldItems[placingId].position = [-4.2, 4.09, 8.3];
            ps.worldItems[placingId].carrierId = null;
          }
          ps.loungeTableItem = placingId;
          player.carriedItem = prevOnTable;
          const playerCarried = Object.fromEntries(
            Object.entries(record.snapshot.players).map(([pid, pl]) => [pid, pl.carriedItem])
          );
          broadcast(record, {
            type: 'world:updated',
            world: record.snapshot.world,
            playerCarried,
            toast: `${player.name} placed the item on the Lounge table. Activate it to test Banette's reaction.`,
          });
          break;
        }

        case 'world:activate_table_item': {
          const ps = record.snapshot.world.puzzleState;
          if (!ps.loungeTableItem) return;
          const testedId = ps.loungeTableItem;
          if (testedId === 'music_box') {
            ps.musicBoxActivated = true;
            record.snapshot.banette.state = 'Calmed';
            record.snapshot.banette.animationMode = 'soothed';
            record.snapshot.banette.visibilityAlpha = 1;
            record.snapshot.banette.aggression = 0;
            record.snapshot.banette.position = [-4.2, 4.9, 9.4];
            record.snapshot.banette.yaw = Math.PI;
            if (record.snapshot.world.lights.ruang_santai) {
              record.snapshot.world.lights.ruang_santai.flickering = false;
            }
            broadcast(record, { type: 'banette:synced', banette: record.snapshot.banette });
            broadcast(record, {
              type: 'banette:event',
              event: { kind: 'music_box', position: [-4.2, 4.2, 8.3], roomId: 'ruang_santai' },
            });
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast:
                'The gentle lullaby fills the Lounge... Banette lowers its claws and listens peacefully.',
            });
          } else {
            // Wrong object! Banette becomes angry, lights flicker, nearby prop nudges, and sound escalates.
            ps.wrongObjectAttempts += 1;
            if (ps.worldItems[testedId]) {
              ps.worldItems[testedId].location = 'consumed';
              ps.worldItems[testedId].carrierId = null;
            }
            ps.loungeTableItem = null;
            if (record.snapshot.world.lights.ruang_santai) {
              record.snapshot.world.lights.ruang_santai.flickering = true;
              broadcast(record, {
                type: 'world:light_updated',
                roomId: 'ruang_santai',
                light: record.snapshot.world.lights.ruang_santai,
              });
            }
            const nudgeOffset = ps.wrongObjectAttempts % 2 === 0 ? 0.38 : -0.38;
            ps.movedProps.prop_aya_toy = [5.0 + nudgeOffset, 3.74, -7.8 + nudgeOffset * 0.5];
            record.snapshot.banette.state = 'Attack';
            record.snapshot.banette.animationMode = 'chase';
            record.snapshot.banette.aggression = 100;
            record.snapshot.banette.visibilityAlpha = 1;
            record.snapshot.banette.position = [-1.5, 4.9, 6.2];
            broadcast(record, { type: 'banette:synced', banette: record.snapshot.banette });
            broadcast(record, {
              type: 'banette:event',
              event: { kind: 'flicker', position: [-4.2, 6.2, 8.3], roomId: 'ruang_santai' },
            });
            broadcast(record, {
              type: 'banette:event',
              event: { kind: 'angry_roar', position: [-4.2, 4.8, 7.5], roomId: 'ruang_santai' },
            });
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: 'Wrong object! Banette shrieks in fury—lights surge and furniture shudders!',
            });
          }
          break;
        }

        case 'world:discover_phone_secret': {
          const ps = record.snapshot.world.puzzleState;
          if (!ps.phoneSecretFound) {
            ps.phoneSecretFound = true;
            broadcast(record, {
              type: 'world:updated',
              world: record.snapshot.world,
              toast: `${player.name} found the original owner's phone number on the fridge!`,
            });
          }
          break;
        }

        case 'world:call_owner': {
          const ps = record.snapshot.world.puzzleState;
          if (!ps.musicBoxActivated || !ps.phoneSecretFound || ps.ownerCalled) return;
          ps.ownerCalled = true;
          ps.reunionActive = true;
          broadcast(record, {
            type: 'world:updated',
            world: record.snapshot.world,
            toast:
              'Owner reached: "We never abandoned Banette! The movers missed the closet! I am coming right now!"',
          });
          record.reunionTimer = setTimeout(() => {
            if (record.snapshot.phase === 'playing') {
              record.snapshot.phase = 'ended';
              record.snapshot.endingType = 'true';
              broadcast(record, { type: 'game:ended', ending: 'true' });
            }
          }, 11_500);
          break;
        }

        case 'world:revive_player': {
          const target = record.snapshot.players[msg.targetPlayerId];
          if (target && target.incapacitated) {
            target.incapacitated = false;
            target.health = 50;
            target.fear = Math.max(25, target.fear - 30);
            broadcast(record, {
              type: 'player:damaged',
              targetPlayerId: target.id,
              health: target.health,
              incapacitated: false,
            });
          }
          break;
        }

        case 'world:prop_move': {
          record.snapshot.world.puzzleState.movedProps[msg.propId] = msg.position;
          broadcast(record, { type: 'world:updated', world: record.snapshot.world });
          break;
        }

        case 'world:trigger_ending': {
          if (record.snapshot.phase === 'playing' && msg.ending) {
            record.snapshot.phase = 'ended';
            record.snapshot.endingType = msg.ending;
            broadcast(record, { type: 'game:ended', ending: msg.ending });
          }
          break;
        }

        case 'banette:sync': {
          if (record.snapshot.hostId !== activePlayerId) return;
          if (record.snapshot.world.puzzleState.musicBoxActivated) return; // keep Calmed
          record.snapshot.banette = msg.banette;
          broadcast(record, { type: 'banette:synced', banette: msg.banette }, activePlayerId);
          break;
        }

        case 'banette:event': {
          if (record.snapshot.hostId !== activePlayerId) return;
          if (msg.event.kind === 'flicker' && record.snapshot.world.lights[msg.event.roomId]) {
            record.snapshot.world.lights[msg.event.roomId].flickering = true;
          }
          broadcast(record, { type: 'banette:event', event: msg.event }, activePlayerId);
          break;
        }

        case 'game:damage_player': {
          if (record.snapshot.hostId !== activePlayerId) return;
          const target = record.snapshot.players[msg.targetPlayerId];
          if (!target || target.incapacitated) return;
          target.health = Math.max(0, target.health - msg.amount);
          if (target.health <= 0) {
            target.incapacitated = true;
          }
          broadcast(record, {
            type: 'player:damaged',
            targetPlayerId: target.id,
            health: target.health,
            incapacitated: target.incapacitated,
          });
          checkTeamWipe(record);
          break;
        }
      }
    });

    ws.on('close', () => {
      if (activeRoomCode && activePlayerId) {
        handleDisconnect(activeRoomCode, activePlayerId);
      }
    });
  });

  function handleDisconnect(roomCode: string, playerId: string): void {
    const record = rooms.get(roomCode);
    if (!record) return;
    record.sockets.delete(playerId);
    const p = record.snapshot.players[playerId];
    if (p) {
      p.connected = false;
      p.isHost = false;
    }

    if (record.snapshot.hostId === playerId) {
      const nextConnected = Object.values(record.snapshot.players).find((pl) => pl.connected);
      if (nextConnected) {
        record.snapshot.hostId = nextConnected.id;
        nextConnected.isHost = true;
      }
    }

    broadcast(record, {
      type: 'player:left',
      playerId,
      connected: false,
      newHostId: record.snapshot.hostId,
    });

    checkTeamWipe(record);

    const anyConnected = Object.values(record.snapshot.players).some((pl) => pl.connected);
    if (!anyConnected) {
      record.cleanupTimer = setTimeout(() => {
        const latest = rooms.get(roomCode);
        if (latest && !Object.values(latest.snapshot.players).some((pl) => pl.connected)) {
          if (latest.reunionTimer) clearTimeout(latest.reunionTimer);
          rooms.delete(roomCode);
        }
      }, 120_000);
    }
  }

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Forgotten Companion server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
