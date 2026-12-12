/** Fire Emblem Awakening's unit data, as scripts/build-fe13-units.py writes it. */

export type Fe13Stat = 'hp' | 'str' | 'mag' | 'skl' | 'spd' | 'lck' | 'def' | 'res'
export type Fe13Stats = Record<Fe13Stat, number>

export const FE13_STATS: Fe13Stat[] = ['hp', 'str', 'mag', 'skl', 'spd', 'lck', 'def', 'res']
export const FE13_STAT_LABELS: Record<Fe13Stat | 'mov', string> = {
  hp: 'HP',
  str: 'Str',
  mag: 'Mag',
  skl: 'Skl',
  spd: 'Spd',
  lck: 'Lck',
  def: 'Def',
  res: 'Res',
  mov: 'Mov',
}

export interface Fe13Chapter {
  id: string
  label: string
  /** A paralogue's or DLC episode's: the story chapter whose clearing opens it (the chapter data's +0x14). */
  opensAfter?: string
}

export interface Fe13Join {
  /** 'start': yours as the chapter starts; 'event': during it; 'talk': recruited by a talk; 'visit': by a village; 'end': at its end. */
  how: 'start' | 'event' | 'talk' | 'visit' | 'end'
  with?: string[]
  turn?: number
  note?: string
}

export interface Fe13Support {
  partner: string
  /** The support points C, B, A and S need (null: no S with this partner). */
  levels: (number | null)[]
}

export interface Fe13Unit {
  id: string
  name: string
  female: boolean
  classId: string
  level: number
  joinChapter: string
  join: Fe13Join
  /** As they join: the class's bases plus their own. A child's real ones also take after their parents. */
  bases: Fe13Stats & { mov: number }
  /** Their own bases, added to the class's. */
  personal: Fe13Stats
  /** As they join on Hard and on Lunatic, where the person has extra levels there (static.bin +60, +61): the unit setup (0x2dd940) adds
   * that many levels' growth (personal, class and the person's +44 block), held at the maximums. */
  hardBases?: Fe13Stats
  lunaticBases?: Fe13Stats
  /** Personal growth rates; a class adds its own. */
  growths: Fe13Stats
  /** Added to every class's maximums (Str to Res). */
  modifiers: Omit<Fe13Stats, 'hp'>
  /** The classes a Second Seal opens to them, for a man and for a woman (a child takes their parents' for the child's own gender). */
  classSets: { male: string[]; female: string[] }
  /** A child's fixed parent. */
  parent?: string
  /** The skills they join with (the person's +72; a child also inherits two). */
  skills?: string[]
  supports: Fe13Support[]
  /** The village maiden Chrom marries when he has no one: not a unit, a person record of zeros with no class (PID_ダミー). */
  maiden?: true
  /** Their portrait's hair colour (face/FaceData). A child's in the game comes from a parent (logic.ts, hairOf). */
  hair?: string
}

export interface Fe13Class {
  id: string
  name: string
  female: boolean
  promoted: boolean
  bases: Fe13Stats & { mov: number }
  caps: Fe13Stats
  growths?: Fe13Stats
  /** The skills it teaches and the class level they come at. */
  skills: { skill: string; level: number }[]
  promotesTo: string[]
  /** The level it stops at: 30 for a special class (neither promoted nor promoting), else 20. */
  maxLevel?: number
  /** One of the DLC's two classes (the Dread Fighter, the Bride), each reached with a seal of its own. */
  dlc?: true
  /** The weapons it uses (each up to A; Dragonstone and Beaststone have no rank). */
  weapons: string[]
  /** What it gives a unit it's paired with, when it's the one behind: Mov, and on Str to Res the class's part (0x2b2c8c). */
  pairUp: Omit<Fe13Stats, 'hp'> & { mov: number }
}

export interface Fe13Skill {
  name: string
  /** Who can inherit it (RemovableSkillData +0x14, 0x27bc80): 0 any child, 2 a manakete child, 3 a taguel child; 1 (Special Dance),
   * 4 (the enemies' skills) and 5 (the DLC's) never. */
  pass: number
  /** The game's help text. */
  help: string
  /** Its place among the game's skill icons. */
  icon: number
  /** The item that teaches it to any unit (the DLC's scrolls; 0x2d5528). */
  item?: string
}

/** What the Avatar's asset or flaw changes. */
export interface Fe13AssetChange {
  bases: Fe13Stats
  growths: Fe13Stats
  /** HP's is always 0. */
  modifiers: Fe13Stats
}

/** One stat's asset and flaw (GameData's PersonalityData). */
export interface Fe13Asset {
  stat: Fe13Stat
  asset: Fe13AssetChange
  flaw: Fe13AssetChange
}
