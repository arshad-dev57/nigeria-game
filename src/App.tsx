/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { ActiveModal, GameOverlays } from './components/GameOverlays';
import { RunnerEngine } from './game/engine';
import { loadProgress } from './game/storage';
import { CharacterId, GameSettings, HudSnapshot, START_SPEED } from './game/types';

function createInitialHud(): HudSnapshot {
  const saved = loadProgress();
  return {
    phase: 'menu',
    score: 0,
    distance: 0,
    coins: 0,
    nearMisses: 0,
    nearMissBannerId: 0,
    speed: START_SPEED,
    biome: 'temple',
    bestScore: saved.bestScore,
    coinBalance: saved.coinBalance,
    isNewBest: false,
    deathReason: null,
    tutorialStep: null,
    tutorialCompleted: saved.tutorialCompleted,
    selectedCharacter: saved.selectedCharacter,
    previewCharacter: saved.selectedCharacter,
    unlockedCharacters: saved.unlockedCharacters,
    characterFromPaused: false,
    settings: saved.settings,
  };
}

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(createInitialHud);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new RunnerEngine(
      host,
      (snapshot) => setHud(snapshot),
      (lost) => setContextLost(lost),
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.startRun(false);
  }, []);

  const handleReplayTutorial = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.startRun(true);
  }, []);

  const handlePauseToggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (hud.phase === 'playing') {
      engine.pause();
    } else if (hud.phase === 'paused') {
      setActiveModal('none');
      engine.resume();
    }
  }, [hud.phase]);

  const handleResume = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.resume();
  }, []);

  const handleRestart = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.startRun(false);
  }, []);

  const handleMainMenu = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.returnToMenu();
  }, []);

  const handleMuteToggle = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleOpenCharacters = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.openCharacterSelect('menu');
  }, []);

  const handleOpenCharactersFromSettings = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.openCharacterSelect(hud.phase === 'paused' ? 'paused' : 'menu');
  }, [hud.phase]);

  const handleBackFromCharacters = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.closeCharacterSelect();
  }, []);

  const handleResumeFromCharacters = useCallback(() => {
    setActiveModal('none');
    const engine = engineRef.current;
    if (!engine) return;
    engine.closeCharacterSelect();
    engine.resume();
  }, []);

  const handlePreviewCharacter = useCallback((id: CharacterId) => {
    engineRef.current?.setPreviewCharacter(id);
  }, []);

  const handleSelectOrUnlockCharacter = useCallback((id: CharacterId) => {
    engineRef.current?.unlockOrSelectCharacter(id);
  }, []);

  const handleOpenModal = useCallback((modal: ActiveModal) => {
    engineRef.current?.playUiSound();
    setActiveModal(modal);
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    engineRef.current?.updateSettings(partial);
  }, []);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#0d1612]">
      <div
        ref={canvasHostRef}
        className="game-canvas-host absolute inset-0 h-full w-full"
      />

      <GameHud
        hud={hud}
        onPauseToggle={handlePauseToggle}
        onMuteToggle={handleMuteToggle}
        onBackFromCharacters={handleBackFromCharacters}
      />

      <GameOverlays
        hud={hud}
        activeModal={activeModal}
        contextLost={contextLost}
        onStart={handleStart}
        onReplayTutorial={handleReplayTutorial}
        onResume={handleResume}
        onResumeFromCharacters={handleResumeFromCharacters}
        onRestart={handleRestart}
        onMainMenu={handleMainMenu}
        onOpenCharacters={handleOpenCharacters}
        onOpenCharactersFromSettings={handleOpenCharactersFromSettings}
        onPreviewCharacter={handlePreviewCharacter}
        onSelectOrUnlockCharacter={handleSelectOrUnlockCharacter}
        onOpenModal={handleOpenModal}
        onUpdateSettings={handleUpdateSettings}
      />
    </main>
  );
}
