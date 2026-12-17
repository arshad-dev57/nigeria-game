import { ArrowLeft, Coins, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BIOME_LABELS, HudSnapshot, TutorialStep } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onPauseToggle: () => void;
  onMuteToggle: () => void;
  onBackFromCharacters: () => void;
}

const TUTORIAL_COPY: Record<Exclude<TutorialStep, null>, { title: string; detail: string }> = {
  lanes: {
    title: 'Swipe Left or Right',
    detail: 'Switch lanes to dodge obstacles (or press A / D / Arrow keys)',
  },
  jump: {
    title: 'Swipe Up to Jump',
    detail: 'Leap over low stone barriers, logs, and broken bridge gaps',
  },
  slide: {
    title: 'Swipe Down to Slide',
    detail: 'Duck cleanly under overhead temple arches and gates',
  },
  done: {
    title: 'Ready to Sprint',
    detail: 'Collect Sunstone Coins to unlock all 6 explorers',
  },
};

export function GameHud({ hud, onPauseToggle, onMuteToggle, onBackFromCharacters }: GameHudProps) {
  const isActiveRun = hud.phase === 'playing' || hud.phase === 'paused' || hud.phase === 'stumbling';
  const [showNearMiss, setShowNearMiss] = useState(false);

  useEffect(() => {
    if (hud.nearMissBannerId === 0) return;
    setShowNearMiss(true);
    const id = window.setTimeout(() => setShowNearMiss(false), 1150);
    return () => window.clearTimeout(id);
  }, [hud.nearMissBannerId]);

  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 px-safe pt-safe">
        {isActiveRun ? (
          <div className="pointer-events-auto rounded-xl border border-amber-200/15 bg-[#0c1511]/88 px-3.5 py-2 shadow-lg sm:px-4 sm:py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 sm:gap-x-5">
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-stone-400">Score</div>
                <div className="font-mono-num text-lg font-bold leading-tight text-amber-100 sm:text-2xl">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-stone-400">Distance</div>
                <div className="font-mono-num text-sm font-semibold leading-tight text-stone-100 sm:text-lg">
                  {hud.distance.toLocaleString()} m
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-stone-400">Coins</div>
                <div className="font-mono-num text-sm font-semibold leading-tight text-amber-400 sm:text-lg">
                  {hud.coins.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-300">
              <span className="truncate max-w-[155px] sm:max-w-none">{BIOME_LABELS[hud.biome]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-stone-400">Best {hud.bestScore.toLocaleString()}</span>
            </div>
          </div>
        ) : hud.phase === 'characters' ? (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onBackFromCharacters}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-200/20 bg-[#0c1511]/90 px-3.5 text-sm font-semibold text-stone-100 shadow-lg transition-colors hover:border-amber-300/40 hover:bg-[#16241d] active:scale-[0.98]"
            >
              <ArrowLeft className="h-4 w-4 text-amber-300" />
              <span>{hud.characterFromPaused ? 'Pause Menu' : 'Back'}</span>
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto px-1 py-1">
            <div className="font-display text-lg font-bold tracking-wide text-amber-100 sm:text-xl">
              Sunstone Sprint
            </div>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          {(hud.phase === 'menu' || hud.phase === 'characters') && (
            <div className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-200/20 bg-[#0c1511]/90 px-3 text-sm font-bold text-amber-300 shadow-lg">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num">{hud.coinBalance.toLocaleString()}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onMuteToggle}
            aria-label={hud.settings.muted ? 'Unmute sound' : 'Mute sound'}
            title={hud.settings.muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-amber-200/15 bg-[#0c1511]/88 px-3 text-stone-100 shadow-lg transition-colors hover:border-amber-300/40 hover:bg-[#16241d] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {hud.settings.muted ? (
              <VolumeX className="h-5 w-5 text-stone-400" />
            ) : (
              <Volume2 className="h-5 w-5 text-amber-300" />
            )}
          </button>

          {isActiveRun && (
            <button
              type="button"
              onClick={onPauseToggle}
              aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
              title={hud.phase === 'paused' ? 'Resume (P)' : 'Pause (P)'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-amber-200/15 bg-[#0c1511]/88 px-3 text-stone-100 shadow-lg transition-colors hover:border-amber-300/40 hover:bg-[#16241d] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              {hud.phase === 'paused' ? (
                <Play className="h-5 w-5 text-amber-300" />
              ) : (
                <Pause className="h-5 w-5 text-stone-100" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* Subtle Near-Miss feedback banner */}
      {hud.phase === 'playing' && showNearMiss && (
        <div className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center px-4">
          <div className="rounded-lg border border-amber-300/35 bg-[#0c1511]/90 px-3.5 py-1.5 text-xs font-bold tracking-wide text-amber-300 shadow-lg">
            Near Miss · +75 Score
          </div>
        </div>
      )}

      {/* Interactive First-Run Gesture Tutorial */}
      {hud.phase === 'playing' && hud.tutorialStep && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center px-4 pb-safe">
          <div className="w-full max-w-sm rounded-2xl border border-amber-300/30 bg-[#0d1713]/92 px-4 py-3 text-center shadow-2xl">
            <div className="text-sm font-bold text-amber-300">
              {TUTORIAL_COPY[hud.tutorialStep].title}
            </div>
            <div className="mt-0.5 text-xs text-stone-200">
              {TUTORIAL_COPY[hud.tutorialStep].detail}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
