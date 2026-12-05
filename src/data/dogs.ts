export type BreedId = 'sunny' | 'mochi' | 'bruno';
export type SquadMode = BreedId | 'all';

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
    hasCollar: false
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
    hasCollar: false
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
    hasCollar: true
  }
};

export const BREED_LIST: DogBreedConfig[] = [
  DOG_BREEDS.sunny,
  DOG_BREEDS.mochi,
  DOG_BREEDS.bruno
];
