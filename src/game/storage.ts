import {
  CHARACTERS,
  CharacterId,
  DEFAULT_SETTINGS,
  GameSettings,
  SavedProgress,
} from './types';

const STORAGE_KEY = 'sunstone_sprint_progress_v2';
const LEGACY_STORAGE_KEY = 'sunstone_sprint_progress_v1';

const VALID_CHAR_IDS = new Set<CharacterId>(CHARACTERS.map((c) => c.id));

const LEGACY_CHAR_MAP: Record<string, CharacterId> = {
  tavi: 'aria',
  aurelia: 'kenji',
  corvus: 'sora',
};

function normalizeCharacterId(rawId: unknown): CharacterId | null {
  if (typeof rawId !== 'string') return null;
  const mapped = LEGACY_CHAR_MAP[rawId] ?? rawId;
  return VALID_CHAR_IDS.has(mapped as CharacterId) ? (mapped as CharacterId) : null;
}

function sanitizeSettings(raw: Partial<GameSettings> | undefined): GameSettings {
  const quality =
    raw?.graphicsQuality === 'low' || raw?.graphicsQuality === 'medium' || raw?.graphicsQuality === 'high'
      ? raw.graphicsQuality
      : DEFAULT_SETTINGS.graphicsQuality;

  const musicVolume =
    typeof raw?.musicVolume === 'number' && Number.isFinite(raw.musicVolume)
      ? Math.min(1, Math.max(0, raw.musicVolume))
      : DEFAULT_SETTINGS.musicVolume;

  const sfxVolume =
    typeof raw?.sfxVolume === 'number' && Number.isFinite(raw.sfxVolume)
      ? Math.min(1, Math.max(0, raw.sfxVolume))
      : DEFAULT_SETTINGS.sfxVolume;

  const swipeSensitivity =
    typeof raw?.swipeSensitivity === 'number' && Number.isFinite(raw.swipeSensitivity)
      ? Math.min(3, Math.max(1, Math.round(raw.swipeSensitivity)))
      : DEFAULT_SETTINGS.swipeSensitivity;

  return {
    musicVolume,
    sfxVolume,
    muted: Boolean(raw?.muted),
    graphicsQuality: quality,
    swipeSensitivity,
  };
}

export function loadProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Migrate v1 bestScore / totalCoins / muted cleanly if present
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as { bestScore?: number; totalCoins?: number; muted?: boolean };
        return {
          bestScore: typeof legacy.bestScore === 'number' ? Math.max(0, Math.floor(legacy.bestScore)) : 0,
          coinBalance: typeof legacy.totalCoins === 'number' ? Math.max(0, Math.floor(legacy.totalCoins)) : 0,
          totalCoinsEarned: typeof legacy.totalCoins === 'number' ? Math.max(0, Math.floor(legacy.totalCoins)) : 0,
          unlockedCharacters: ['kaelen'],
          selectedCharacter: 'kaelen',
          tutorialCompleted: false,
          settings: {
            ...DEFAULT_SETTINGS,
            muted: Boolean(legacy.muted),
          },
        };
      }
      return {
        bestScore: 0,
        coinBalance: 0,
        totalCoinsEarned: 0,
        unlockedCharacters: ['kaelen'],
        selectedCharacter: 'kaelen',
        tutorialCompleted: false,
        settings: { ...DEFAULT_SETTINGS },
      };
    }

    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const unlockedSet = new Set<CharacterId>(['kaelen']);
    if (Array.isArray(parsed.unlockedCharacters)) {
      for (const rawId of parsed.unlockedCharacters) {
        const valid = normalizeCharacterId(rawId);
        if (valid) unlockedSet.add(valid);
      }
    }
    const unlocked = Array.from(unlockedSet);

    const normalizedSelected = normalizeCharacterId(parsed.selectedCharacter);
    const selected: CharacterId =
      normalizedSelected && unlocked.includes(normalizedSelected)
        ? normalizedSelected
        : 'kaelen';

    return {
      bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      coinBalance: typeof parsed.coinBalance === 'number' && Number.isFinite(parsed.coinBalance) ? Math.max(0, Math.floor(parsed.coinBalance)) : 0,
      totalCoinsEarned: typeof parsed.totalCoinsEarned === 'number' && Number.isFinite(parsed.totalCoinsEarned) ? Math.max(0, Math.floor(parsed.totalCoinsEarned)) : 0,
      unlockedCharacters: unlocked,
      selectedCharacter: selected,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
      settings: sanitizeSettings(parsed.settings),
    };
  } catch {
    return {
      bestScore: 0,
      coinBalance: 0,
      totalCoinsEarned: 0,
      unlockedCharacters: ['kaelen'],
      selectedCharacter: 'kaelen',
      tutorialCompleted: false,
      settings: { ...DEFAULT_SETTINGS },
    };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-browsing errors gracefully
  }
}
