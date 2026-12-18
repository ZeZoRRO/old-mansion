import {
  BookOpen,
  Camera,
  Eye,
  Flashlight,
  Hand,
  Mic,
  PackageOpen,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {
  CandidateItemId,
  CarryableItemId,
  EndingType,
  EquipmentId,
  RoomSnapshot,
} from '../shared/protocol.ts';
import type { GameSettings, HudLiveStats } from '../game/MansionCanvas.tsx';
import {
  CANDIDATE_ITEM_MAP,
  CLUE_DEFINITIONS,
  getCandidateItemLabel,
  SECRET_PHONE_NOTE,
} from '../game/storyData.ts';

interface GameHudProps {
  hud: HudLiveStats;
  snapshot: RoomSnapshot;
  selfId: string;
  isPaused: boolean;
  inspectingClueId: string | null;
  inspectingItemId: CandidateItemId | null;
  toastMessage: string | null;
  ending: EndingType;
  unlockedEndings: Array<'bad' | 'good' | 'true'>;
  settings: GameSettings;
  onSelectTool: (tool: EquipmentId) => void;
  onCloseInspectClue: () => void;
  onCloseInspectItem: () => void;
  onInspectCarriedItem: () => void;
  onDropCarriedItem: () => void;
  onResume: () => void;
  onLeaveSession: () => void;
  onRestartSession: () => void;
  onChangeSettings: (next: GameSettings) => void;
  onOpenNotebook: () => void;
}

const TOOLS: Array<{ id: EquipmentId; key: string; label: string; icon: typeof Flashlight }> = [
  { id: 'flashlight', key: '1', label: 'Flashlight', icon: Flashlight },
  { id: 'emf', key: '2', label: 'EMF', icon: Zap },
  { id: 'uv', key: '3', label: 'UV Light', icon: Sparkles },
  { id: 'spiritbox', key: '4', label: 'Spirit Box', icon: Radio },
  { id: 'recorder', key: '5', label: 'Recorder', icon: Mic },
  { id: 'camera', key: '6', label: 'Camera', icon: Camera },
  { id: 'hand', key: '7', label: 'Hands', icon: Hand },
];

function getCarriedItemLabel(item: CarryableItemId): string {
  return getCandidateItemLabel(item);
}

export function GameHud({
  hud,
  snapshot,
  selfId,
  isPaused,
  inspectingClueId,
  inspectingItemId,
  toastMessage,
  ending,
  unlockedEndings,
  settings,
  onSelectTool,
  onCloseInspectClue,
  onCloseInspectItem,
  onInspectCarriedItem,
  onDropCarriedItem,
  onResume,
  onLeaveSession,
  onRestartSession,
  onChangeSettings,
  onOpenNotebook,
}: GameHudProps) {
  const inspectedClue = inspectingClueId
    ? inspectingClueId === SECRET_PHONE_NOTE.id
      ? {
          title: SECRET_PHONE_NOTE.title,
          roomLabel: SECRET_PHONE_NOTE.roomLabel,
          fullText: SECRET_PHONE_NOTE.fullText,
          imagePath: SECRET_PHONE_NOTE.imagePath,
        }
      : CLUE_DEFINITIONS.find((c) => c.id === inspectingClueId) ?? null
    : null;

  const inspectedItem = inspectingItemId ? CANDIDATE_ITEM_MAP[inspectingItemId] ?? null : null;
  const carriedItemDef = hud.carriedItem ? CANDIDATE_ITEM_MAP[hud.carriedItem] ?? null : null;

  const teammates = Object.values(snapshot.players).filter((p) => p.connected);
  const ps = snapshot.world.puzzleState;

  let objectiveText = '';
  if (ps.reunionActive) {
    objectiveText = 'Reunion in the 2F Lounge...';
  } else if (hud.carriedItem) {
    objectiveText = `Carry ${getCarriedItemLabel(hud.carriedItem)} to the 2F Lounge small table (or [Q] Drop)`;
  } else if (ps.loungeTableItem && !ps.musicBoxActivated) {
    objectiveText = `Activate ${getCarriedItemLabel(ps.loungeTableItem)} on the Lounge small table`;
  } else if (ps.musicBoxActivated) {
    objectiveText = ps.phoneSecretFound
      ? 'Banette is calmed — use the Lounge telephone to reach the owner, or complete investigation'
      : 'Banette is calmed — complete investigation at the Lounge table or Field Van';
  } else if (snapshot.world.collectedClues.length < CLUE_DEFINITIONS.length) {
    objectiveText = `Uncover the 5 investigation clues across the mansion (${snapshot.world.collectedClues.length}/${CLUE_DEFINITIONS.length})`;
  } else if (!snapshot.world.collectedKeys.includes('key_attic')) {
    objectiveText = 'Search 2F Master Bedroom for the Brass Upper Storage Key';
  } else if (!snapshot.world.collectedKeys.includes('key_chest')) {
    objectiveText = 'Search 2F Guest Bedroom for the Antique Brass Chest Key';
  } else if (!ps.chestOpened) {
    objectiveText = 'Unlock the chest in 2F Upper Storage to inspect its contents';
  } else {
    objectiveText =
      'Find Banette’s favorite keepsake across the mansion, place it on the 2F Lounge table, and activate it';
  }

  return (
    <>
      {hud.fear > 45 && !ps.musicBoxActivated && (
        <div
          className="fixed inset-0 pointer-events-none z-10 transition-opacity duration-300"
          style={{
            opacity: Math.min(0.65, ((hud.fear - 45) / 55) * 0.65),
            background:
              'radial-gradient(circle at center, transparent 48%, rgba(88, 28, 135, 0.45) 85%, rgba(127, 29, 29, 0.75) 100%)',
          }}
        />
      )}

      {/* Cinematic Reunion Overlay */}
      {ps.reunionActive && !ending && (
        <div className="fixed inset-x-0 bottom-10 z-30 flex justify-center px-6 pointer-events-none">
          <div className="max-w-2xl bg-[#090A0F]/90 border border-[#F59E0B]/45 rounded-lg px-6 py-4 text-center shadow-2xl">
            <div className="text-[11px] font-mono-tech uppercase tracking-widest text-[#F59E0B]">
              True Reunion · 2nd Floor Lounge
            </div>
            <p className="mt-2 text-sm md:text-base text-[#E6DFD3] leading-relaxed">
              “Banette… you were hiding when the movers came, and they swore every crate was packed. I never meant to leave you behind—let’s go home together.”
            </p>
          </div>
        </div>
      )}

      {/* Low-Occlusion HUD Layer */}
      {!ps.reunionActive && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5">
          {/* Top Row */}
          <div className="flex items-start justify-between gap-4">
            <div className="bg-[#090A0F]/82 border border-white/10 rounded px-4 py-2.5 max-w-md">
              <div className="text-xs font-mono-tech text-[#F59E0B] uppercase tracking-wider">
                {hud.currentRoomLabel}
              </div>
              <div className="text-xs text-[#E6DFD3] mt-0.5">{objectiveText}</div>
              <div className="text-[11px] text-[#A19B91] mt-0.5 font-mono-tech tabular-nums">
                Clues {snapshot.world.collectedClues.length}/{CLUE_DEFINITIONS.length} · Room{' '}
                {snapshot.roomCode}
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="bg-[#090A0F]/82 border border-white/10 rounded px-3.5 py-2 space-y-1 min-w-[190px]">
                {teammates.map((pl) => (
                  <div key={pl.id} className="flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block w-2 h-2 rounded-xs"
                        style={{ backgroundColor: pl.color }}
                      />
                      <span className={pl.incapacitated ? 'text-[#EF4444]' : 'text-[#E6DFD3]'}>
                        {pl.name}
                        {pl.id === selfId ? ' (You)' : ''}
                      </span>
                    </div>
                    <span className="font-mono-tech text-[#A19B91] tabular-nums">
                      {pl.incapacitated ? 'DOWN' : `${Math.round(pl.health)} HP`}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  onClick={onOpenNotebook}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#12141D]/90 border border-white/10 hover:border-white/25 rounded text-[#E6DFD3] cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Notebook (Tab)</span>
                </button>
                <button
                  onClick={() => onChangeSettings({ ...settings, muted: !settings.muted })}
                  className="p-1.5 bg-[#12141D]/90 border border-white/10 hover:border-white/25 rounded text-[#E6DFD3] cursor-pointer"
                  aria-label="Toggle mute"
                >
                  {settings.muted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Center Alerts, Crosshair & Interaction Prompt */}
          <div className="flex flex-col items-center justify-center">
            {hud.banetteAlert && (
              <div className="mb-6 px-4 py-1.5 bg-[#7F1D1D]/90 border border-[#EF4444]/60 rounded text-xs font-semibold tracking-wider text-white">
                {hud.banetteAlert}
              </div>
            )}
            {toastMessage && (
              <div className="mb-4 px-4 py-1.5 bg-[#12141D]/92 border border-[#8B5CF6]/45 rounded text-xs text-[#E6DFD3]">
                {toastMessage}
              </div>
            )}
            {hud.spiritReply && (
              <div className="mb-4 px-4 py-2 bg-[#090A0F]/92 border border-[#38BDF8]/50 rounded text-xs font-mono-tech text-[#38BDF8]">
                Spirit Box: {hud.spiritReply}
              </div>
            )}

            <div className="w-1.5 h-1.5 rounded-full bg-[#E6DFD3]/85 shadow-sm" />

            {hud.interactPrompt && (
              <div className="mt-4 px-3.5 py-1.5 bg-[#090A0F]/88 border border-white/20 rounded text-xs font-medium text-[#E6DFD3]">
                {hud.interactPrompt}
              </div>
            )}

            {!hud.pointerLocked &&
              !isPaused &&
              !inspectingClueId &&
              !inspectingItemId &&
              !ending && (
                <div className="mt-5 px-4 py-2 bg-[#12141D]/92 border border-[#F59E0B]/40 rounded text-xs text-[#F59E0B]">
                  Click anywhere on the 3D view to lock mouse look
                </div>
              )}

            {hud.incapacitated && (
              <div className="mt-4 px-4 py-2 bg-[#7F1D1D]/90 border border-[#EF4444]/60 rounded text-xs text-white">
                You were incapacitated by Banette. Wait for a teammate to revive you with [E].
              </div>
            )}
          </div>

          {/* Bottom Row */}
          <div className="flex items-end justify-between gap-4">
            <div className="bg-[#090A0F]/82 border border-white/10 rounded px-4 py-2.5 space-y-1.5 w-60">
              <div className="flex justify-between text-xs">
                <span className="text-[#A19B91]">Health</span>
                <span className="font-mono-tech text-[#E6DFD3] tabular-nums">{hud.health}%</span>
              </div>
              <div className="h-1.5 bg-white/10 rounded overflow-hidden">
                <div className="h-full bg-[#34D399]" style={{ width: `${hud.health}%` }} />
              </div>
              <div className="flex justify-between text-xs pt-0.5">
                <span className="text-[#A19B91]">Stamina</span>
                <span className="font-mono-tech text-[#E6DFD3] tabular-nums">{hud.stamina}%</span>
              </div>
              <div className="h-1.5 bg-white/10 rounded overflow-hidden">
                <div className="h-full bg-[#F59E0B]" style={{ width: `${hud.stamina}%` }} />
              </div>
              <div className="flex justify-between text-xs pt-0.5">
                <span className="text-[#A19B91]">Fear · Sanity {hud.sanity}%</span>
                <span className="font-mono-tech text-[#C084FC] tabular-nums">{hud.fear}%</span>
              </div>
              <div className="h-1.5 bg-white/10 rounded overflow-hidden">
                <div className="h-full bg-[#8B5CF6]" style={{ width: `${hud.fear}%` }} />
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              {carriedItemDef && (
                <div className="pointer-events-auto bg-[#090A0F]/90 border border-[#F59E0B]/45 rounded px-3 py-2 flex items-center gap-3">
                  <div className="w-10 h-10 shrink-0 rounded bg-[#16151C] border border-white/10 p-1 flex items-center justify-center">
                    <img
                      src={carriedItemDef.iconPath}
                      alt={carriedItemDef.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="text-xs">
                    <div className="text-[10px] font-mono-tech uppercase text-[#F59E0B]">
                      Carrying Item
                    </div>
                    <div className="font-semibold text-[#E6DFD3]">{carriedItemDef.name}</div>
                  </div>
                  <div className="flex items-center gap-1.5 pl-2">
                    <button
                      onClick={onInspectCarriedItem}
                      className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#1C1F2B] hover:bg-[#272B3B] border border-white/15 rounded text-[#E6DFD3] cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Inspect (I)</span>
                    </button>
                    <button
                      onClick={onDropCarriedItem}
                      className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#1C1F2B] hover:bg-[#272B3B] border border-white/15 rounded text-[#FDE68A] cursor-pointer whitespace-nowrap"
                    >
                      <PackageOpen className="w-3 h-3" />
                      <span>Drop (Q)</span>
                    </button>
                  </div>
                </div>
              )}

              {hud.activeTool === 'emf' && (
                <div className="bg-[#090A0F]/88 border border-white/15 rounded px-3 py-1.5 flex items-center gap-2">
                  <span className="text-xs font-mono-tech text-[#A19B91]">EMF</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <span
                        key={lvl}
                        className={`w-3 h-3 rounded-xs ${
                          lvl <= hud.emfLevel
                            ? lvl >= 4
                              ? 'bg-[#EF4444]'
                              : lvl === 3
                              ? 'bg-[#F59E0B]'
                              : 'bg-[#22C55E]'
                            : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-mono-tech text-[#E6DFD3] tabular-nums">
                    LVL {hud.emfLevel}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-1.5 bg-[#090A0F]/85 border border-white/10 rounded p-1.5 pointer-events-auto">
                {TOOLS.map((t) => {
                  const Icon = t.icon;
                  const active = hud.activeTool === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => onSelectTool(t.id)}
                      className={`flex flex-col items-center px-2.5 py-1.5 rounded text-[11px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#8B5CF6] text-white'
                          : 'text-[#A19B91] hover:text-[#E6DFD3] hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-0.5" />
                      <span className="whitespace-nowrap">
                        {t.key} · {t.label}
                      </span>
                    </button>
                  );
                })}
                <div className="pl-2 pr-2.5 border-l border-white/10 text-right">
                  <div className="text-[10px] text-[#A19B91]">Battery</div>
                  <div className="text-xs font-mono-tech text-[#F59E0B] tabular-nums">
                    {hud.battery}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clue / Secret Note Close-Up Inspection Overlay */}
      {inspectedClue && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-[#090A0F]/85">
          <div className="w-full max-w-2xl bg-[#E6DFD3] text-[#1C1917] rounded-lg p-7 shadow-2xl border border-[#C7BEB0] flex flex-col sm:flex-row gap-6 items-start">
            {inspectedClue.imagePath && (
              <div className="w-full sm:w-56 h-72 shrink-0 rounded bg-[#D7CFC1] border border-[#1C1917]/15 p-3 flex items-center justify-center">
                <img
                  src={inspectedClue.imagePath}
                  alt={inspectedClue.title}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            )}
            <div className="flex-1">
              <div className="text-xs font-mono-tech text-[#57534E] uppercase">
                Evidence Logged · {inspectedClue.roomLabel}
              </div>
              <h3 className="mt-1 text-xl font-display font-bold">{inspectedClue.title}</h3>
              <p className="mt-4 text-sm whitespace-pre-line leading-relaxed">
                {inspectedClue.fullText}
              </p>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={onCloseInspectClue}
                  className="px-5 py-2 text-sm font-semibold bg-[#1C1917] text-[#E6DFD3] rounded cursor-pointer"
                >
                  Keep in Notebook
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Item Close-Up Inspection Overlay (Zero Hints) */}
      {inspectedItem && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-[#090A0F]/85">
          <div className="w-full max-w-lg bg-[#16151C] text-[#E6DFD3] rounded-lg p-6 shadow-2xl border border-white/15">
            <div className="text-xs font-mono-tech text-[#F59E0B] uppercase">
              Object Inspection · {inspectedItem.roomLabel}
            </div>
            <h3 className="mt-1 text-xl font-display font-bold">{inspectedItem.name}</h3>
            <div className="my-5 h-56 w-full rounded bg-[#0E0D13] border border-white/10 p-4 flex items-center justify-center">
              <img
                src={inspectedItem.iconPath}
                alt={inspectedItem.name}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <p className="text-sm text-[#B6B0A6] leading-relaxed">{inspectedItem.description}</p>
            <p className="mt-3 text-xs text-[#A19B91]">
              Logged in Investigation Notebook under “Banette's Favorite Item”.
            </p>
            <div className="mt-5 flex justify-end">
              <button
                onClick={onCloseInspectItem}
                className="px-5 py-2 text-sm font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded cursor-pointer"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Menu */}
      {isPaused && !ending && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-[#090A0F]/85">
          <div className="w-full max-w-sm bg-[#12141D] border border-white/15 rounded-lg p-6 space-y-5">
            <h2 className="text-xl font-display font-bold text-[#E6DFD3]">Investigation Paused</h2>
            <div className="space-y-3">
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
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                onClick={onResume}
                className="w-full py-2.5 text-sm font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded cursor-pointer"
              >
                Resume Investigation
              </button>
              <button
                onClick={onLeaveSession}
                className="w-full py-2.5 text-sm font-medium bg-[#1C1F2B] hover:bg-[#252938] border border-white/10 text-[#E6DFD3] rounded cursor-pointer"
              >
                Leave Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Three Endings Screen */}
      {ending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#090A0F]/92">
          <div className="w-full max-w-xl bg-[#12141D] border border-white/15 rounded-lg p-8 space-y-5">
            <div className="text-xs font-mono-tech uppercase tracking-widest text-[#F59E0B]">
              {ending === 'true'
                ? 'True Ending Achieved'
                : ending === 'good'
                ? 'Good Ending Achieved'
                : 'Bad Ending'}
            </div>
            <h2 className="text-3xl font-display font-bold text-[#E6DFD3]">
              {ending === 'true'
                ? 'TRUE END: The Forgotten Companion Reunited'
                : ending === 'good'
                ? 'GOOD END: A Lullaby in the Lounge'
                : 'BAD END: Left in Anger'}
            </h2>
            <p className="text-sm text-[#B6B0A6] leading-relaxed">
              {ending === 'true'
                ? 'After calming Banette with its beloved antique wooden music box, your team dialed 090-1234-5678 from the Kitchen note. Hana rushed back to the second-floor Lounge and explained that the movers had overlooked the closet—she had never abandoned her friend. Banette’s years of loneliness melted away as trainer and Pokémon reunited at last.'
                : ending === 'good'
                ? 'By placing and winding the antique wooden music box on the Lounge table, its familiar lullaby quieted Banette’s fury. Your team completed the investigation safely, though a lingering mystery remains about whether its original owner could ever be contacted.'
                : 'Your team failed to calm Banette with its cherished keepsake before retreating or falling to its wrath. Still convinced it was deliberately abandoned, Banette remains trapped in grief inside the darkened Hoenn mansion.'}
            </p>
            <div className="grid grid-cols-4 gap-3 pt-2 text-center bg-[#191C28] p-4 rounded border border-white/5">
              <div>
                <div className="text-xs text-[#A19B91]">Main Clues</div>
                <div className="text-lg font-mono-tech font-semibold text-[#E6DFD3] tabular-nums">
                  {snapshot.world.collectedClues.length}/{CLUE_DEFINITIONS.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#A19B91]">Photos</div>
                <div className="text-lg font-mono-tech font-semibold text-[#F59E0B] tabular-nums">
                  {snapshot.world.photos.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#A19B91]">EVPs</div>
                <div className="text-lg font-mono-tech font-semibold text-[#34D399] tabular-nums">
                  {snapshot.world.audioLogs.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#A19B91]">Endings</div>
                <div className="text-lg font-mono-tech font-semibold text-[#C084FC] tabular-nums">
                  {unlockedEndings.length}/3
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={onLeaveSession}
                className="px-4 py-2.5 text-sm font-medium bg-[#1C1F2B] border border-white/10 text-[#E6DFD3] rounded cursor-pointer"
              >
                Main Menu
              </button>
              {snapshot.hostId === selfId && (
                <button
                  onClick={onRestartSession}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded cursor-pointer"
                >
                  Investigate Again
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
