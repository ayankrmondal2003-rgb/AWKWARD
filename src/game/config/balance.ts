export type Diff = 'easy' | 'medium' | 'hard';
/** Difficulty changes time, patience and costs. Medium is the balance the rest of this file describes. */
export interface Rules { time: number; drain: number; cost: number; curious: number; speed: number; hail: number; notice: number; ignoreR: number; exit: number; startR: number; cooldown: number; phoneGrace: number; phoneEvery: number; score: number }
export const DIFF: Record<Diff, Rules> = {
  easy: { time: 1.3, drain: .7, cost: .75, curious: -.15, speed: .88, hail: 6, notice: .65, ignoreR: -3, exit: 30, startR: 65, cooldown: 1.4, phoneGrace: 10, phoneEvery: 3, score: .9 },
  medium: { time: 1, drain: 1, cost: 1, curious: 0, speed: 1, hail: 4, notice: 1, ignoreR: -4, exit: 40, startR: 60, cooldown: 1, phoneGrace: 7, phoneEvery: 2, score: 1 },
  hard: { time: .7, drain: 1.5, cost: 1.5, curious: .15, speed: 1.12, hail: 3, notice: 1.5, ignoreR: -7, exit: 60, startR: 45, cooldown: .7, phoneGrace: 4, phoneEvery: 1.2, score: 1.2 },
};
/** Every tunable number lives here. Values follow PRD v1 unless README lists a deviation. */
export const BAL = {
  step: 1 / 30,
  time: { wedding: 300, daily: 300, speedrun: 180, survival: Infinity, warn: [60, 15] },
  start: { energy: 100, reputation: 60 },
  move: { walk: 3.2, sprint: 5.0, radius: 0.28, interact: 1.5 },
  energy: { busyDrain: 0.18, sprintDrain: 0.6, low: 25 },
  garden: { warmup: 2, perSecond: 1.5, earbudsBonus: 0.5, cap: 40 },
  items: { chai: { energy: 12, use: 2, limit: 2 }, sweets: { energy: 8, use: 1, limit: 1 }, golgappa: { energy: 6, use: 2, limit: 2 }, slots: 4 },
  dinner: { energy: 18, plate: 2, eat: 4 },
  actions: {
    brief: { dur: 2, e: 4, r: 3, s: -10 },
    long: { dur: 5, e: 12, r: 8, s: -18 },
    boundary: { dur: 1.5, e: 2, r: 0, s: -12 },
    help: { dur: 3, e: 3, r: 2, s: -8 },
    invite: { dur: 3, e: 3, r: 2, s: -8 },
    remind: { dur: 1, e: 1, r: 0, s: -4 },
    congratulate: { dur: 2, e: 4, r: 3, s: -10 },
    goodbye: { dur: 1.5, e: 2, r: 0, s: -12 },
    give: { dur: 1.5, e: 0, r: 0, s: -10 },
    photo: { dur: 3, e: 0, r: 0, s: -10 },
  },
  longMult: { supportive: 0.7, neutral: 1, persistent: 1.3 },
  affectionateBonus: 2,
  ignore: { s: 18 },
  social: { repEvery: 30, repCap: 12, cooldown: 15, boundaryCooldown: 20, globalBuffer: 6, voluntaryBuffer: 1.5 },
  suspicion: { sprintPerSec: 3, sprintCap: 12, decayAfter: 4, decay: 2, respectDecay: 4, gossip: 5, gossipCap: 40, abandon: 8 },
  vision: { supportive: 5, neutral: 6, persistent: 7, halfAngle: 55 * Math.PI / 180, near: 1.5 },
  ai: { think: 0.5, perceive: 0.2, hold: 2, approachUnseen: 4, approachMax: 8, gossipEvery: 20, replan: 0.5, stuck: 1, noise: 0.03, scriptedGreetBonus: 0.35, approachSpeed: 3.5, greetAfter: 0.9, rearm: 24, followLastSeen: 0.85, seekBonus: 0.6 },
  mission: { gift: 2, giftR: 8, elders: 8, couple: 8, photoR: 10, dinnerR: 4, goodbyeR: 6, reminder: 15, photoFallback: 40, gatherRadius: 3.2, helpers: ['mom', 'arjun', 'sona', 'neel'] as string[], dinnerFrom: 42, dinnerBy: 58 },
  director: { every: 5, gap: 20, support: 12 },
  chat: { apology: 2, replyGap: 2.2 },
  quest: { score: 100, danceSeconds: 5, danceEnergy: 5 },
  score: { mission: 200, quest: 100, e: 5, r: 5, t: 2, S: 2400, A: 2100, B: 1750 },
  survival: { drain: 0.22, ramp: 0.0032, deadline: 50, reward: 11, miss: 14, every: 14 },
} as const;
