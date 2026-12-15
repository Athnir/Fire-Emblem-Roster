/** Fire Emblem: Three Houses' unit data, as scripts/build-fe16-units.py writes it. */

export type Fe16Stat = 'hp' | 'str' | 'mag' | 'dex' | 'spd' | 'lck' | 'def' | 'res' | 'cha'
export type Fe16Stats = Record<Fe16Stat, number>
export type Fe16StatsMov = Fe16Stats & { mov: number }

export const FE16_STATS: Fe16Stat[] = ['hp', 'str', 'mag', 'dex', 'spd', 'lck', 'def', 'res', 'cha']
export const FE16_STAT_LABELS: Record<Fe16Stat | 'mov', string> = {
  hp: 'HP',
  str: 'Str',
  mag: 'Mag',
  dex: 'Dex',
  spd: 'Spd',
  lck: 'Lck',
  def: 'Def',
  res: 'Res',
  cha: 'Cha',
  mov: 'Mov',
}

/** The eleven skills, as the game orders them. */
export type Fe16Skill = 'sword' | 'lance' | 'axe' | 'bow' | 'brawl' | 'reason' | 'faith' | 'authority' | 'armor' | 'riding' | 'flying'
export const FE16_SKILLS: Fe16Skill[] = ['sword', 'lance', 'axe', 'bow', 'brawl', 'reason', 'faith', 'authority', 'armor', 'riding', 'flying']
export const FE16_SKILL_LABELS: Record<Fe16Skill, string> = {
  sword: 'Sword',
  lance: 'Lance',
  axe: 'Axe',
  bow: 'Bow',
  brawl: 'Brawling',
  reason: 'Reason',
  faith: 'Faith',
  authority: 'Authority',
  armor: 'Heavy Armor',
  riding: 'Riding',
  flying: 'Flying',
}
export const FE16_RANKS = ['E', 'E+', 'D', 'D+', 'C', 'C+', 'B', 'B+', 'A', 'A+', 'S', 'S+']

/** The four routes of Part II: Crimson Flower and Silver Snow (the Black Eagles), Azure Moon (the Blue Lions), Verdant Wind (the
 * Golden Deer). */
export type Fe16Route = 'cf' | 'ss' | 'am' | 'vw'
/** The three houses: the Black Eagles, the Blue Lions, the Golden Deer. */
export type Fe16House = 'be' | 'bl' | 'gd'

/** Something a unit learns at a skill rank: an ability, a combat art or a spell. */
export interface Fe16Learn {
  skill: Fe16Skill
  rank: string
  name: string
  kind: 'ability' | 'art' | 'spell'
}

/** What a unit from another house (or the staff) needs to join you (fixed_lobby_common.bin section 4). */
export interface Fe16Recruit {
  stat?: { stat: Fe16Stat; value: number }
  skill?: { skill: Fe16Skill; rank: string }
  /** Byleth's level (the staff). */
  bylethLevel?: number
  /** Joins a female Byleth with no requirements (Sylvain). */
  femaleByleth?: true
  /** When the monastery script offers it, where it isn't every chapter. */
  window?: string
}

export interface Fe16Unit {
  id: string
  name: string
  female: boolean
  /** The house they're a student of. */
  house: string | null
  allegiance: string
  classId: string
  level: number
  /** At Lv 1, as the person record keeps them. */
  bases: Fe16StatsMov
  growths: Fe16Stats
  /** Their own maximums; classes have none. */
  caps: Fe16Stats
  crests: { name: string; minor: boolean }[]
  /** Starting skill ranks. */
  ranks: Partial<Record<Fe16Skill, string>>
  strengths: Fe16Skill[]
  weaknesses: Fe16Skill[]
  /** A budding talent: a skill that becomes a strength once trained enough, with what it teaches and how many training sessions in
   * the skill it takes (persondata section 11 +2: 12, Byleth's 6). */
  budding?: { skill: Fe16Skill; name: string; kind: 'ability' | 'art'; sessions: number }
  /** Their two study goals (persondata section 14), which a join partway raises too. */
  goals?: Fe16Skill[]
  /** The skills they tutor Byleth in at faculty training (persondata section 13). */
  tutors?: Fe16Skill[]
  /** Their personal ability, and its Part II form where they have one. */
  personal: string[]
  /** What they learn at their skill ranks, beyond what every unit learns. */
  learns: Fe16Learn[]
  /** Classes certified as they join. */
  certified: string[]
  /** The routes they can be yours on. */
  routes: Fe16Route[]
  /** The chapter they can first be yours in, by the house taught (1 where not given): what the spoiler block opens. */
  joinsAt?: Partial<Record<Fe16House, number>>
  /** The chapter they leave in for good, by route: with the spoiler block on, they drop out from then. */
  leavesAt?: Partial<Record<Fe16Route, number>>
  /** The level-up's two-point minimum applies to them (persondata section 3 +8 bit 7): not the staff and knights. */
  minimumTwo?: true
  /** Random level-ups the time skip gives them (section 3 +0). */
  timeskipLevels?: number
  /** The class they're put in when they join partway: from Lv 5 the first, from Lv 10 the second (fixed_lobby_common.bin). */
  recruitClasses?: [string, string]
  /** 'lord': Byleth; 'house': only in their own house; 'student': their house, or recruited by another; 'recruit': staff and DLC
   * units, recruited; 'auto': joins on their own. */
  join: { how: 'lord' | 'house' | 'student' | 'recruit' | 'auto'; house?: string; note?: string }
  recruit?: Fe16Recruit
  notes?: string[]
  /** When they leave and come back (blank under the spoiler block). */
  away?: string[]
  dlc?: true
}

export interface Fe16Class {
  id: string
  name: string
  nameFemale?: string
  tier: 'Starting' | 'Beginner' | 'Intermediate' | 'Advanced' | 'Master' | 'DLC' | 'Unique'
  /** The level its exam needs. */
  level: number
  /** HP to Res. */
  bases: Omit<Fe16Stats, 'cha'>
  /** Added to the unit's own growth rates. */
  growths: Fe16StatsMov
  /** Added to the unit's stats while in the class. */
  boosts: Fe16StatsMov
  /** Added while mounted. */
  mount?: Partial<Fe16StatsMov>
  types: string[]
  gender: 'any' | 'male' | 'female'
  /** Its certification exam: the seal and the skill ranks it asks for. */
  exam?: {
    seal: string | null
    ranks: Partial<Record<Fe16Skill, string>>
    /** The pass rate lost per rank short (classdata section 1 +0). */
    cost?: number
    /** A beginner exam: the skill closest to its rank counts alone. */
    anyOne?: true
  }
  /** What mastering it teaches. */
  mastery: string[]
  /** What winning the White Heron Cup teaches with the class (the Dancer: Sword Avo +20 and Sword Dance, 0x1ffaf0). */
  alsoTeaches?: string[]
  /** Its class abilities. */
  abilities: string[]
  /** The only units who can be in it. */
  who?: string[]
  /** Reached outside the exams (the Dancer: the White Heron Cup). */
  unique?: true
  dlc?: true
  /** The growths a unit joining partway in this class is levelled with (classdata +0x13, +0x1e). */
  joinGrowths: Fe16StatsMov
  /** How the story gives a unique class. */
  given?: string
  /** A class that must be certified first (the Dark Bishop's Dark Mage, the Trickster's Thief). */
  requires?: string
  /** Its certification ranks (classdata section 1): a unit joining partway in it is raised to them. */
  ranks?: Partial<Record<Fe16Skill, string>>
  /** The skill EXP it adds to each action in a skill (classdata +57..+67). */
  skillBonus?: Partial<Record<Fe16Skill, number>>
  /** The class EXP it takes to master it (classdata +74). */
  masteryExp: number
}

export interface Fe16Support {
  a: string
  b: string
  /** The support conversations, C to S. */
  talks: string[]
  /** Not a unit (Rhea, Sothis): their name. */
  npc?: string
  pairedEnding?: true
  /** The pair's support point bonus in percent (persondata section 10 +8), on every gain. */
  bonus?: number
}

/** A combat art's numbers (fixed_data.bin section 7). */
export interface Fe16ArtStat {
  mt: number
  hit: number
  avo: number
  crit: number
  /** The weapon uses it costs. */
  cost: number
  range: string
  effective: string[]
  /** The class it works in alone (Hunter's Volley, Assassinate...). */
  classOnly?: string
  magic?: true
}

/** A spell's numbers and help text (fixed_data.bin section 1). */
export interface Fe16SpellStat {
  /** Black magic, dark magic or white magic: the names the Uses and Range abilities use. */
  kind: string
  /** Its Mt is what it heals. */
  heals?: true
  mt: number
  hit: number
  crit: number
  wt: number
  /** "1-2", "3-10", "1 to a range from Mag", "the whole map". */
  range: string
  /** A battle's uses. */
  uses: number
  effective: string[]
  /** The game's help text. */
  text: string
  /** What the flags add that the help text doesn't say. */
  notes?: string[]
}

/** One of a unit's final lines at a tea party, and the reactions right for it. */
export interface Fe16TeaLine {
  text: string
  right: string[]
  /** Constance's second set: her other self's lines. */
  set?: number
}

/** A unit's tea party, gifts and lost items (the Affection tab). */
export interface Fe16Affection {
  teas: string[]
  /** The general topics they like. */
  topics: string[]
  /** Their own topic, which only they have. */
  personalTopic: string
  lines: Fe16TeaLine[]
  likes: string[]
  dislikes: string[]
  /** The flower they like, liked as a gift. */
  flower?: string
  lostItems: { name: string; clue: string }[]
}

export interface Fe16TeaParty {
  /** Every general topic, in the game's order. */
  topics: string[]
  /** The final phase's reactions, in the game's order. */
  reactions: string[]
  /** Gifts everyone likes (the Owl Feather). */
  likedByAll: string[]
}
