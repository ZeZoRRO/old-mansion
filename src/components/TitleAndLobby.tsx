import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { RoomSnapshot } from '../shared/protocol.ts';
import type { GameSettings } from '../game/MansionCanvas.tsx';

export interface SavedProgress {
  discoveredClues: string[];
  phoneSecretFound: boolean;
  unlockedEndings: Array<'bad' | 'good' | 'true'>;
}

interface TitleAndLobbyProps {
  mode: 'title' | 'lobby';
  playerName: string;
  onChangeName: (name: string) => void;
  onStartSolo: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onToggleReady: () => void;
  onHostStart: () => void;
  onLeaveLobby: () => void;
  snapshot: RoomSnapshot;
  selfId: string;
  lobbyError: string | null;
  wsConnected: boolean;
  settings: GameSettings;
  onChangeSettings: (next: GameSettings) => void;
  savedProgress: SavedProgress;
  onResetSavedProgress: () => void;
}

export function TitleAndLobby({
  mode,
  playerName,
  onChangeName,
  onStartSolo,
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onHostStart,
  onLeaveLobby,
  snapshot,
  selfId,
  lobbyError,
  wsConnected,
  settings,
  onChangeSettings,
  savedProgress,
  onResetSavedProgress,
}: TitleAndLobbyProps) {
  const [subPanel, setSubPanel] = useState<'none' | 'multiplayer' | 'settings' | 'credits'>('none');
  const [joinCode, setJoinCode] = useState('');

  if (mode === 'lobby') {
    const players = Object.values(snapshot.players);
    const self = snapshot.players[selfId];
    const isHost = snapshot.hostId === selfId;
    const allReady = players.filter((p) => p.connected).every((p) => p.ready || p.isHost);

    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center p-6 bg-[#090A0F]/80">
        <div className="w-full max-w-2xl bg-[#12141D] border border-white/10 rounded-lg p-8 shadow-2xl">
          <div className="flex items-start justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <p className="text-xs tracking-wider text-[#A19B91] uppercase">
                Pokémon Trainers · Paranormal Case Briefing
              </p>
              <h2 className="mt-1 text-2xl font-display font-bold text-[#E6DFD3]">
                Mansion Staging Lobby
              </h2>
            </div>
            <div className="text-right">
              <div className="text-xs text-[#A19B91]">Room Code</div>
              <div className="mt-1 text-2xl font-mono-tech font-semibold tracking-widest text-[#F59E0B]">
                {snapshot.roomCode}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#A19B91] pb-1">
              <span>Connected Trainers ({players.filter((p) => p.connected).length} / 4)</span>
              <span>{wsConnected ? 'Server Sync Active' : 'Connecting...'}</span>
            </div>
            {players.map((pl) => (
              <div
                key={pl.id}
                className="flex items-center justify-between px-4 py-3 bg-[#191C28] border border-white/5 rounded"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="inline-block w-3 h-3 rounded-sm"
                    style={{ backgroundColor: pl.color }}
                  />
                  <span className="font-medium text-[#E6DFD3]">
                    {pl.name}
                    {pl.id === selfId ? ' (You)' : ''}
                  </span>
                  {pl.isHost && (
                    <span className="text-xs text-[#F59E0B] font-mono-tech">· Host</span>
                  )}
                </div>
                <div className="text-sm font-medium">
                  {!pl.connected ? (
                    <span className="text-[#78716C]">Disconnected</span>
                  ) : pl.isHost ? (
                    <span className="text-[#F59E0B]">Lead Trainer</span>
                  ) : pl.ready ? (
                    <span className="text-[#34D399]">Ready</span>
                  ) : (
                    <span className="text-[#A19B91]">Not Ready</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {lobbyError && (
            <p className="mt-4 text-sm text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/25 px-3 py-2 rounded">
              {lobbyError}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between gap-4 pt-5 border-t border-white/10">
            <button
              onClick={onLeaveLobby}
              className="px-4 py-2.5 text-sm font-medium text-[#A19B91] hover:text-[#E6DFD3] bg-[#1C1F2B] border border-white/10 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Leave Lobby
            </button>

            <div className="flex items-center gap-3">
              {!isHost && self && (
                <button
                  onClick={onToggleReady}
                  className={`px-5 py-2.5 text-sm font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    self.ready
                      ? 'bg-[#34D399] text-[#090A0F]'
                      : 'bg-[#1C1F2B] text-[#E6DFD3] border border-white/15 hover:border-white/30'
                  }`}
                >
                  {self.ready ? 'Ready' : 'Mark Ready'}
                </button>
              )}
              {isHost && (
                <button
                  onClick={onHostStart}
                  disabled={!allReady}
                  className="px-6 py-2.5 text-sm font-semibold rounded bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Start Investigation
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-14 pointer-events-none">
      {/* Top right quick audio mute */}
      <div className="flex justify-end pointer-events-auto">
        <button
          onClick={() => onChangeSettings({ ...settings, muted: !settings.muted })}
          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#E6DFD3] bg-[#12141D]/90 border border-white/10 rounded hover:border-white/25 transition-colors cursor-pointer"
          aria-label="Toggle audio mute"
        >
          {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{settings.muted ? 'Audio Muted' : 'Audio On'}</span>
        </button>
      </div>

      {/* Left-aligned clean Title Lockup */}
      <div className="max-w-xl pointer-events-auto">
        <div className="flex items-center gap-3 mb-3">
          <svg
            width="38"
            height="38"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="20" cy="20" r="18" fill="#181526" stroke="#8B5CF6" strokeWidth="1.5" />
            <ellipse cx="14" cy="16" rx="3.2" ry="2.2" fill="#EF4444" />
            <ellipse cx="26" cy="16" rx="3.2" ry="2.2" fill="#EF4444" />
            <rect x="11" y="24" width="18" height="3.5" rx="1" fill="#F59E0B" />
            <path d="M14 23V28.5M18 23V28.5M22 23V28.5M26 23V28.5" stroke="#181526" strokeWidth="1.6" />
          </svg>
          <span className="text-xs font-medium tracking-widest text-[#A19B91] uppercase">
            Hoenn Region · The Forgotten Companion
          </span>
        </div>

        <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-[#E6DFD3] leading-tight text-balance">
          Pokémon: The Haunted Old Mansion
        </h1>
        <p className="mt-3 text-sm md:text-base text-[#B6B0A6] max-w-md leading-relaxed">
          Reports say a hostile Banette haunts this abandoned Hoenn estate. As Pokémon Trainers, investigate its two floors, gather the five clues, and uncover what happened here.
        </p>

        {(savedProgress.discoveredClues.length > 0 || savedProgress.unlockedEndings.length > 0) && (
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#A19B91] font-mono-tech tabular-nums">
            <span>Saved Clues: {savedProgress.discoveredClues.length}/5</span>
            <span>
              Endings: {savedProgress.unlockedEndings.length > 0 ? savedProgress.unlockedEndings.map((e) => e.toUpperCase()).join(' · ') : 'None'}
            </span>
            <button
              onClick={onResetSavedProgress}
              className="text-[#F59E0B] hover:underline cursor-pointer"
            >
              Reset Save
            </button>
          </div>
        )}

        {subPanel === 'none' && (
          <div className="mt-7 flex flex-col gap-2.5 max-w-xs">
            <button
              onClick={onStartSolo}
              className="w-full px-5 py-3 text-left text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded transition-colors cursor-pointer"
            >
              New Investigation (Solo)
            </button>
            <button
              onClick={() => setSubPanel('multiplayer')}
              className="w-full px-5 py-3 text-left text-sm font-semibold text-[#E6DFD3] bg-[#12141D]/92 hover:bg-[#1C1F2B] border border-white/15 rounded transition-colors cursor-pointer"
            >
              Multiplayer Co-op (1–4 Trainers)
            </button>
            <div className="flex gap-2.5">
              <button
                onClick={() => setSubPanel('settings')}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-[#B6B0A6] hover:text-[#E6DFD3] bg-[#12141D]/92 border border-white/10 rounded transition-colors cursor-pointer"
              >
                Settings
              </button>
              <button
                onClick={() => setSubPanel('credits')}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-[#B6B0A6] hover:text-[#E6DFD3] bg-[#12141D]/92 border border-white/10 rounded transition-colors cursor-pointer"
              >
                Credits
              </button>
            </div>
          </div>
        )}

        {subPanel === 'multiplayer' && (
          <div className="mt-6 bg-[#12141D]/95 border border-white/15 rounded-lg p-5 space-y-4 max-w-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold text-[#E6DFD3]">Co-op Lobby</h3>
              <button
                onClick={() => setSubPanel('none')}
                className="text-xs text-[#A19B91] hover:text-white cursor-pointer"
              >
                Back
              </button>
            </div>
            <div>
              <label className="block text-xs text-[#A19B91] mb-1">Trainer Name</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => onChangeName(e.target.value)}
                maxLength={18}
                placeholder="Trainer"
                className="w-full px-3 py-2 text-sm bg-[#090A0F] border border-white/15 rounded text-[#E6DFD3] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <button
              onClick={onCreateRoom}
              className="w-full py-2.5 text-sm font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded transition-colors cursor-pointer"
            >
              Create Private Room
            </button>

            <div className="pt-2 border-t border-white/10">
              <label className="block text-xs text-[#A19B91] mb-1">Join with 6-Char Room Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="ABC123"
                  className="flex-1 px-3 py-2 text-sm font-mono-tech uppercase tracking-widest bg-[#090A0F] border border-white/15 rounded text-[#E6DFD3] focus:outline-none focus:border-[#F59E0B]"
                />
                <button
                  onClick={() => onJoinRoom(joinCode)}
                  disabled={joinCode.trim().length < 4}
                  className="px-4 py-2 text-sm font-semibold bg-[#1C1F2B] hover:bg-[#272B3B] disabled:opacity-45 border border-white/15 rounded text-[#E6DFD3] cursor-pointer"
                >
                  Join
                </button>
              </div>
            </div>
            {lobbyError && <p className="text-xs text-[#EF4444]">{lobbyError}</p>}
          </div>
        )}

        {subPanel === 'settings' && (
          <div className="mt-6 bg-[#12141D]/95 border border-white/15 rounded-lg p-5 space-y-4 max-w-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold text-[#E6DFD3]">Settings</h3>
              <button
                onClick={() => setSubPanel('none')}
                className="text-xs text-[#A19B91] hover:text-white cursor-pointer"
              >
                Back
              </button>
            </div>
            <div>
              <label className="block text-xs text-[#A19B91] mb-1.5">Graphics Preset</label>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => onChangeSettings({ ...settings, graphics: tier })}
                    className={`py-1.5 text-xs font-medium capitalize rounded border cursor-pointer ${
                      settings.graphics === tier
                        ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white'
                        : 'bg-[#090A0F] border-white/10 text-[#A19B91]'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="flex justify-between text-xs text-[#A19B91] mb-1">
                <span>Mouse Sensitivity</span>
                <span className="font-mono-tech tabular-nums">
                  {Math.round(settings.sensitivity * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={settings.sensitivity}
                onChange={(e) =>
                  onChangeSettings({ ...settings, sensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-[#8B5CF6]"
              />
            </div>
            <div>
              <label className="flex justify-between text-xs text-[#A19B91] mb-1">
                <span>Master Volume</span>
                <span className="font-mono-tech tabular-nums">
                  {Math.round(settings.volume * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) =>
                  onChangeSettings({ ...settings, volume: parseFloat(e.target.value) })
                }
                className="w-full accent-[#8B5CF6]"
              />
            </div>
          </div>
        )}

        {subPanel === 'credits' && (
          <div className="mt-6 bg-[#12141D]/95 border border-white/15 rounded-lg p-5 space-y-2.5 max-w-sm text-sm text-[#B6B0A6]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold text-[#E6DFD3]">Credits</h3>
              <button
                onClick={() => setSubPanel('none')}
                className="text-xs text-[#A19B91] hover:text-white cursor-pointer"
              >
                Back
              </button>
            </div>
            <p>
              Pokémon: The Forgotten Companion — a Hoenn psychological mystery tribute inspired by Pokémon Gen 3, Phasmophobia, and classic survival horror.
            </p>
            <p className="text-xs text-[#78716C]">
              3D Engine: Three.js WebGL · Spatial Audio: Web Audio HRTF · Co-op Sync: WebSockets
            </p>
          </div>
        )}
      </div>

      {/* Single flat control-hint line */}
      <div className="text-xs text-[#A19B91] font-mono-tech tracking-wide">
        WASD Move · Shift Sprint · Ctrl Crouch · E Interact · I Inspect · Q Drop · F Flashlight · G Use Gear · Tab Notebook · Esc Pause
      </div>
    </div>
  );
}
