import type { Scene } from '../config/scenes';
import type { Profile } from '../config/npcProfiles';
import type { ZoneId } from '../config/venue';
import type { WorldId } from '../config/worlds';
import type { Diff, Rules } from '../config/balance';
import type { Rng } from './seededRandom';
import type { Grid } from './collision';
export interface Vec { x: number; z: number }
export type Mode = 'wedding' | 'speedrun' | 'daily' | 'survival';
export type Lang = 'en' | 'hinglish';
export type ActionId = 'brief' | 'long' | 'boundary' | 'help' | 'invite' | 'remind' | 'congratulate' | 'goodbye' | 'give' | 'photo';
export type GoalType = 'idle' | 'roam' | 'socialize' | 'eat' | 'rest' | 'dance' | 'approach' | 'support' | 'mission';
export type Fsm = 'idle' | 'travel' | 'perform' | 'approach' | 'hail' | 'encounter';
export interface Memory { type: 'ignored' | 'sprint' | 'boundary' | 'long' | 'brief' | 'gossip'; t: number; source: string }
export interface Goal { type: GoalType; x: number; z: number; npcId?: string; since: number; dur: number }
export interface Npc extends Vec {
  id: string; profile: Profile; px: number; pz: number; facing: number; moving: boolean; goal: Goal; fsm: Fsm; path: Vec[]; mood: number;
  suspicion: number; relationship: number; curiosity: number; visible: boolean; seenFor: number; lastSeen: (Vec & { t: number }) | null; memory: Memory[];
  cooldownUntil: number; partnerId: string | null; invited: boolean; invitedAt: number; needs: { hunger: number; fatigue: number; dance: number };
  thinkAt: number; performUntil: number; approachStart: number; replanAt: number; stuckFor: number; lastConcern: number; respectful: boolean;
  sprintId: number; sprintGain: number; repAt: number; repTotal: number; gossipAt: number; socialUntil: number; supportAt: number; bubble: { text: string; until: number; tone: 'talk' | 'alert' | 'gossip' } | null; scores: Record<string, number>; knownZone: ZoneId | null; scene: Scene | null; lines: number;
}
export interface Player extends Vec { px: number; pz: number; facing: number; moving: boolean; sprinting: boolean; sprintId: number; energy: number; reputation: number; slots: ItemId[]; restFor: number; gardenUsed: number; earbuds: boolean; phone: boolean; phoneFor: number; phoneHit: number }
export type ItemId = 'chai' | 'sweets';
export interface Mission { id: string; title: string; deps: string[]; stage: number; flags: Record<string, boolean>; state: 'locked' | 'available' | 'active' | 'completed'; completedAt: number | null }
export interface Quest { id: 'toy' | 'chai' | 'phone' | 'dance' | 'photohelp' | 'joota' | 'mehndi' | 'phool'; title: string; stage: number; spot?: Vec; progress: number; state: 'hidden' | 'active' | 'completed' }
export interface Duty { id: number; kind: 'meet' | 'dance'; npcId?: string; deadline: number; progress: number }
export interface Option { action: ActionId; label: string; e: number; r: number; s: number; dur: number; tag: string; give?: string; pose?: 'pranam'; /** What the guest says back, for tasks with their own lines. */ reply?: string }
export interface Encounter { npcId: string; forced: boolean; line: string; ai: boolean; options: Option[]; selected: number; elapsed: number }
export interface TimedAction { key: string; label: string; dur: number; t: number; done: () => void }
export interface Interactable extends Vec { key: string; label: string; name: string; dist: number; npcId?: string; run: () => void }
export type GameEvent =
  | { type: 'TASK_UPDATED'; id: string; done: boolean; text: string }
  | { type: 'NPC_NOTICED'; npcId: string; reason: string }
  | { type: 'ENCOUNTER_START'; npcId: string; forced: boolean } | { type: 'ENCOUNTER_RESOLVE'; npcId: string; action: ActionId; text: string; ai: boolean }
  | { type: 'ITEM_GAIN' | 'ITEM_USE'; item: string } | { type: 'METRIC_CHANGED'; metric: 'energy' | 'reputation' | 'suspicion'; delta: number; npcId?: string }
  | { type: 'WORLD_EVENT'; id: string; text: string; from?: string; tone?: 'info' | 'good' | 'bad' } | { type: 'CHAT'; from: string; text: string; about?: string } | { type: 'PHOTO' } | { type: 'SHOWER' } | { type: 'ROUND_END' };
export interface Result { won: boolean; reason: 'left' | 'time' | 'energy'; score: number; tier: 'S' | 'A' | 'B' | 'C' | null; missions: number; quests: number; energy: number; reputation: number; remaining: number; elapsed: number; awards: string[]; duties: number }
export interface Adaptation { curiosityBias: number; pastAvoid: string[]; pastBoundary: string[]; easier: boolean }
export interface World {
  seed: number; world: WorldId; mode: Mode; diff: Diff; d: Rules; name: string; chatQueue: { at: number; from: string; text: string }[]; chugli: { npcId: string; sorry: boolean }[]; phoneTold: boolean; lang: Lang; rng: Rng; phase: 'ready' | 'playing' | 'won' | 'lost'; elapsed: number; remaining: number; player: Player; npcs: Npc[]; byId: Record<string, Npc>;
  missions: Mission[]; quests: Quest[]; duties: Duty[]; dutySeq: number; nextDuty: number; carrying: { gift: boolean; plate: boolean; toy: boolean; phone: boolean; tea: boolean; photo: boolean; joota: boolean };
  taken: { chai: number; sweets: number; golgappa: number; earbuds: boolean }; hail: { npcId: string; t: number } | null; encounter: Encounter | null; action: TimedAction | null; focus: Interactable | null; helped: boolean; dinnerOpen: boolean;
  events: GameEvent[]; grid: Grid; globalCooldown: number; supportUntil: number; supportAt: number; warned: number[];
  director: { nextCheck: number; lastMajor: number; schedule: { id: string; at: number; fired: boolean }[]; interest: Partial<Record<GoalType, number>>; interestUntil: number };
  stats: { ignored: number; forced: number; boundaries: Set<string>; persistentTalks: number; longs: number; briefs: number; talks: number; duties: number; missed: number };
  adapt: Adaptation; result: Result | null; textProvider: ((w: World, n: Npc, actions: ActionId[]) => { line: string; reactions: Partial<Record<ActionId, string>> } | null) | null; aiReactions: Partial<Record<ActionId, string>> | null;
}
export interface Input { mx: number; mz: number; sprint: boolean; interact?: boolean; choice?: number; cancel?: boolean; use?: number; phone?: boolean; sorry?: boolean }
