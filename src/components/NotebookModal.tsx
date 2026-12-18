import { useState } from 'react';
import {
  X,
  BookOpen,
  Camera,
  FileText,
  MapPin,
  CheckSquare,
  Square,
  Phone,
  PackageSearch,
  Lock,
} from 'lucide-react';
import type { WorldState } from '../shared/protocol.ts';
import {
  CANDIDATE_ITEMS,
  CLUE_DEFINITIONS,
  KEY_DEFINITIONS,
  SECRET_PHONE_NOTE,
  SPIRIT_BOX_RESPONSES,
  UV_MARK_DEFINITIONS,
} from '../game/storyData.ts';

interface NotebookModalProps {
  world: WorldState;
  currentRoomLabel: string;
  persistedClues: string[];
  onClose: () => void;
}

export function NotebookModal({
  world,
  currentRoomLabel,
  persistedClues,
  onClose,
}: NotebookModalProps) {
  const [tab, setTab] = useState<'documents' | 'favorite' | 'evidence' | 'media' | 'floorplan'>(
    'documents'
  );

  const collectedClueList = CLUE_DEFINITIONS.filter((c) => world.collectedClues.includes(c.id));
  const collectedKeysList = KEY_DEFINITIONS.filter((k) => world.collectedKeys.includes(k.id));
  const revealedUvList = UV_MARK_DEFINITIONS.filter((u) => world.uvMarksRevealed.includes(u.id));
  const spiritList = SPIRIT_BOX_RESPONSES.filter((s) => world.spiritResponses.includes(s.id));
  const ps = world.puzzleState;
  const inspectedSet = new Set(ps.inspectedItems ?? []);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 md:p-8 bg-[#090A0F]/85">
      <div className="w-full max-w-5xl h-[84vh] flex flex-col bg-[#16151C] border border-white/15 rounded-lg overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#111016] border-b border-white/10">
          <div>
            <h2 className="text-xl font-display font-bold text-[#E6DFD3]">
              Shared Trainer Investigation Notebook
            </h2>
            <p className="text-xs text-[#A19B91] mt-0.5 tabular-nums">
              Location: {currentRoomLabel} · Main Clues {collectedClueList.length}/
              {CLUE_DEFINITIONS.length} · Examined Items {inspectedSet.size}/
              {CANDIDATE_ITEMS.length} · Keys {collectedKeysList.length}/{KEY_DEFINITIONS.length}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E6DFD3] bg-[#22202B] hover:bg-[#2E2B3A] rounded cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>Close (Tab)</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1 px-6 pt-3 bg-[#111016] border-b border-white/10 overflow-x-auto">
          {[
            { id: 'documents', label: '5 Main Clues', icon: FileText },
            { id: 'favorite', label: "Banette's Favorite Item", icon: PackageSearch },
            { id: 'evidence', label: 'Keys & Spirit Evidence', icon: BookOpen },
            { id: 'media', label: 'Photos & EVP Audio', icon: Camera },
            { id: 'floorplan', label: 'Mansion Map & Progress', icon: MapPin },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-t transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1D1B26] text-[#E6DFD3] border-t border-x border-white/10'
                    : 'text-[#A19B91] hover:text-[#E6DFD3]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 mansion-scroll space-y-5">
          {tab === 'documents' && (
            <div className="space-y-5">
              {/* Five Main Clue Slots with Custom Art / Locked Silhouettes */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {CLUE_DEFINITIONS.map((clue) => {
                  const foundNow = world.collectedClues.includes(clue.id);
                  const foundPast = persistedClues.includes(clue.id);
                  const unlocked = foundNow || foundPast;
                  return (
                    <div
                      key={clue.id}
                      className={`p-3 rounded border flex flex-col justify-between text-xs ${
                        foundNow
                          ? 'bg-[#1E2923] border-[#34D399]/40 text-[#E6DFD3]'
                          : 'bg-[#1E1C26] border-white/10 text-[#A19B91]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-semibold">
                        <span className="font-mono-tech text-[11px]">
                          CLUE 0{clue.order}
                        </span>
                        {foundNow ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                        ) : unlocked ? (
                          <Square className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-[#78716C] shrink-0" />
                        )}
                      </div>

                      <div className="my-2.5 h-24 w-full flex items-center justify-center rounded bg-[#111016] p-2">
                        <img
                          src={clue.imagePath}
                          alt={unlocked ? clue.title : 'Locked clue silhouette'}
                          className={`max-h-full max-w-full object-contain transition-opacity ${
                            foundNow
                              ? 'opacity-100'
                              : unlocked
                              ? 'opacity-55'
                              : 'brightness-0 contrast-200 opacity-25'
                          }`}
                        />
                      </div>

                      <div>
                        <div className="font-semibold text-[11px] leading-snug text-[#E6DFD3]">
                          {unlocked ? clue.title : 'Undiscovered Clue'}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#A19B91] flex items-center justify-between">
                          <span>{clue.roomLabel}</span>
                          <span className={foundNow ? 'text-[#34D399]' : 'text-[#78716C]'}>
                            {foundNow ? 'Logged' : unlocked ? 'Past Run' : 'Locked'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {collectedClueList.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#A19B91] border border-dashed border-white/10 rounded">
                  No investigation clues logged in this session yet. Search the rooms listed above and press [E] to inspect objects.
                </div>
              ) : (
                <div className="space-y-4">
                  {collectedClueList.map((clue) => {
                    const hist = world.clueHistory?.[clue.id];
                    return (
                      <div
                        key={clue.id}
                        className="p-5 bg-[#E6DFD3] text-[#1C1917] rounded border border-[#C7BEB0] flex flex-col sm:flex-row gap-5 items-start"
                      >
                        <div className="w-full sm:w-36 h-40 shrink-0 rounded bg-[#D7CFC1] border border-[#1C1917]/10 p-2 flex items-center justify-center">
                          <img
                            src={clue.imagePath}
                            alt={clue.title}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1C1917]/15 pb-2 mb-2.5">
                            <h3 className="font-display font-bold text-base">
                              Clue 0{clue.order}: {clue.title}
                            </h3>
                            <span className="text-xs font-mono-tech text-[#57534E]">
                              {clue.roomLabel}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#44403C] mb-2">{clue.summary}</p>
                          <p className="text-sm whitespace-pre-line leading-relaxed">{clue.fullText}</p>
                          {hist && (
                            <div className="mt-3 pt-2 border-t border-[#1C1917]/10 text-[11px] font-mono-tech text-[#57534E]">
                              Discovered by {hist.foundBy} ·{' '}
                              {new Date(hist.foundAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Optional Secret Refrigerator Note */}
              {ps.phoneSecretFound && (
                <div className="p-5 bg-[#FEF3C7] text-[#1C1917] rounded border border-[#F59E0B] flex flex-col sm:flex-row gap-5 items-start">
                  <div className="w-full sm:w-32 h-36 shrink-0 rounded bg-[#FDE68A]/50 border border-[#B45309]/25 p-2 flex items-center justify-center">
                    <img
                      src={SECRET_PHONE_NOTE.imagePath}
                      alt={SECRET_PHONE_NOTE.title}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#92400E]/20 pb-2 mb-2.5">
                      <h3 className="font-display font-bold text-base flex items-center gap-2">
                        <Phone className="w-4 h-4 text-[#B45309]" />
                        <span>Optional Secret: {SECRET_PHONE_NOTE.title}</span>
                      </h3>
                      <span className="text-xs font-mono-tech text-[#92400E]">
                        {SECRET_PHONE_NOTE.roomLabel}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-line leading-relaxed">
                      {SECRET_PHONE_NOTE.fullText}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'favorite' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#1E1C26] border border-white/10 rounded flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#E6DFD3]">
                    Candidate Objects Across the Mansion
                  </h3>
                  <p className="text-xs text-[#A19B91] mt-0.5">
                    Inspect personal belongings found in the rooms ([I] or pick up with [E]) and bring the right keepsake to the 2nd-floor Lounge table.
                  </p>
                </div>
                <span className="text-xs font-mono-tech text-[#F59E0B] tabular-nums">
                  Examined {inspectedSet.size}/{CANDIDATE_ITEMS.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CANDIDATE_ITEMS.map((item) => {
                  const examined = inspectedSet.has(item.id);
                  const st = ps.worldItems?.[item.id];
                  let statusText = 'Unexamined';
                  if (st?.location === 'table') statusText = 'On Lounge Table';
                  else if (st?.location === 'carried') statusText = 'Carried';
                  else if (st?.location === 'consumed') statusText = 'Rejected by Banette';
                  else if (examined) statusText = 'Examined';

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 bg-[#1D1B26] border border-white/10 rounded flex gap-3.5 items-center"
                    >
                      <div className="w-20 h-20 shrink-0 rounded bg-[#111016] border border-white/5 p-2 flex items-center justify-center">
                        <img
                          src={item.iconPath}
                          alt={examined ? item.name : 'Unexamined item silhouette'}
                          className={`max-h-full max-w-full object-contain ${
                            examined ? 'opacity-100' : 'brightness-0 contrast-200 opacity-25'
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#E6DFD3] truncate">
                          {examined ? item.name : 'Unexamined Object'}
                        </div>
                        <div className="text-[11px] text-[#A19B91] mt-0.5 truncate">
                          {item.roomLabel}
                        </div>
                        <p className="text-[11px] text-[#B6B0A6] mt-1 line-clamp-2 leading-snug">
                          {examined
                            ? item.description
                            : 'Locate this belonging in the room and press [I] to inspect it closely.'}
                        </p>
                        <div className="mt-1.5 text-[10px] font-mono-tech text-[#F59E0B]">
                          {statusText}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'evidence' && (
            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-4 bg-[#1E1C26] border border-white/10 rounded space-y-3">
                <h3 className="text-sm font-semibold text-[#F59E0B]">
                  Recovered Keys ({collectedKeysList.length}/{KEY_DEFINITIONS.length})
                </h3>
                {collectedKeysList.length === 0 ? (
                  <p className="text-xs text-[#A19B91]">
                    No keys found yet. Search Ruang Makan (1F), Kamar Utama (2F), and Kamar Tamu (2F).
                  </p>
                ) : (
                  collectedKeysList.map((k) => (
                    <div
                      key={k.id}
                      className="flex items-center gap-3 text-xs text-[#E6DFD3] border-b border-white/5 pb-2.5"
                    >
                      {k.imagePath && (
                        <img
                          src={k.imagePath}
                          alt={k.name}
                          className="w-8 h-8 object-contain shrink-0"
                        />
                      )}
                      <div>
                        <div className="font-semibold">{k.name}</div>
                        <div className="text-[#A19B91]">Unlocks: {k.unlocksLabel}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 bg-[#1E1C26] border border-white/10 rounded space-y-3">
                <h3 className="text-sm font-semibold text-[#C084FC]">
                  UV Markings ({revealedUvList.length}/{UV_MARK_DEFINITIONS.length})
                </h3>
                {revealedUvList.length === 0 ? (
                  <p className="text-xs text-[#A19B91]">
                    Use the UV Light (3) on suspicious walls, floors, and bathroom mirror.
                  </p>
                ) : (
                  revealedUvList.map((u) => (
                    <div key={u.id} className="text-xs text-[#E6DFD3] border-b border-white/5 pb-2">
                      <div className="font-semibold">
                        {u.label} ({u.roomLabel})
                      </div>
                      <div className="text-[#B6B0A6]">{u.message}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="md:col-span-2 p-4 bg-[#1E1C26] border border-white/10 rounded space-y-3">
                <h3 className="text-sm font-semibold text-[#38BDF8]">
                  Spirit Box Communications ({spiritList.length}/{SPIRIT_BOX_RESPONSES.length})
                </h3>
                {spiritList.length === 0 ? (
                  <p className="text-xs text-[#A19B91]">
                    Activate Spirit Box (4 + G) inside a darkened room near paranormal activity.
                  </p>
                ) : (
                  spiritList.map((s) => (
                    <div key={s.id} className="text-xs text-[#E6DFD3] border-b border-white/5 pb-2">
                      <div className="text-[#A19B91]">Asked: {s.question}</div>
                      <div className="font-mono-tech text-[#38BDF8] mt-0.5">{s.answer}</div>
                      <div className="text-[#B6B0A6] mt-0.5">{s.clueInsight}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'media' && (
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#E6DFD3]">
                  Captured Photographs ({world.photos.length})
                </h3>
                {world.photos.length === 0 ? (
                  <p className="text-xs text-[#A19B91]">
                    Equip Camera (6) and press G or Left Click facing Banette or UV markings.
                  </p>
                ) : (
                  world.photos.map((ph) => (
                    <div key={ph.id} className="p-3 bg-[#1E1C26] border border-white/10 rounded text-xs">
                      <div className="font-semibold text-[#F59E0B]">{ph.subject}</div>
                      <div className="text-[#A19B91]">
                        {ph.room} · By {ph.takenBy}
                      </div>
                      <p className="mt-1 text-[#E6DFD3]">{ph.caption}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#E6DFD3]">
                  Ghost Recorder Audio Logs ({world.audioLogs.length})
                </h3>
                {world.audioLogs.length === 0 ? (
                  <p className="text-xs text-[#A19B91]">
                    Equip Ghost Recorder (5) and press G during paranormal disturbances.
                  </p>
                ) : (
                  world.audioLogs.map((au) => (
                    <div key={au.id} className="p-3 bg-[#1E1C26] border border-white/10 rounded text-xs">
                      <div className="font-semibold text-[#34D399]">{au.title}</div>
                      <div className="text-[#A19B91]">
                        {au.room} · By {au.capturedBy}
                      </div>
                      <p className="mt-1 font-mono-tech text-[#E6DFD3]">{au.transcript}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'floorplan' && (
            <div className="grid md:grid-cols-2 gap-6 items-start">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#E6DFD3]">Case Progression</h3>
                <ul className="space-y-2 text-xs text-[#B6B0A6]">
                  <li className={collectedClueList.length >= 5 ? 'text-[#34D399] line-through' : ''}>
                    1. Uncover all 5 main clues across the Hall Room, Study, 1F Storage, Master Bedroom, and Guest Bedroom ({collectedClueList.length}/5).
                  </li>
                  <li className={world.collectedKeys.includes('key_attic') ? 'text-[#34D399] line-through' : ''}>
                    2. Find the Brass Upper Storage Key in 2F Master Bedroom to open 2F Upper Storage.
                  </li>
                  <li className={world.collectedKeys.includes('key_chest') ? 'text-[#34D399] line-through' : ''}>
                    3. Find the Antique Brass Chest Key in 2F Guest Bedroom.
                  </li>
                  <li className={ps.chestOpened ? 'text-[#34D399] line-through' : ''}>
                    4. Unlock the chest inside 2F Upper Storage.
                  </li>
                  <li className={ps.musicBoxActivated ? 'text-[#34D399] line-through' : ''}>
                    5. Inspect belongings across the mansion, carry the right keepsake to the 2F Lounge small table, and activate it to calm Banette.
                  </li>
                </ul>
              </div>
              <div className="bg-[#111016] border border-white/10 rounded p-3">
                <div className="text-xs text-[#A19B91] mb-2">Mansion Architectural Plan</div>
                <img
                  src="/assets/aistudio/Pixel_Mansion_Floor_Plans_01cb8771.png"
                  alt="Old Mansion Two-Floor Plan"
                  referrerPolicy="no-referrer"
                  className="w-full rounded object-contain"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
