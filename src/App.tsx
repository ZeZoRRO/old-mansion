import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialBanetteState,
  createInitialWorldState,
} from './shared/protocol.ts';
import type {
  BanetteSyncState,
  CandidateItemId,
  EndingType,
  EquipmentId,
  ParanormalEventPayload,
  PlayerState,
  RoomSnapshot,
  ServerMessage,
} from './shared/protocol.ts';
import { MansionCanvas } from './game/MansionCanvas.tsx';
import type { GameSettings, HudLiveStats } from './game/MansionCanvas.tsx';
import { HorrorAudioEngine } from './game/audioEngine.ts';
import { MultiplayerClient } from './game/networkClient.ts';
import { TitleAndLobby } from './components/TitleAndLobby.tsx';
import type { SavedProgress } from './components/TitleAndLobby.tsx';
import { GameHud } from './components/GameHud.tsx';
import { NotebookModal } from './components/NotebookModal.tsx';

const SAVE_STORAGE_KEY = 'forgotten_companion_save_v1';

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return { discoveredClues: [], phoneSecretFound: false, unlockedEndings: [] };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      discoveredClues: Array.isArray(parsed.discoveredClues) ? parsed.discoveredClues : [],
      phoneSecretFound: Boolean(parsed.phoneSecretFound),
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
    };
  } catch {
    return { discoveredClues: [], phoneSecretFound: false, unlockedEndings: [] };
  }
}

function getOrCreatePlayerId(): string {
  const key = 'hoenn_mansion_player_id';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = 'trn_' + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem(key, id);
  }
  return id;
}

function createSoloSnapshot(playerId: string, playerName: string): RoomSnapshot {
  return {
    roomCode: 'SOLO',
    hostId: playerId,
    phase: 'playing',
    endingType: null,
    startedAt: Date.now(),
    players: {
      [playerId]: {
        id: playerId,
        name: playerName || 'Trainer',
        color: '#F59E0B',
        ready: true,
        connected: true,
        isHost: true,
        position: [0, 0.25, 14.5],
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
      },
    },
    world: createInitialWorldState(),
    banette: createInitialBanetteState(),
  };
}

export default function App() {
  const selfId = useMemo(() => getOrCreatePlayerId(), []);
  const audioEngine = useMemo(() => new HorrorAudioEngine(), []);
  const incomingEventRef = useRef<ParanormalEventPayload | null>(null);
  const soloReunionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playerName, setPlayerName] = useState('Trainer');
  const [mode, setMode] = useState<'title' | 'lobby' | 'playing' | 'ended'>('title');
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  const [savedProgress, setSavedProgress] = useState<SavedProgress>(() => loadSavedProgress());

  const [snapshot, setSnapshot] = useState<RoomSnapshot>(() =>
    createSoloSnapshot(selfId, 'Trainer')
  );
  const [activeTool, setActiveTool] = useState<EquipmentId>('flashlight');
  const [isPaused, setIsPaused] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [inspectingClueId, setInspectingClueId] = useState<string | null>(null);
  const [inspectingItemId, setInspectingItemId] = useState<CandidateItemId | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [settings, setSettings] = useState<GameSettings>({
    graphics: 'medium',
    sensitivity: 0.5,
    volume: 0.75,
    muted: false,
  });

  const [hud, setHud] = useState<HudLiveStats>({
    health: 100,
    stamina: 100,
    fear: 0,
    sanity: 100,
    battery: 100,
    flashlightOn: true,
    uvOn: false,
    activeTool: 'flashlight',
    carriedItem: null,
    emfLevel: 1,
    currentRoomLabel: 'Front Porch',
    interactPrompt: null,
    pointerLocked: false,
    banetteAlert: null,
    incapacitated: false,
    spiritReply: null,
    reunionActive: false,
    musicBoxActivated: false,
    phoneSecretFound: false,
    cluesFound: 0,
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 4400);
  }, []);

  // Persist discovered clues, secret phone note, and unlocked endings
  useEffect(() => {
    setSavedProgress((prev) => {
      const nextClues = Array.from(
        new Set([...prev.discoveredClues, ...snapshot.world.collectedClues])
      );
      const nextPhone = prev.phoneSecretFound || snapshot.world.puzzleState.phoneSecretFound;
      const nextEndings =
        snapshot.endingType && !prev.unlockedEndings.includes(snapshot.endingType)
          ? [...prev.unlockedEndings, snapshot.endingType]
          : prev.unlockedEndings;

      if (
        nextClues.length === prev.discoveredClues.length &&
        nextPhone === prev.phoneSecretFound &&
        nextEndings.length === prev.unlockedEndings.length
      ) {
        return prev;
      }

      const updated: SavedProgress = {
        discoveredClues: nextClues,
        phoneSecretFound: nextPhone,
        unlockedEndings: nextEndings,
      };
      try {
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      return updated;
    });
  }, [
    snapshot.world.collectedClues,
    snapshot.world.puzzleState.phoneSecretFound,
    snapshot.endingType,
  ]);

  const resetSavedProgress = useCallback(() => {
    const empty: SavedProgress = {
      discoveredClues: [],
      phoneSecretFound: false,
      unlockedEndings: [],
    };
    setSavedProgress(empty);
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case 'room:snapshot':
          setSnapshot(msg.snapshot);
          setLobbyError(null);
          if (msg.snapshot.phase === 'lobby') setMode('lobby');
          else if (msg.snapshot.phase === 'playing') setMode('playing');
          else if (msg.snapshot.phase === 'ended') setMode('ended');
          break;
        case 'room:error':
          setLobbyError(msg.message);
          break;
        case 'player:joined':
          setSnapshot((prev) => ({
            ...prev,
            players: { ...prev.players, [msg.player.id]: msg.player },
          }));
          break;
        case 'player:left':
          setSnapshot((prev) => {
            const existing = prev.players[msg.playerId];
            const nextPlayers = { ...prev.players };
            if (existing) {
              nextPlayers[msg.playerId] = { ...existing, connected: false, isHost: false };
            }
            if (nextPlayers[msg.newHostId]) {
              nextPlayers[msg.newHostId] = { ...nextPlayers[msg.newHostId], isHost: true };
            }
            return { ...prev, hostId: msg.newHostId, players: nextPlayers };
          });
          break;
        case 'player:ready_changed':
          setSnapshot((prev) => {
            const existing = prev.players[msg.playerId];
            if (!existing) return prev;
            return {
              ...prev,
              players: {
                ...prev.players,
                [msg.playerId]: { ...existing, ready: msg.ready },
              },
            };
          });
          break;
        case 'player:transformed':
          setSnapshot((prev) => {
            const existing = prev.players[msg.playerId];
            if (!existing) return prev;
            return {
              ...prev,
              players: {
                ...prev.players,
                [msg.playerId]: { ...existing, ...msg.data },
              },
            };
          });
          break;
        case 'game:started':
          setMode('playing');
          setIsPaused(false);
          setNotebookOpen(false);
          break;
        case 'world:door_updated':
          setSnapshot((prev) => ({
            ...prev,
            world: {
              ...prev.world,
              doors: { ...prev.world.doors, [msg.doorId]: msg.door },
            },
          }));
          break;
        case 'world:light_updated':
          setSnapshot((prev) => ({
            ...prev,
            world: {
              ...prev.world,
              lights: { ...prev.world.lights, [msg.roomId]: msg.light },
            },
          }));
          break;
        case 'world:updated':
          setSnapshot((prev) => {
            const nextPlayers = { ...prev.players };
            if (msg.playerCarried) {
              for (const [pid, item] of Object.entries(msg.playerCarried)) {
                if (nextPlayers[pid]) {
                  nextPlayers[pid] = { ...nextPlayers[pid], carriedItem: item };
                }
              }
            }
            return { ...prev, world: msg.world, players: nextPlayers };
          });
          if (msg.toast) showToast(msg.toast);
          break;
        case 'banette:synced':
          setSnapshot((prev) => ({ ...prev, banette: msg.banette }));
          break;
        case 'banette:event':
          incomingEventRef.current = msg.event;
          break;
        case 'player:damaged':
          setSnapshot((prev) => {
            const p = prev.players[msg.targetPlayerId];
            if (!p) return prev;
            return {
              ...prev,
              players: {
                ...prev.players,
                [msg.targetPlayerId]: {
                  ...p,
                  health: msg.health,
                  incapacitated: msg.incapacitated,
                },
              },
            };
          });
          if (msg.targetPlayerId === selfId && msg.incapacitated) {
            showToast('Banette caught you!');
          }
          break;
        case 'game:ended':
          setSnapshot((prev) => ({ ...prev, phase: 'ended', endingType: msg.ending }));
          setMode('ended');
          break;
      }
    },
    [selfId, showToast]
  );

  const netClient = useMemo(
    () => new MultiplayerClient(handleServerMessage, setWsConnected),
    [handleServerMessage]
  );

  useEffect(() => {
    return () => {
      if (soloReunionTimerRef.current) clearTimeout(soloReunionTimerRef.current);
      netClient.disconnect();
      audioEngine.dispose();
    };
  }, [netClient, audioEngine]);

  // Global Tab (Notebook) and Esc (Pause) keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode !== 'playing') return;
      if (e.code === 'Tab') {
        e.preventDefault();
        if (inspectingClueId) {
          setInspectingClueId(null);
          return;
        }
        if (inspectingItemId) {
          setInspectingItemId(null);
          return;
        }
        setNotebookOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (inspectingClueId) {
          setInspectingClueId(null);
        } else if (inspectingItemId) {
          setInspectingItemId(null);
        } else if (notebookOpen) {
          setNotebookOpen(false);
        } else {
          setIsPaused((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, notebookOpen, inspectingClueId, inspectingItemId]);

  const startSolo = () => {
    if (soloReunionTimerRef.current) {
      clearTimeout(soloReunionTimerRef.current);
      soloReunionTimerRef.current = null;
    }
    audioEngine.init();
    netClient.disconnect();
    setIsMultiplayer(false);
    setSnapshot(createSoloSnapshot(selfId, playerName));
    setIsPaused(false);
    setNotebookOpen(false);
    setInspectingClueId(null);
    setInspectingItemId(null);
    setMode('playing');
  };

  const createRoom = () => {
    audioEngine.init();
    setIsMultiplayer(true);
    setLobbyError(null);
    netClient.connect({ type: 'room:create', playerId: selfId, playerName });
  };

  const joinRoom = (code: string) => {
    audioEngine.init();
    setIsMultiplayer(true);
    setLobbyError(null);
    netClient.connect({ type: 'room:join', roomCode: code, playerId: selfId, playerName });
  };

  const leaveSession = () => {
    if (soloReunionTimerRef.current) {
      clearTimeout(soloReunionTimerRef.current);
      soloReunionTimerRef.current = null;
    }
    if (isMultiplayer) {
      netClient.send({ type: 'room:leave' });
      netClient.disconnect();
    }
    setIsMultiplayer(false);
    setIsPaused(false);
    setNotebookOpen(false);
    setInspectingClueId(null);
    setInspectingItemId(null);
    setSnapshot(createSoloSnapshot(selfId, playerName));
    setMode('title');
  };

  const restartSession = () => {
    if (isMultiplayer) {
      netClient.send({ type: 'room:restart' });
    } else {
      startSolo();
    }
  };

  const actions = useMemo(
    () => ({
      toggleDoor: (doorId: string) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:toggle_door', doorId });
        } else {
          setSnapshot((prev) => {
            const d = prev.world.doors[doorId];
            if (!d) return prev;
            if (d.isLocked) {
              if (d.requiredKeyId && prev.world.collectedKeys.includes(d.requiredKeyId)) {
                showToast('Door unlocked.');
                return {
                  ...prev,
                  world: {
                    ...prev.world,
                    doors: {
                      ...prev.world.doors,
                      [doorId]: { ...d, isLocked: false, isOpen: true },
                    },
                  },
                };
              }
              return prev;
            }
            return {
              ...prev,
              world: {
                ...prev.world,
                doors: { ...prev.world.doors, [doorId]: { ...d, isOpen: !d.isOpen } },
              },
            };
          });
        }
      },
      toggleLight: (roomId: string) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:toggle_light', roomId });
        } else {
          setSnapshot((prev) => {
            const l = prev.world.lights[roomId];
            if (!l) return prev;
            return {
              ...prev,
              world: {
                ...prev.world,
                lights: { ...prev.world.lights, [roomId]: { ...l, isOn: !l.isOn } },
              },
            };
          });
        }
      },
      collectClue: (clueId: string) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:collect_clue', clueId });
        } else {
          setSnapshot((prev) => {
            if (prev.world.collectedClues.includes(clueId)) return prev;
            showToast('Clue logged in Investigation Notebook.');
            return {
              ...prev,
              world: {
                ...prev.world,
                collectedClues: [...prev.world.collectedClues, clueId],
                clueHistory: {
                  ...prev.world.clueHistory,
                  [clueId]: { foundBy: playerName || 'Trainer', foundAt: Date.now() },
                },
              },
            };
          });
        }
      },
      collectKey: (keyId: string) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:collect_key', keyId });
        } else {
          setSnapshot((prev) => {
            if (prev.world.collectedKeys.includes(keyId)) return prev;
            showToast('Picked up a mansion key.');
            return {
              ...prev,
              world: {
                ...prev.world,
                collectedKeys: [...prev.world.collectedKeys, keyId],
              },
            };
          });
        }
      },
      revealUv: (markId: string) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:reveal_uv', markId });
        } else {
          setSnapshot((prev) => {
            if (prev.world.uvMarksRevealed.includes(markId)) return prev;
            showToast('UV markings uncovered & logged.');
            return {
              ...prev,
              world: {
                ...prev.world,
                uvMarksRevealed: [...prev.world.uvMarksRevealed, markId],
              },
            };
          });
        }
      },
      addPhoto: (subject: string, room: string, caption: string) => {
        const photo = {
          id: `ph_${subject.toLowerCase().replace(/\W+/g, '_')}`,
          subject,
          room,
          caption,
          takenBy: playerName,
          timestamp: Date.now(),
        };
        if (isMultiplayer) {
          netClient.send({ type: 'world:add_photo', photo });
        } else {
          setSnapshot((prev) => {
            if (prev.world.photos.some((p) => p.id === photo.id)) return prev;
            showToast(`Photo saved: ${subject}`);
            return { ...prev, world: { ...prev.world, photos: [...prev.world.photos, photo] } };
          });
        }
      },
      addAudio: (title: string, room: string, transcript: string) => {
        const audio = {
          id: `au_${Date.now()}`,
          title,
          room,
          transcript,
          capturedBy: playerName,
          timestamp: Date.now(),
        };
        if (isMultiplayer) {
          netClient.send({ type: 'world:add_audio', audio });
        } else {
          setSnapshot((prev) => {
            showToast(`Audio logged: ${title}`);
            return {
              ...prev,
              world: { ...prev.world, audioLogs: [...prev.world.audioLogs, audio] },
            };
          });
        }
      },
      spiritResponse: (responseId: string) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:spirit_response', responseId });
        } else {
          setSnapshot((prev) => {
            if (prev.world.spiritResponses.includes(responseId)) return prev;
            return {
              ...prev,
              world: {
                ...prev.world,
                spiritResponses: [...prev.world.spiritResponses, responseId],
              },
            };
          });
        }
      },
      openChest: () => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:open_chest' });
        } else {
          setSnapshot((prev) => {
            const ps = prev.world.puzzleState;
            if (ps.chestOpened) return prev;
            if (!prev.world.collectedKeys.includes('key_chest')) {
              showToast('The antique chest is locked. Find the Antique Brass Chest Key.');
              return prev;
            }
            const nextWorldItems = { ...ps.worldItems };
            if (nextWorldItems.music_box?.location === 'chest') {
              nextWorldItems.music_box = { ...nextWorldItems.music_box, location: 'world' };
            }
            showToast('Unlocked the storage chest! Inside lies an antique wooden music box.');
            return {
              ...prev,
              world: {
                ...prev.world,
                puzzleState: {
                  ...ps,
                  chestUnlocked: true,
                  chestOpened: true,
                  worldItems: nextWorldItems,
                },
              },
            };
          });
        }
      },
      inspectItem: (itemId: CandidateItemId) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:inspect_item', itemId });
        } else {
          setSnapshot((prev) => {
            const ps = prev.world.puzzleState;
            if (ps.inspectedItems.includes(itemId)) return prev;
            return {
              ...prev,
              world: {
                ...prev.world,
                puzzleState: { ...ps, inspectedItems: [...ps.inspectedItems, itemId] },
              },
            };
          });
        }
      },
      pickupItem: (itemId: CandidateItemId) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:pickup_item', itemId });
        } else {
          setSnapshot((prev) => {
            const selfP = prev.players[selfId];
            const ps = prev.world.puzzleState;
            const st = ps.worldItems[itemId];
            if (!selfP || !st) return prev;
            if (selfP.carriedItem) {
              showToast('Hands full! Drop [Q] or place your carried item on the Lounge table first.');
              return prev;
            }
            if (itemId === 'music_box' && !ps.chestOpened) return prev;
            if (st.location !== 'world' && !(itemId === 'music_box' && st.location === 'chest' && ps.chestOpened)) {
              return prev;
            }
            const nextWorldItems = {
              ...ps.worldItems,
              [itemId]: { ...st, location: 'carried' as const, carrierId: selfId },
            };
            const nextInspected = ps.inspectedItems.includes(itemId)
              ? ps.inspectedItems
              : [...ps.inspectedItems, itemId];
            showToast('Picked up item. Carry it to the 2F Lounge small table or press [Q] to drop.');
            return {
              ...prev,
              players: { ...prev.players, [selfId]: { ...selfP, carriedItem: itemId } },
              world: {
                ...prev.world,
                puzzleState: { ...ps, worldItems: nextWorldItems, inspectedItems: nextInspected },
              },
            };
          });
        }
      },
      dropItem: (position: [number, number, number]) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:drop_item', position });
        } else {
          setSnapshot((prev) => {
            const selfP = prev.players[selfId];
            const ps = prev.world.puzzleState;
            if (!selfP?.carriedItem) return prev;
            const droppedId = selfP.carriedItem;
            const prevItem = ps.worldItems[droppedId];
            const nextWorldItems = prevItem
              ? {
                  ...ps.worldItems,
                  [droppedId]: { ...prevItem, location: 'world' as const, position, carrierId: null },
                }
              : ps.worldItems;
            showToast('Set the item down.');
            return {
              ...prev,
              players: { ...prev.players, [selfId]: { ...selfP, carriedItem: null } },
              world: { ...prev.world, puzzleState: { ...ps, worldItems: nextWorldItems } },
            };
          });
        }
      },
      placeOnTable: () => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:place_on_table' });
        } else {
          setSnapshot((prev) => {
            const selfP = prev.players[selfId];
            const ps = prev.world.puzzleState;
            if (!selfP || !selfP.carriedItem) return prev;
            const placingId = selfP.carriedItem;
            const prevOnTable = ps.loungeTableItem;
            const nextWorldItems = { ...ps.worldItems };
            if (prevOnTable && nextWorldItems[prevOnTable]) {
              nextWorldItems[prevOnTable] = {
                ...nextWorldItems[prevOnTable],
                location: 'carried',
                carrierId: selfId,
              };
            }
            if (nextWorldItems[placingId]) {
              nextWorldItems[placingId] = {
                ...nextWorldItems[placingId],
                location: 'table',
                position: [-4.2, 4.09, 8.3],
                carrierId: null,
              };
            }
            showToast('Placed item on the Lounge table. Press [E] again to activate it.');
            return {
              ...prev,
              players: { ...prev.players, [selfId]: { ...selfP, carriedItem: prevOnTable } },
              world: {
                ...prev.world,
                puzzleState: { ...ps, worldItems: nextWorldItems, loungeTableItem: placingId },
              },
            };
          });
        }
      },
      activateTableItem: () => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:activate_table_item' });
        } else {
          setSnapshot((prev) => {
            const ps = prev.world.puzzleState;
            if (!ps.loungeTableItem) return prev;
            const testedId = ps.loungeTableItem;
            if (testedId === 'music_box') {
              showToast(
                'The gentle lullaby fills the Lounge... Banette lowers its claws and listens peacefully.'
              );
              return {
                ...prev,
                banette: {
                  ...prev.banette,
                  state: 'Calmed',
                  animationMode: 'soothed',
                  visibilityAlpha: 1,
                  aggression: 0,
                  position: [-4.2, 4.9, 9.4],
                  yaw: Math.PI,
                },
                world: {
                  ...prev.world,
                  lights: {
                    ...prev.world.lights,
                    ruang_santai: { ...prev.world.lights.ruang_santai, flickering: false },
                  },
                  puzzleState: { ...ps, musicBoxActivated: true },
                },
              };
            }
            const nextAttempts = ps.wrongObjectAttempts + 1;
            const nudgeOffset = nextAttempts % 2 === 0 ? 0.38 : -0.38;
            const nextWorldItems = {
              ...ps.worldItems,
              [testedId]: { ...ps.worldItems[testedId], location: 'consumed' as const, carrierId: null },
            };
            showToast('Wrong object! Banette shrieks in fury—lights surge and furniture shudders!');
            return {
              ...prev,
              banette: {
                ...prev.banette,
                state: 'Attack',
                animationMode: 'chase',
                aggression: 100,
                visibilityAlpha: 1,
                position: [-1.5, 4.9, 6.2],
              },
              world: {
                ...prev.world,
                lights: {
                  ...prev.world.lights,
                  ruang_santai: { ...prev.world.lights.ruang_santai, flickering: true },
                },
                puzzleState: {
                  ...ps,
                  worldItems: nextWorldItems,
                  wrongObjectAttempts: nextAttempts,
                  loungeTableItem: null,
                  movedProps: {
                    ...ps.movedProps,
                    prop_aya_toy: [5.0 + nudgeOffset, 3.74, -7.8 + nudgeOffset * 0.5],
                  },
                },
              },
            };
          });
        }
      },
      discoverPhoneSecret: () => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:discover_phone_secret' });
        } else {
          setSnapshot((prev) => {
            if (prev.world.puzzleState.phoneSecretFound) return prev;
            showToast("Found the original owner's forwarding phone number!");
            return {
              ...prev,
              world: {
                ...prev.world,
                puzzleState: { ...prev.world.puzzleState, phoneSecretFound: true },
              },
            };
          });
        }
      },
      callOwner: () => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:call_owner' });
        } else {
          setSnapshot((prev) => {
            const ps = prev.world.puzzleState;
            if (!ps.musicBoxActivated || !ps.phoneSecretFound || ps.ownerCalled) return prev;
            showToast(
              'Owner reached: "We never abandoned Banette! The movers missed the closet! I am coming right now!"'
            );
            if (soloReunionTimerRef.current) clearTimeout(soloReunionTimerRef.current);
            soloReunionTimerRef.current = setTimeout(() => {
              setSnapshot((cur) =>
                cur.phase === 'playing' ? { ...cur, phase: 'ended', endingType: 'true' } : cur
              );
              setMode('ended');
            }, 11_500);
            return {
              ...prev,
              world: {
                ...prev.world,
                puzzleState: { ...ps, ownerCalled: true, reunionActive: true },
              },
            };
          });
        }
      },
      revivePlayer: (targetPlayerId: string) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:revive_player', targetPlayerId });
        }
      },
      propMove: (propId: string, pos: [number, number, number]) => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:prop_move', propId, position: pos });
        } else {
          setSnapshot((prev) => ({
            ...prev,
            world: {
              ...prev.world,
              puzzleState: {
                ...prev.world.puzzleState,
                movedProps: { ...prev.world.puzzleState.movedProps, [propId]: pos },
              },
            },
          }));
        }
      },
      triggerEnding: (ending: 'bad' | 'good') => {
        if (isMultiplayer) {
          netClient.send({ type: 'world:trigger_ending', ending });
        } else {
          setSnapshot((prev) => ({ ...prev, phase: 'ended', endingType: ending }));
          setMode('ended');
        }
      },
      syncTransform: (
        data: Omit<PlayerState, 'id' | 'name' | 'color' | 'ready' | 'connected' | 'isHost'>
      ) => {
        if (isMultiplayer) {
          netClient.send({ type: 'player:transform', ...data });
        } else {
          setSnapshot((prev) => {
            const p = prev.players[selfId];
            if (!p) return prev;
            const { carriedItem: _ignore, ...rest } = data;
            return {
              ...prev,
              players: { ...prev.players, [selfId]: { ...p, ...rest } },
            };
          });
        }
      },
      syncBanette: (banette: BanetteSyncState) => {
        if (isMultiplayer) {
          netClient.send({ type: 'banette:sync', banette });
        } else {
          setSnapshot((prev) =>
            prev.world.puzzleState.musicBoxActivated ? prev : { ...prev, banette }
          );
        }
      },
      emitParanormalEvent: (event: ParanormalEventPayload) => {
        if (isMultiplayer) {
          netClient.send({ type: 'banette:event', event });
        }
      },
      damagePlayer: (targetPlayerId: string, amount: number) => {
        if (isMultiplayer) {
          netClient.send({ type: 'game:damage_player', targetPlayerId, amount });
        } else {
          setSnapshot((prev) => {
            const p = prev.players[targetPlayerId];
            if (!p) return prev;
            const nh = Math.max(0, p.health - amount);
            const dead = nh <= 0;
            if (dead) {
              setMode('ended');
              return {
                ...prev,
                phase: 'ended',
                endingType: 'bad',
                players: {
                  ...prev.players,
                  [targetPlayerId]: { ...p, health: 0, incapacitated: true },
                },
              };
            }
            showToast('Banette struck you! Break line of sight!');
            return {
              ...prev,
              players: {
                ...prev.players,
                [targetPlayerId]: { ...p, health: nh },
              },
            };
          });
        }
      },
    }),
    [isMultiplayer, netClient, playerName, selfId, showToast]
  );

  const effectivePaused =
    isPaused || notebookOpen || Boolean(inspectingClueId) || Boolean(inspectingItemId);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#090A0F]">
      <MansionCanvas
        mode={mode}
        isPaused={effectivePaused}
        snapshot={snapshot}
        selfId={selfId}
        settings={settings}
        audioEngine={audioEngine}
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        onHudUpdate={setHud}
        onInspectClue={setInspectingClueId}
        onInspectItem={setInspectingItemId}
        onToast={showToast}
        onAction={actions}
        incomingEventRef={incomingEventRef}
      />

      {(mode === 'title' || mode === 'lobby') && (
        <TitleAndLobby
          mode={mode}
          playerName={playerName}
          onChangeName={setPlayerName}
          onStartSolo={startSolo}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onToggleReady={() => {
            const self = snapshot.players[selfId];
            if (self) netClient.send({ type: 'room:ready', ready: !self.ready });
          }}
          onHostStart={() => netClient.send({ type: 'room:start' })}
          onLeaveLobby={leaveSession}
          snapshot={snapshot}
          selfId={selfId}
          lobbyError={lobbyError}
          wsConnected={wsConnected}
          settings={settings}
          onChangeSettings={setSettings}
          savedProgress={savedProgress}
          onResetSavedProgress={resetSavedProgress}
        />
      )}

      {(mode === 'playing' || mode === 'ended') && (
        <GameHud
          hud={hud}
          snapshot={snapshot}
          selfId={selfId}
          isPaused={isPaused}
          inspectingClueId={inspectingClueId}
          inspectingItemId={inspectingItemId}
          toastMessage={toastMessage}
          ending={mode === 'ended' ? snapshot.endingType : null}
          unlockedEndings={savedProgress.unlockedEndings}
          settings={settings}
          onSelectTool={setActiveTool}
          onCloseInspectClue={() => setInspectingClueId(null)}
          onCloseInspectItem={() => setInspectingItemId(null)}
          onInspectCarriedItem={() => {
            const selfItem = snapshot.players[selfId]?.carriedItem ?? hud.carriedItem;
            if (selfItem) {
              actions.inspectItem(selfItem);
              setInspectingItemId(selfItem);
            }
          }}
          onDropCarriedItem={() => {
            const selfP = snapshot.players[selfId];
            if (selfP?.carriedItem) {
              const floorY = selfP.position[1] >= 2.8 ? 3.63 : 0.03;
              const dropX = selfP.position[0] - Math.sin(selfP.yaw) * 0.65;
              const dropZ = selfP.position[2] - Math.cos(selfP.yaw) * 0.65;
              actions.dropItem([dropX, floorY, dropZ]);
            }
          }}
          onResume={() => setIsPaused(false)}
          onLeaveSession={leaveSession}
          onRestartSession={restartSession}
          onChangeSettings={setSettings}
          onOpenNotebook={() => setNotebookOpen(true)}
        />
      )}

      {notebookOpen && mode === 'playing' && (
        <NotebookModal
          world={snapshot.world}
          currentRoomLabel={hud.currentRoomLabel}
          persistedClues={savedProgress.discoveredClues}
          onClose={() => setNotebookOpen(false)}
        />
      )}
    </main>
  );
}
