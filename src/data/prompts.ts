import type { NailongExpression } from './dogs';

export const SPEECH_BUBBLES: Record<string, string[]> = {
  sunny: ['Henlo!! 🐾', 'Throw the ball!', 'Good boy vibes ✨'],
  mochi: ['Fluff check! ☁️', 'Snacks pls 🥺', 'Boop me!!'],
  bruno: ['Big chonk energy 💪', 'Got treats?', 'Cool shades 😎'],
  nailong: ['Bleh~ 😛', 'BOBA PLS!! 🧋', 'Belly squish!!', 'Mini fire! 🔥'],
  you: ['Looking good Cole 💕', 'Twinning! ✨', 'Squad goals!'],
  cole: ['Cute!! 🥰', 'Take a 4-Cut!', 'My fav people 🌸'],
  default: ['Barkada time! 🎉', 'Say cheese! 📸', 'Besties!! 💖'],
};

export interface SpotlightPrompt {
  title: string;
  dare: string;
}

export const SPOTLIGHT_PROMPTS: SpotlightPrompt[] = [
  { title: 'Cute Wink!', dare: 'Do your cutest wink for 3 seconds!' },
  { title: 'Nailong Bleh!', dare: 'Stick your tongue out like Nailong 😛' },
  { title: 'Heart Hands!', dare: 'Make a heart with the person next to you 💕' },
  { title: 'Treat Boss!', dare: 'Whoever gets picked buys boba next! 🧋' },
  { title: 'Model Pose!', dare: 'Strike your best 4-Cut photobooth pose 📸' },
  { title: 'Dance Break!', dare: 'Do a 5-second wiggle dance with the squad 🎶' },
];

export interface MatchFaceChallenge {
  id: Exclude<NailongExpression, 'auto'>;
  label: string;
  emoji: string;
  hint: string;
}

export const MATCH_FACE_CHALLENGES: MatchFaceChallenge[] = [
  { id: 'bleh', label: 'Nailong Bleh!', emoji: '😛', hint: 'Stick your tongue out!' },
  { id: 'happy', label: 'Big Happy Smile!', emoji: '😄', hint: 'Biggest grin for the camera!' },
  { id: 'hearts', label: 'Heart Eyes!', emoji: '😍', hint: 'Give your cutest love look!' },
  { id: 'pout', label: 'Grumpy Pout!', emoji: '😤', hint: 'Puff those cheeks!' },
  { id: 'starry', label: 'Starry-Eyed!', emoji: '🤩', hint: 'Open wide and shine bright!' },
];
