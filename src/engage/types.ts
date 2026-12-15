/** Fire Emblem Engage's unit data, as scripts/build-fe17-units.py writes it. */

export type Fe17Stat = 'hp' | 'str' | 'mag' | 'dex' | 'spd' | 'def' | 'res' | 'lck' | 'bld'
export type Fe17Stats = Record<Fe17Stat, number>
export type Fe17StatsMov = Fe17Stats & { mov: number }

/** The game's status screen order. */
export const FE17_STATS: Fe17Stat[] = ['hp', 'str', 'mag', 'dex', 'spd', 'def', 'res', 'lck', 'bld']
export const FE17_STAT_LABELS: Record<Fe17Stat | 'mov', string> = {
  hp: 'HP',
  str: 'Str',
  mag: 'Mag',
  dex: 'Dex',
  spd: 'Spd',
  def: 'Def',
  res: 'Res',
  lck: 'Lck',
  bld: 'Bld',
  mov: 'Mov',
}

export interface Fe17Chapter {
  id: string
  label: string
}

export interface Fe17Unit {
  id: string
  name: string
  female: boolean
  classId: string
  level: number
  internalLevel: number
  /** Their own stats, kept apart from the class's bases (Unit.m_BaseCapability): shown = class base + own, held at the caps. */
  own: Fe17StatsMov
  /** As they join (the class's bases plus their own, held at the caps). */
  joinStats: Fe17StatsMov
  growths: Fe17Stats
  /** Added to every class's caps. */
  capMods: Fe17StatsMov
  /** Their innate weapon proficiency (a class marked + gives them a rank more in it). */
  innate: string[]
  /** Every proficiency they join with: innate, additional, and their starting class's weapons. */
  proficiencies: string[]
  personal: string[]
  /** Skill points they join with. */
  sp: number
  supportType: string
  joinChapter: string
  join: { how: string; note: string }
  expansionPass?: true
  /** When they can't be lost (they retreat instead): 'always', or until a chapter. */
  protected?: string
  /** The types their own record adds in any class (person.xml Attrs: Dragon, Fell Dragon), for effective weapons. */
  types?: string[]
}

export interface Fe17ClassWeapon {
  weapon: string
  /** 'always', or one of the class's choices ('choose 1', 'choose 2'). */
  use: string
  rank: string
  /** A rank more for a unit with innate proficiency in it. */
  plus?: true
}

export interface Fe17Class {
  id: string
  jid: string
  name: string
  help: string
  tier: 'base' | 'advanced' | 'special'
  maxLevel: number
  internalLevel: number
  moveType: string
  style: string
  bases: Fe17StatsMov
  caps: Fe17StatsMov
  /** Added to a unit's own growths. */
  growths: Fe17Stats
  weapons: Fe17ClassWeapon[]
  /** The proficiencies a unit needs to change into it: every one in `all`, and `choose` of `from`. */
  needs: { all: string[]; choose: number; from: string[] }
  skills: string[]
  /** The class skill and the level it's learned at (5; 25 in a class that goes to Lv 40). */
  learns?: { skill: string; level: number }
  promotesTo: string[]
  promotesFrom: string[]
  femaleOnly?: true
  /** The units alone who can be in it (a class without AnyoneCC: its person's default class or what it promotes to). */
  uniqueTo?: string[]
  expansionPass?: true
  /** The skill Maddening's foes in the class can have (job.xml LunaticSkill). */
  enemySkill?: string
  /** The item that changes a unit into it (the Mystic Satchel, the Mage Cannon). */
  items?: string[]
  /** The types its units are, for effective weapons (job.xml Attrs: Cavalry, Armored, Flying, Dragon, Fell Dragon). */
  types?: string[]
}

/** A class type (battle style) and what it gives. */
export interface Fe17ClassType {
  name: string
  help: string
  /** The tutorial's lines on it. */
  more: string[]
  /** Its classes' ids. */
  classes: string[]
}

export interface Fe17BondLevel {
  level: number
  /** Skills that can be inherited from this bond level on, with their SP. */
  inherit: { name: string; sp: number }[]
  /** Every sync skill and engage skill the unit has at this bond level. */
  sync: string[]
  engage: string[]
  /** What the synced emblem adds to the stats at this level. */
  stats: Partial<Fe17StatsMov>
  /** Weapon proficiency the bond level grants. */
  proficiency: string[]
  weapons?: unknown
}

/** A skill's other forms (skill.xml): while engaged, for each wearer of a ring worn by several, and the clause each class type adds. */
export interface Fe17SkillForms {
  engaged?: string
  wearers?: { who: string; name: string }[]
  types?: string[]
}

export interface Fe17Emblem {
  id: string
  name: string
  /** One bracelet worn by several (Edelgard, Dimitri and Claude; Chrom and Robin): their names, each with a face. */
  members?: string[]
  /** The chapter its ring first comes in (a switch half or Robin: their pair's); the spoiler block shows it from there. */
  joinChapter: string
  /** The chapter it's yours from, where that's later: a ring given after the battle (the exploration after it, the Somniel once it's
   * cleared) is yours from the next chapter; until then the spoiler block shows the Emblem without its abilities or Bond Rings. */
  controlFrom?: string
  /** The paralogue that lifts its bond cap: the spoiler block shows the levels past the cap once it can be played. */
  bondUnlock?: string
  /** The ring's name (a switch half or a shared bond has none of its own). */
  ring?: string
  expansionPass?: true
  engageAttack?: string
  /** The linked engage attack: with the Emblem named synced or engaged on an adjacent ally (Emblem Alear's Bond Blast: beside the
   * ally its Engage+ engaged). */
  engageAttackLink?: { name: string; with?: string }
  bondCap: number
  levels: Fe17BondLevel[]
  /** Its skills' and engage attacks' other forms, by the name shown. */
  forms?: Record<string, Fe17SkillForms>
}

/** A bond ring at one rank: what it adds while worn, and the skill an S rank can carry. */
export interface Fe17RingRank {
  rank: 'C' | 'B' | 'A' | 'S'
  stats: Partial<Fe17StatsMov>
  skills?: string[]
}

/** A bond ring: one hero of an Emblem's world, at each rank it comes in (the Expansion Pass's at S alone). */
export interface Fe17BondRing {
  name: string
  ranks: Fe17RingRank[]
}

/** One game's bond rings (ring.xml names each set by the game's own short title). */
export interface Fe17BondRingSet {
  game: string
  /** The Emblem whose pedestal forges them, and Engage's name for its world (the Expansion Pass's three have neither). */
  emblem?: string
  world?: string
  /** Shown from here with the spoiler block on: the chapter the Emblem's ring first comes in (the Expansion Pass's three: the first
   * visit to the Somniel, where they're given). */
  joinChapter: string
  expansionPass?: true
  rings: Fe17BondRing[]
}

export interface Fe17Support {
  a: string
  b: string
  /** The highest rank: C, B or A. */
  top: string
  /** The support points in all each rank needs (reliance.xml 必要経験値). */
  points?: { C: number; B: number; A: number }
}

/** Bonds and supports (god.xml 絆レベル, params.xml). */
export interface Fe17BondRules {
  /** Each bond level from 2: the bond EXP in all, the support conversation that holds it until seen, Emblem Training's fragments. */
  bond: { level: number; exp: number; talk?: string; cost: number }[]
  /** What each action gives in bond EXP. */
  bondExp: [string, number][]
  /** Support points: the score a battle beside, a heal and a dance add, what each unit's top three partners gain after a battle, the
   * Arena's sparring and how many times it can be done between battles. */
  supportGain: { adjacent: number; staff: number; dance: number; top: number[]; arena: number; arenaTimes: number }
}

/** The Somniel's gifts and meals (item.xml 贈り物, cook.xml). */
export interface Fe17Somniel {
  gifts: string[]
  dishes: { name: string; stats: Partial<Record<'str' | 'spd' | 'def' | 'mag' | 'res', number>> }[]
  units: Record<
    string,
    {
      likes?: string[]
      dislikes?: string[]
      likesDishes?: string[]
      dislikesDishes?: string[]
      cooks?: { best: string[]; good: string[]; worst: string[] }
    }
  >
}

export interface Fe17Booster {
  name: string
  raises: Partial<Fe17StatsMov>
}
