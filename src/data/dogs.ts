export type BreedId = 'sunny' | 'mochi' | 'bruno';
export type CoreCharacterId = BreedId | 'nailong' | 'you' | 'cole';
export type CharacterId = CoreCharacterId | `bestie_${string}`;

export type NailongExpression =
  | 'auto'
  | 'normal'
  | 'bleh'
  | 'happy'
  | 'pout'
  | 'hearts'
  | 'smug'
  | 'starry'
  | 'cry'
  | 'sleepy';

export type CoupleSkitId = 'hold_hands' | 'hug' | 'tease' | 'kiss' | 'jump_wave';
export type PropItemId = 'boombox' | 'boba' | 'cake';
export type WeatherEffectId = 'none' | 'hearts' | 'petals' | 'sparkles' | 'confetti';

export interface DogBreedConfig {
  id: BreedId;
  name: string;
  subtitle: string;
  mainColor: string;
  darkColor: string;
  lightColor: string;
  blushColor: string;
  scale: number;
  earStyle: 'floppy' | 'perky';
  tailStyle: 'plume' | 'curled' | 'stubby';
  hasFluffyRuff: boolean;
  hasCollar: boolean;
}

export interface CharacterMeta {
  id: CoreCharacterId;
  name: string;
  subtitle: string;
  emoji: string;
  accentColor: string;
  kind: 'puppy' | 'dragon' | 'human';
}

export const DOG_BREEDS: Record<BreedId, DogBreedConfig> = {
  sunny: {
    id: 'sunny',
    name: 'Sunny',
    subtitle: 'Golden Pup',
    mainColor: '#fbbf24',
    darkColor: '#b45309',
    lightColor: '#fef3c7',
    blushColor: '#fb7185',
    scale: 1.0,
    earStyle: 'floppy',
    tailStyle: 'plume',
    hasFluffyRuff: false,
    hasCollar: false,
  },
  mochi: {
    id: 'mochi',
    name: 'Mochi',
    subtitle: 'Pom Fluffball',
    mainColor: '#fdba74',
    darkColor: '#c2410c',
    lightColor: '#fff7ed',
    blushColor: '#f472b6',
    scale: 0.9,
    earStyle: 'perky',
    tailStyle: 'curled',
    hasFluffyRuff: true,
    hasCollar: false,
  },
  bruno: {
    id: 'bruno',
    name: 'Bruno',
    subtitle: 'Chunky Bully',
    mainColor: '#94a3b8',
    darkColor: '#334155',
    lightColor: '#f8fafc',
    blushColor: '#fb7185',
    scale: 1.05,
    earStyle: 'floppy',
    tailStyle: 'stubby',
    hasFluffyRuff: false,
    hasCollar: true,
  },
};

export const BREED_LIST: DogBreedConfig[] = [
  DOG_BREEDS.sunny,
  DOG_BREEDS.mochi,
  DOG_BREEDS.bruno,
];

export const CHARACTER_MAP: Record<CoreCharacterId, CharacterMeta> = {
  sunny: {
    id: 'sunny',
    name: 'Sunny',
    subtitle: 'Golden Pup',
    emoji: '🐶',
    accentColor: '#fbbf24',
    kind: 'puppy',
  },
  mochi: {
    id: 'mochi',
    name: 'Mochi',
    subtitle: 'Pom Fluff',
    emoji: '🦊',
    accentColor: '#fb923c',
    kind: 'puppy',
  },
  bruno: {
    id: 'bruno',
    name: 'Bruno',
    subtitle: 'Chunky Bully',
    emoji: '🐾',
    accentColor: '#64748b',
    kind: 'puppy',
  },
  nailong: {
    id: 'nailong',
    name: 'Nailong',
    subtitle: 'Milk Dragon',
    emoji: '🦖',
    accentColor: '#facc15',
    kind: 'dragon',
  },
  you: {
    id: 'you',
    name: 'You',
    subtitle: 'Track Jacket',
    emoji: '🕶️',
    accentColor: '#3f3f46',
    kind: 'human',
  },
  cole: {
    id: 'cole',
    name: 'Cole',
    subtitle: 'Rose Twin',
    emoji: '🌸',
    accentColor: '#fb7185',
    kind: 'human',
  },
};

export const CHARACTER_LIST: CharacterMeta[] = [
  CHARACTER_MAP.sunny,
  CHARACTER_MAP.mochi,
  CHARACTER_MAP.bruno,
  CHARACTER_MAP.nailong,
  CHARACTER_MAP.you,
  CHARACTER_MAP.cole,
];

export const NAILONG_EXPRESSIONS: { id: Exclude<NailongExpression, 'auto'>; label: string; emoji: string }[] = [
  { id: 'bleh', label: 'Bleh', emoji: '😛' },
  { id: 'happy', label: 'Happy', emoji: '😄' },
  { id: 'pout', label: 'Pout', emoji: '😤' },
  { id: 'hearts', label: 'Love', emoji: '😍' },
  { id: 'smug', label: 'Smug', emoji: '😏' },
  { id: 'starry', label: 'Starry', emoji: '🤩' },
  { id: 'cry', label: 'Baby Cry', emoji: '😭' },
  { id: 'sleepy', label: 'Sleepy', emoji: '😴' },
];
