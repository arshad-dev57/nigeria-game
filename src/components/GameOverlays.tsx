import {
  BookOpen,
  Check,
  Coins,
  HelpCircle,
  Home,
  Lock,
  Play,
  RotateCcw,
  Settings,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CHARACTERS,
  CharacterId,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
} from '../game/types';

function useIsSideShowcase(): boolean {
  const check = () =>
    typeof window !== 'undefined' &&
    window.innerWidth >= 768 &&
    window.innerWidth / Math.max(1, window.innerHeight) >= 1.05;

  const [isSide, setIsSide] = useState(check);

  useEffect(() => {
    const onResize = () => setIsSide(check());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return isSide;
}

export type ActiveModal = 'none' | 'settings' | 'howto';

interface GameOverlaysProps {
  hud: HudSnapshot;
  activeModal: ActiveModal;
  contextLost: boolean;
  onStart: () => void;
  onReplayTutorial: () => void;
  onResume: () => void;
  onResumeFromCharacters: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onOpenCharacters: () => void;
  onOpenCharactersFromSettings: () => void;
  onPreviewCharacter: (id: CharacterId) => void;
  onSelectOrUnlockCharacter: (id: CharacterId) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
}

export function GameOverlays({
  hud,
  activeModal,
  contextLost,
  onStart,
  onReplayTutorial,
  onResume,
  onResumeFromCharacters,
  onRestart,
  onMainMenu,
  onOpenCharacters,
  onOpenCharactersFromSettings,
  onPreviewCharacter,
  onSelectOrUnlockCharacter,
  onOpenModal,
  onUpdateSettings,
}: GameOverlaysProps) {
  const isSideShowcase = useIsSideShowcase();

  if (contextLost) {
    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0a120e]/94 p-4">
        <div className="w-full max-w-md rounded-2xl border border-amber-200/20 bg-[#111c17] p-6 text-center shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-amber-100">Graphics Context Paused</h2>
          <p className="mt-2 text-sm text-stone-300">
            Your browser temporarily suspended WebGL rendering. Reload the page if the scene does not resume automatically.
          </p>
        </div>
      </div>
    );
  }

  // Settings modal (accessible from Main Menu or Pause Menu)
  if (activeModal === 'settings') {
    const qualities: { id: GraphicsQuality; label: string }[] = [
      { id: 'low', label: 'Low' },
      { id: 'medium', label: 'Medium' },
      { id: 'high', label: 'High' },
    ];
    const sensitivities: { id: number; label: string }[] = [
      { id: 1, label: 'Low' },
      { id: 2, label: 'Normal' },
      { id: 3, label: 'High' },
    ];

    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#08100c]/80 p-4 pt-safe pb-safe">
        <div className="max-h-[calc(100vh-2.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-200/20 bg-[#0e1914]/98 p-5 shadow-2xl sm:p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-xl font-bold text-amber-50">Settings</h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenModal('none')}
              aria-label="Close settings"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 space-y-5">
            {/* Music Volume */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="music-vol" className="font-semibold text-stone-100">
                  Music Volume
                </label>
                <span className="font-mono-num text-xs text-amber-300">
                  {Math.round(hud.settings.musicVolume * 100)}%
                </span>
              </div>
              <input
                id="music-vol"
                type="range"
                min={0}
                max={100}
                value={Math.round(hud.settings.musicVolume * 100)}
                onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                className="mt-2 h-3 w-full cursor-pointer accent-amber-400"
              />
            </div>

            {/* SFX Volume */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="sfx-vol" className="font-semibold text-stone-100">
                  Sound Effects Volume
                </label>
                <span className="font-mono-num text-xs text-amber-300">
                  {Math.round(hud.settings.sfxVolume * 100)}%
                </span>
              </div>
              <input
                id="sfx-vol"
                type="range"
                min={0}
                max={100}
                value={Math.round(hud.settings.sfxVolume * 100)}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                className="mt-2 h-3 w-full cursor-pointer accent-amber-400"
              />
            </div>

            {/* Mute Toggle */}
            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <div>
                <div className="text-sm font-semibold text-stone-100">Mute All Audio</div>
                <div className="text-xs text-stone-400">Silence music and sound effects</div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !hud.settings.muted })}
                className={`flex min-h-[44px] min-w-[100px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                  hud.settings.muted
                    ? 'border-amber-400/40 bg-amber-500/20 text-amber-200'
                    : 'border-white/15 bg-white/5 text-stone-100 hover:bg-white/10'
                }`}
              >
                {hud.settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
                <span>{hud.settings.muted ? 'Muted' : 'Active'}</span>
              </button>
            </div>

            {/* Graphics Quality */}
            <div className="border-t border-white/10 pt-4">
              <div className="text-sm font-semibold text-stone-100">Graphics Quality</div>
              <div className="mt-1 text-xs text-stone-400">
                Low disables shadows &amp; speed streaks for smooth performance on mid-range phones.
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {qualities.map((q) => {
                  const active = hud.settings.graphicsQuality === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onUpdateSettings({ graphicsQuality: q.id })}
                      className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500 text-stone-950'
                          : 'border-white/15 bg-white/5 text-stone-200 hover:bg-white/10'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Swipe Sensitivity */}
            <div className="border-t border-white/10 pt-4">
              <div className="text-sm font-semibold text-stone-100">Swipe Sensitivity</div>
              <div className="mt-1 text-xs text-stone-400">
                Controls how far you swipe before a lane switch, jump, or slide triggers.
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {sensitivities.map((s) => {
                  const active = hud.settings.swipeSensitivity === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onUpdateSettings({ swipeSensitivity: s.id })}
                      className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500 text-stone-950'
                          : 'border-white/15 bg-white/5 text-stone-200 hover:bg-white/10'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Character Selection shortcut inside Settings */}
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div>
                <div className="text-sm font-semibold text-stone-100">Explorer Roster</div>
                <div className="text-xs text-stone-400">
                  Active:{' '}
                  <span className="font-semibold text-amber-300">
                    {(CHARACTERS.find((c) => c.id === hud.selectedCharacter) ?? CHARACTERS[0]).name}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCharactersFromSettings}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/15 px-3.5 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 active:scale-[0.98]"
              >
                <Users className="h-4 w-4 text-amber-300" />
                <span>Character Selection</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenModal('none')}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-amber-500 px-6 text-sm font-bold text-stone-950 transition-colors hover:bg-amber-400 active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  // How to Play modal
  if (activeModal === 'howto') {
    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#08100c]/80 p-4 pt-safe pb-safe">
        <div className="max-h-[calc(100vh-2.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-200/20 bg-[#0e1914]/98 p-5 shadow-2xl sm:p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-xl font-bold text-amber-50">How to Play</h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenModal('none')}
              aria-label="Close instructions"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 space-y-4 text-sm text-stone-200">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">Touch &amp; Keyboard Controls</h3>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-stone-300">
                <li>
                  <span className="font-semibold text-white">Swipe Left / Right</span> (or A / D / Arrow Keys): Switch between the three temple lanes.
                </li>
                <li>
                  <span className="font-semibold text-white">Swipe Up</span> (or W / Up / Space): Jump over low stone walls, logs, and broken bridge chasms.
                </li>
                <li>
                  <span className="font-semibold text-white">Swipe Down</span> (or S / Down): Slide under overhead gates, or fast-drop immediately from a jump.
                </li>
              </ul>
            </div>

            <div className="border-t border-white/10 pt-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">Temple Hazards &amp; Rewards</h3>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-stone-300">
                <li>
                  <span className="font-semibold text-white">Obsidian Monoliths:</span> Tall rune pillars cannot be jumped—dodge into an open lane.
                </li>
                <li>
                  <span className="font-semibold text-white">Near Miss Bonus:</span> Narrowly clearing or dodging an obstacle awards <span className="font-semibold text-amber-300">+75 Score</span>.
                </li>
                <li>
                  <span className="font-semibold text-white">Sunstone Coins:</span> Collect coins during runs to unlock 6 unique explorers in the Characters menu.
                </li>
              </ul>
            </div>
            <p className="border-t border-white/10 pt-3 text-[11px] text-stone-400">
              3D character models by{' '}
              <a className="text-amber-300 underline" href="https://vinish.dev/free-3d-models/casual-people" target="_blank" rel="noopener noreferrer">vinish.dev</a>
              {' '}— CC BY 4.0.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onReplayTutorial}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/15 px-4 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 active:scale-[0.98]"
            >
              <BookOpen className="h-4 w-4" />
              <span>Play Tutorial</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('none')}
              className="flex min-h-[46px] flex-1 items-center justify-center rounded-xl bg-amber-500 px-4 text-sm font-bold text-stone-950 transition-colors hover:bg-amber-400 active:scale-[0.98]"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Menu (Android portrait-friendly bottom thumb zone, leaving temple & explorer visible above)
  if (hud.phase === 'menu') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-end px-safe pb-safe">
        <div className="mx-auto mb-2 w-full max-w-md sm:mb-6">
          <div className="pointer-events-auto rounded-2xl border border-amber-200/20 bg-[#0d1713]/90 p-5 text-center shadow-2xl sm:p-7">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-amber-400">
              Ancient Jungle Temple Runner
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-extrabold tracking-wide text-amber-50 sm:text-4xl">
              Sunstone Sprint
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-stone-300 sm:text-sm">
              Sprint across stone temples, dense jungle, broken bridges, underground ruins, and torch-lit passages.
            </p>

            <div className="mt-4 flex items-center justify-center gap-4 border-y border-white/10 py-2.5 text-xs text-stone-200 sm:text-sm">
              <div>
                <span className="text-stone-400">Best </span>
                <span className="font-mono-num font-bold text-amber-300">
                  {hud.bestScore.toLocaleString()}
                </span>
              </div>
              <span aria-hidden="true" className="text-stone-600">
                ·
              </span>
              <div>
                <span className="text-stone-400">Coins </span>
                <span className="font-mono-num font-bold text-amber-400">
                  {hud.coinBalance.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-5 flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3 text-base font-bold text-stone-950 shadow-lg transition-transform hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Play</span>
            </button>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onOpenCharacters}
                className="flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2 py-2 text-xs font-semibold text-stone-100 transition-colors hover:border-amber-300/40 hover:bg-white/10 active:scale-[0.97]"
              >
                <Users className="h-4 w-4 text-amber-300" />
                <span>Characters</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenModal('settings')}
                className="flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2 py-2 text-xs font-semibold text-stone-100 transition-colors hover:border-amber-300/40 hover:bg-white/10 active:scale-[0.97]"
              >
                <Settings className="h-4 w-4 text-amber-300" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenModal('howto')}
                className="flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2 py-2 text-xs font-semibold text-stone-100 transition-colors hover:border-amber-300/40 hover:bg-white/10 active:scale-[0.97]"
              >
                <HelpCircle className="h-4 w-4 text-amber-300" />
                <span>How to Play</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Character Selection Screen (responsive: compact bottom dock on portrait, right side dock on wide desktop)
  if (hud.phase === 'characters') {
    const previewDef = CHARACTERS.find((c) => c.id === hud.previewCharacter) ?? CHARACTERS[0];
    const isUnlocked = hud.unlockedCharacters.includes(previewDef.id);
    const isSelected = hud.selectedCharacter === previewDef.id;
    const canAfford = hud.coinBalance >= previewDef.cost;

    return (
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex px-safe pb-safe ${
          isSideShowcase ? 'flex-row items-center justify-end pt-16' : 'flex-col justify-end'
        }`}
      >
        {isSideShowcase ? (
          <div className="pointer-events-none absolute bottom-5 left-6">
            <span className="inline-block rounded-lg border border-amber-200/15 bg-[#0c1511]/80 px-3 py-1 text-[11px] font-medium tracking-wide text-stone-200">
              Drag character to rotate
            </span>
          </div>
        ) : (
          <div className="mb-1.5 text-center">
            <span className="inline-block rounded-lg border border-amber-200/15 bg-[#0c1511]/80 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-stone-200">
              Drag character to rotate
            </span>
          </div>
        )}

        <div
          className={isSideShowcase ? 'w-full max-w-[360px]' : 'mx-auto w-full max-w-lg'}
          data-ui-panel="true"
        >
          <div
            className={`pointer-events-auto overflow-y-auto rounded-2xl border border-amber-200/20 bg-[#0d1713]/92 shadow-2xl ${
              isSideShowcase ? 'max-h-[calc(100dvh-6rem)] p-5' : 'p-2.5 sm:p-4'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold tracking-wider text-amber-400">
                  {previewDef.gender} · {previewDef.title}
                </div>
                <h2 className="font-display truncate text-lg font-bold leading-tight text-amber-50 sm:text-xl">
                  {previewDef.name}
                </h2>
              </div>
              <div className="shrink-0 text-right">
                {isUnlocked ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    <span>Unlocked</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono-num text-sm font-bold text-amber-300">
                    <Coins className="h-4 w-4 text-amber-400" />
                    <span>{previewDef.cost.toLocaleString()}</span>
                  </span>
                )}
              </div>
            </div>

            <p
              className={`mt-1 text-[11px] text-stone-300 ${
                isSideShowcase ? 'leading-relaxed' : 'truncate'
              }`}
            >
              {previewDef.description}
            </p>

            {/* 6-character roster */}
            <div
              className={
                isSideShowcase
                  ? 'mt-3.5 grid grid-cols-2 gap-2'
                  : 'mt-2 flex gap-1.5 overflow-x-auto pb-0.5'
              }
            >
              {CHARACTERS.map((char) => {
                const unlocked = hud.unlockedCharacters.includes(char.id);
                const selected = hud.selectedCharacter === char.id;
                const previewing = hud.previewCharacter === char.id;

                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onPreviewCharacter(char.id)}
                    className={`flex flex-col items-center justify-center rounded-xl border text-center transition-colors active:scale-[0.97] ${
                      isSideShowcase
                        ? 'min-h-[54px] px-2.5 py-1.5'
                        : 'min-h-[48px] min-w-[78px] shrink-0 px-2 py-1'
                    } ${
                      previewing
                        ? 'border-amber-400 bg-amber-500/20'
                        : 'border-white/12 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 rounded-full border border-white/30"
                        style={{ backgroundColor: char.primaryColor }}
                      />
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: char.accentColor }}
                      />
                      {!unlocked && <Lock className="h-3 w-3 text-stone-400" />}
                      {selected && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                    </div>
                    <span className="mt-0.5 max-w-[96px] truncate text-[11px] font-semibold text-stone-100">
                      {char.name}
                    </span>
                    <span className="font-mono-num text-[10px] leading-tight text-amber-300">
                      {unlocked ? (selected ? 'Active' : 'Ready') : `${char.cost}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex gap-2">
              {isUnlocked ? (
                <button
                  type="button"
                  onClick={() => onSelectOrUnlockCharacter(previewDef.id)}
                  className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors active:scale-[0.98] ${
                    isSelected
                      ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>{isSelected ? 'Selected' : 'Select Explorer'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onSelectOrUnlockCharacter(previewDef.id)}
                  className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors active:scale-[0.98] ${
                    canAfford
                      ? 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                      : 'cursor-not-allowed border border-white/10 bg-white/5 text-stone-400'
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  <span>
                    {canAfford
                      ? `Unlock (${previewDef.cost.toLocaleString()})`
                      : `Need ${(previewDef.cost - hud.coinBalance).toLocaleString()}`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={hud.characterFromPaused ? onResumeFromCharacters : onStart}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-500/15 px-4 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/25 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{hud.characterFromPaused ? 'Resume' : 'Run'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pause Menu
  if (hud.phase === 'paused') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#09100d]/74 p-4 pt-safe pb-safe">
        <div className="max-h-[calc(100vh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl border border-amber-200/20 bg-[#0e1914]/96 p-6 text-center shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-amber-50">Paused</h2>
          <p className="mt-1.5 text-sm text-stone-300">
            <span className="font-mono-num">{hud.distance.toLocaleString()} m</span>
            <span className="mx-2 text-stone-600">·</span>
            <span className="font-mono-num">{hud.score.toLocaleString()} pts</span>
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-stone-950 transition-colors hover:bg-amber-400 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-stone-100 transition-colors hover:bg-white/10 active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-stone-100 transition-colors hover:bg-white/10 active:scale-[0.98]"
            >
              <Settings className="h-4 w-4 text-amber-300" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-6 py-2 text-sm font-medium text-stone-300 transition-colors hover:text-white active:scale-[0.98]"
            >
              <Home className="h-4 w-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Game Over Screen
  if (hud.phase === 'gameover') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#09100d]/76 p-4 pt-safe pb-safe">
        <div className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-200/20 bg-[#0e1914]/96 p-6 text-center shadow-2xl sm:p-7">
          <p className="text-xs font-semibold tracking-[0.18em] text-amber-400">
            {hud.deathReason === 'chasm' ? 'Fell into the Canyon' : 'Path Blocked'}
          </p>
          <h2 className="font-display mt-1 text-3xl font-bold text-amber-50">Run Complete</h2>

          {hud.isNewBest && (
            <p className="mt-2 text-sm font-semibold text-emerald-400">New Best Score</p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-4 border-y border-white/10 py-4 text-left">
            <div>
              <div className="text-xs text-stone-400">Run Score</div>
              <div className="font-mono-num mt-0.5 text-2xl font-bold text-amber-100">
                {hud.score.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Best Score</div>
              <div className="font-mono-num mt-0.5 text-2xl font-bold text-amber-300">
                {hud.bestScore.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Distance</div>
              <div className="font-mono-num mt-0.5 text-lg font-semibold text-stone-100">
                {hud.distance.toLocaleString()} m
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Coins Earned</div>
              <div className="font-mono-num mt-0.5 text-lg font-semibold text-amber-400">
                +{hud.coins.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-stone-300">
            <span>Near Misses: <strong className="font-mono-num text-amber-200">{hud.nearMisses}</strong></span>
            <span>Total Balance: <strong className="font-mono-num text-amber-400">{hud.coinBalance.toLocaleString()}</strong></span>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onRestart}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-stone-950 transition-colors hover:bg-amber-400 active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-stone-100 transition-colors hover:bg-white/10 active:scale-[0.98]"
            >
              <Home className="h-4 w-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
