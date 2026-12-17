export type GamePhase =
  | 'menu'
  | 'characters'
  | 'playing'
  | 'paused'
  | 'stumbling'
  | 'gameover';

export type BiomeId = 'temple' | 'jungle' | 'bridge' | 'underground' | 'passage';

export type LaneIndex = -1 | 0 | 1;

export type CharacterId =
  | 'kaelen'
  | 'aria'
  | 'kenji'
  | 'lyra'
  | 'zafir'
  | 'sora';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type ObstacleKind =
  | 'lowStone'
  | 'lowLog'
  | 'overheadArch'
  | 'overheadGate'
  | 'tallMonolith';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  gender: 'Male' | 'Female';
  title: string;
  description: string;
  cost: number;
  primaryColor: string;
  accentColor: string;
}

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  swipeSensitivity: number; // 1 (low/long swipe) .. 3 (high/snappy swipe), default 2
}

export interface SavedProgress {
  bestScore: number;
  coinBalance: number;
  totalCoinsEarned: number;
  unlockedCharacters: CharacterId[];
  selectedCharacter: CharacterId;
  tutorialCompleted: boolean;
  settings: GameSettings;
}

export type TutorialStep = 'lanes' | 'jump' | 'slide' | 'done' | null;

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  distance: number;
  coins: number;
  nearMisses: number;
  nearMissBannerId: number;
  speed: number;
  biome: BiomeId;
  bestScore: number;
  coinBalance: number;
  isNewBest: boolean;
  deathReason: 'obstacle' | 'chasm' | null;
  tutorialStep: TutorialStep;
  tutorialCompleted: boolean;
  selectedCharacter: CharacterId;
  previewCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  characterFromPaused: boolean;
  settings: GameSettings;
}

export const LANE_WIDTH = 2.4;
export const SEGMENT_LENGTH = 16;
export const SEGMENT_POOL_SIZE = 13;
export const TRACK_HALF_WIDTH = 3.9;

export const START_SPEED = 16.2;
export const MAX_SPEED = 36.0;
export const SPEED_ACCEL_PER_SEC = 0.16;

export const JUMP_VELOCITY = 14.8;
export const GRAVITY = 42.0;
export const SLIDE_DURATION = 0.68;

export const PLAYER_COLLISION_HALF_WIDTH = 0.36;
export const PLAYER_STAND_HEIGHT = 1.72;
export const PLAYER_SLIDE_HEIGHT = 0.86;

export const BIOME_LABELS: Record<BiomeId, string> = {
  temple: 'Ancient Stone Temple',
  jungle: 'Dense Jungle',
  bridge: 'Broken Bridge',
  underground: 'Underground Ruins',
  passage: 'Torch-Lit Passage',
};

export const BIOME_ORDER: BiomeId[] = [
  'temple',
  'jungle',
  'bridge',
  'underground',
  'passage',
];

export const SEGMENTS_PER_BIOME = 6;

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'kaelen',
    name: 'Kaelen',
    gender: 'Male',
    title: 'Urban Trailblazer',
    description: 'Runner in a textured grey hoodie, charcoal joggers, and white trainers.',
    cost: 0,
    primaryColor: '#777d80',
    accentColor: '#f4f4f1',
  },
  {
    id: 'aria',
    name: 'Aria',
    gender: 'Female',
    title: 'Denim Scout',
    description: 'Runner in a light denim jacket, white shirt, black jeans, and white trainers.',
    cost: 150,
    primaryColor: '#8faac1',
    accentColor: '#20242a',
  },
  {
    id: 'kenji',
    name: 'Kenji',
    gender: 'Male',
    title: 'Cap Runner',
    description: 'Athletic runner in a green T-shirt, cargo shorts, blue cap, and trainers.',
    cost: 300,
    primaryColor: '#5f8264',
    accentColor: '#3e638d',
  },
  {
    id: 'lyra',
    name: 'Lyra Vance',
    gender: 'Female',
    title: 'Expedition Scholar',
    description: 'Explorer in a cream knit sweater, grey leggings, and coral-soled trainers.',
    cost: 500,
    primaryColor: '#d7cdbb',
    accentColor: '#e77e6e',
  },
  {
    id: 'zafir',
    name: 'Zafir',
    gender: 'Male',
    title: 'Backpack Explorer',
    description: 'Trail runner carrying a backpack, with practical outdoor clothing and sturdy shoes.',
    cost: 800,
    primaryColor: '#6e7b62',
    accentColor: '#b07e54',
  },
  {
    id: 'sora',
    name: 'Sora',
    gender: 'Female',
    title: 'Jungle Guardian',
    description: 'Runner in a quilted teal jacket, dark jeans, ankle boots, and a red beanie.',
    cost: 1200,
    primaryColor: '#39908e',
    accentColor: '#b73c42',
  },
];

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.55,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: 'medium',
  swipeSensitivity: 2,
};
