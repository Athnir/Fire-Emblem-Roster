import { describe, expect, it } from 'vitest'
import { FE13_CHAPTERS, FE13_CLASSES, FE13_FAMILY_SUPPORT, FE13_UNITS } from '../fe13Units'
import { FE13_DATA } from '../../../games/fe13'
import { dlcClassesFor, familySupports, inheritableFrom, reachableSkills, withDifficulty } from '../../../awakening/logic'

// Serenes Forest's Awakening tables, copied here to check the data built from the game's files against them.
// Base stats (characters/base-stats/main-story): Lv, HP, Str, Mag, Skl, Spd, Lck, Def, Res, Mov, the first figure of each (it adds
// what equipment and Taguel or Manakete forms give after a +). For a child it's their own part (their real bases take after the
// parents), and Morgan's Mov is blank (his class varies).
const SF_BASES: Record<string, (number | null)[]> = {"Avatar": [1, 19, 6, 5, 5, 6, 4, 6, 4, 5], "Chrom": [1, 20, 7, 1, 8, 8, 5, 7, 1, 6], "Lissa": [1, 17, 1, 5, 4, 4, 8, 3, 4, 5], "Frederick": [1, 28, 13, 2, 12, 10, 6, 14, 3, 7], "Sully": [2, 20, 7, 1, 8, 8, 6, 7, 2, 7], "Virion": [2, 19, 6, 0, 9, 5, 7, 6, 1, 5], "Stahl": [2, 22, 8, 0, 7, 6, 5, 8, 1, 7], "Vaike": [3, 24, 9, 0, 8, 6, 4, 5, 0, 5], "Miriel": [1, 18, 0, 6, 5, 7, 6, 3, 4, 5], "Sumia": [1, 18, 6, 3, 11, 11, 8, 5, 7, 7], "Kellam": [5, 21, 10, 0, 7, 5, 3, 12, 2, 4], "Donnel": [1, 16, 4, 0, 2, 3, 11, 3, 0, 5], "Lon'qu": [4, 20, 6, 1, 12, 13, 7, 7, 2, 5], "Ricken": [3, 20, 3, 8, 6, 5, 10, 6, 3, 5], "Maribelle": [3, 18, 0, 5, 4, 6, 5, 3, 6, 7], "Panne": [6, 28, 8, 1, 9, 10, 8, 7, 3, 6], "Gaius": [5, 22, 7, 0, 13, 15, 6, 5, 2, 5], "Cordelia": [7, 25, 9, 3, 13, 12, 9, 8, 8, 7], "Gregor": [10, 30, 12, 0, 13, 11, 8, 10, 2, 5], "Nowi": [3, 18, 4, 0, 2, 3, 8, 2, 2, 6], "Libra": [1, 38, 14, 15, 13, 13, 10, 11, 16, 6], "Tharja": [10, 25, 4, 11, 5, 12, 3, 10, 7, 5], "Anna": [1, 35, 12, 17, 22, 21, 25, 8, 10, 6], "Olivia": [1, 18, 3, 1, 8, 9, 5, 3, 2, 5], "Cherche": [12, 30, 14, 1, 12, 11, 8, 15, 2, 7], "Henry": [12, 28, 6, 13, 14, 8, 10, 12, 5, 5], "Say'ri": [1, 39, 17, 7, 23, 26, 20, 12, 10, 6], "Tiki": [20, 39, 18, 10, 14, 16, 18, 15, 12, 6], "Basilio": [10, 56, 30, 3, 25, 21, 18, 20, 8, 6], "Flavia": [10, 48, 25, 5, 28, 26, 21, 23, 11, 6], "Lucina": [10, 12, 5, 1, 8, 4, 13, 3, 3, 5], "Owain": [10, 10, 4, 4, 5, 6, 9, 6, 5, 5], "Inigo": [10, 11, 5, 2, 4, 9, 12, 4, 4, 5], "Brady": [10, 9, 6, 5, 4, 2, 10, 7, 4, 5], "Kjelle": [10, 10, 6, 2, 6, 5, 11, 3, 3, 4], "Cynthia": [10, 7, 5, 2, 4, 10, 17, 6, 6, 8], "Severa": [10, 8, 6, 1, 7, 6, 6, 6, 5, 5], "Gerome": [10, 13, 8, 0, 4, 8, 5, 5, 1, 8], "Morgan": [10, 9, 6, 8, 7, 6, 7, 3, 7, null], "Yarne": [10, 16, 9, 1, 4, 4, 13, 6, 1, 6], "Laurent": [10, 10, 3, 7, 7, 4, 11, 4, 5, 5], "Noire": [10, 8, 5, 3, 4, 7, 10, 4, 6, 5], "Nah": [10, 5, 3, 3, 5, 6, 8, 3, 3, 6], "Gangrel": [15, 49, 21, 20, 29, 33, 15, 18, 17, 6], "Walhart": [30, 71, 39, 15, 33, 32, 30, 35, 19, 8], "Emmeryn": [10, 42, 5, 26, 23, 25, 13, 12, 20, 6], "Yen'fay": [20, 60, 30, 5, 39, 40, 28, 21, 18, 6], "Aversa": [20, 55, 24, 31, 29, 32, 26, 21, 28, 8], "Priam": [20, 74, 40, 3, 44, 38, 35, 39, 25, 6]}

// Growth rates (characters/growth-rates/base, classes/growth-rates): HP, Str, Mag, Skl, Spd, Lck, Def, Res. The game's are decoded from
// the files (scripts/fe13_growths.py: CipherData and a key from the record's place and the stat).
const SF_PERSONAL_GROWTHS: Record<string, number[]> = {"Avatar": [40, 40, 35, 35, 35, 55, 30, 20], "Chrom": [45, 40, 10, 40, 40, 70, 35, 20], "Lissa": [35, 25, 35, 30, 35, 65, 15, 35], "Frederick": [60, 40, 10, 40, 35, 40, 40, 20], "Sully": [40, 35, 20, 40, 40, 60, 35, 20], "Virion": [35, 40, 30, 40, 45, 40, 25, 25], "Stahl": [50, 45, 10, 35, 30, 50, 50, 10], "Vaike": [60, 50, 10, 45, 35, 45, 40, 5], "Miriel": [35, 15, 40, 40, 40, 50, 20, 30], "Sumia": [35, 30, 20, 45, 45, 60, 25, 30], "Kellam": [50, 40, 15, 40, 35, 35, 55, 30], "Donnel": [50, 45, 15, 40, 45, 80, 35, 15], "Lon'qu": [40, 35, 20, 50, 50, 55, 25, 20], "Ricken": [50, 20, 35, 30, 30, 65, 30, 25], "Maribelle": [30, 20, 40, 40, 30, 80, 10, 40], "Panne": [60, 45, 15, 50, 55, 40, 40, 15], "Gaius": [50, 45, 15, 45, 45, 35, 25, 15], "Cordelia": [50, 45, 15, 35, 35, 45, 40, 25], "Gregor": [60, 40, 10, 40, 30, 45, 40, 10], "Nowi": [70, 45, 35, 30, 30, 65, 50, 35], "Libra": [45, 25, 35, 45, 35, 45, 25, 30], "Tharja": [40, 25, 45, 25, 45, 40, 35, 20], "Anna": [45, 30, 30, 35, 35, 80, 30, 30], "Olivia": [40, 35, 25, 45, 45, 60, 20, 20], "Cherche": [55, 40, 20, 40, 35, 50, 45, 10], "Henry": [45, 35, 35, 45, 40, 40, 40, 20], "Say'ri": [50, 35, 20, 40, 40, 45, 35, 30], "Tiki": [80, 40, 40, 35, 30, 80, 45, 45], "Basilio": [65, 45, 10, 40, 35, 45, 40, 15], "Flavia": [50, 35, 20, 45, 45, 55, 30, 25], "Gangrel": [40, 40, 30, 50, 50, 30, 30, 30], "Walhart": [75, 60, 10, 30, 30, 45, 45, 25], "Emmeryn": [45, 10, 55, 40, 40, 70, 25, 35], "Yen'fay": [60, 45, 10, 45, 50, 60, 30, 20], "Aversa": [45, 25, 45, 35, 40, 65, 30, 30], "Priam": [80, 60, 10, 40, 30, 50, 40, 10], "Lucina": [45, 35, 20, 45, 45, 80, 25, 25], "Owain": [45, 40, 30, 45, 35, 50, 30, 30], "Inigo": [50, 35, 15, 35, 45, 65, 30, 20], "Brady": [55, 30, 40, 25, 30, 60, 30, 30], "Kjelle": [40, 35, 25, 40, 45, 55, 40, 20], "Cynthia": [45, 35, 20, 25, 45, 70, 30, 30], "Severa": [45, 40, 10, 45, 35, 35, 40, 30], "Gerome": [65, 50, 15, 40, 40, 30, 40, 10], "Morgan": [35, 35, 40, 40, 40, 50, 25, 25], "Yarne": [70, 50, 10, 45, 40, 60, 45, 10], "Laurent": [45, 20, 40, 40, 30, 50, 25, 35], "Noire": [30, 45, 40, 35, 50, 40, 30, 40], "Nah": [70, 35, 35, 45, 35, 70, 45, 40]}
// "A/B" names both classes; Taguel (M) and (F) are the two Taguel classes.
const SF_CLASS_GROWTHS: Record<string, number[]> = {"Lord": [40, 20, 0, 20, 20, 0, 10, 5], "Great Lord": [40, 20, 0, 20, 20, 0, 10, 5], "Tactician": [40, 15, 15, 15, 15, 0, 10, 10], "Grandmaster": [40, 15, 15, 15, 15, 0, 10, 10], "Cavalier": [45, 20, 0, 20, 20, 0, 10, 5], "Paladin": [45, 20, 0, 20, 20, 0, 10, 10], "Great Knight": [50, 25, 0, 15, 15, 0, 15, 5], "Knight": [50, 25, 0, 15, 10, 0, 15, 5], "General": [50, 25, 0, 15, 10, 0, 15, 10], "Myrmidon": [40, 20, 0, 25, 25, 0, 5, 5], "Swordmaster": [40, 20, 0, 25, 25, 0, 5, 10], "Mercenary": [45, 20, 0, 25, 20, 0, 10, 5], "Hero": [45, 20, 0, 25, 20, 0, 10, 5], "Fighter": [45, 25, 0, 20, 15, 0, 10, 5], "Warrior": [45, 25, 0, 20, 15, 0, 10, 5], "Barbarian": [50, 25, 0, 15, 20, 0, 5, 5], "Berserker": [50, 25, 0, 15, 20, 0, 5, 5], "Archer": [45, 15, 0, 30, 15, 0, 10, 5], "Sniper": [45, 15, 0, 30, 15, 0, 15, 5], "Bow Knight": [50, 20, 0, 25, 20, 0, 5, 5], "Thief": [35, 15, 5, 25, 25, 0, 5, 5], "Assassin": [40, 20, 0, 30, 25, 0, 5, 5], "Trickster": [35, 10, 15, 25, 20, 0, 5, 10], "Pegasus Knight": [40, 15, 5, 25, 25, 0, 5, 10], "Falcon Knight": [40, 15, 10, 25, 25, 0, 5, 10], "Dark Flier": [40, 10, 15, 20, 20, 0, 5, 10], "Wyvern Rider/Lord": [45, 30, 0, 15, 15, 0, 10, 5], "Griffon Rider": [45, 25, 0, 20, 20, 0, 5, 5], "Mage": [35, 0, 20, 20, 20, 0, 5, 10], "Sage": [35, 0, 20, 20, 20, 0, 5, 10], "Dark Mage": [50, 5, 15, 15, 15, 0, 10, 10], "Sorcerer": [45, 0, 20, 15, 15, 0, 10, 10], "Dark Knight": [50, 15, 15, 15, 15, 0, 10, 5], "Priest": [35, 5, 15, 15, 15, 0, 5, 15], "Cleric": [35, 5, 15, 15, 15, 0, 5, 15], "War Monk/Cleric": [45, 15, 15, 10, 15, 0, 10, 10], "Troubadour": [35, 0, 20, 10, 20, 0, 5, 15], "Valkyrie": [35, 0, 20, 10, 20, 0, 5, 15], "Villager": [35, 10, 0, 5, 5, 0, 10, 5], "Dancer": [35, 5, 0, 25, 25, 0, 5, 5], "Taguel (M)": [45, 20, 0, 15, 15, 0, 15, 5], "Taguel (F)": [40, 15, 0, 20, 20, 0, 10, 5], "Manakete": [50, 20, 5, 20, 20, 0, 15, 15], "Lodestar": [40, 20, 0, 20, 20, 0, 10, 5], "Conqueror": [50, 20, 5, 15, 15, 0, 10, 10], "Dread Fighter": [40, 20, 10, 20, 20, 0, 10, 10], "Bride": [40, 20, 10, 20, 20, 0, 10, 10], "Soldier": [40, 10, 0, 10, 10, 0, 5, 5]}

// DLC recruits (characters/base-stats/dlc): Lv, HP, Str, Mag, Skl, Spd, Lck, Def, Res, Mov (a skill's bonus, Luck +4 or Resistance +10,
// left off), and their skills; (characters/maximum-stats/modifiers, DLC characters): Str to Res, then the asset and the flaw.
const SF_DLC_BASES: Record<string, number[]> = {"Pr. Marth": [8, 25, 10, 2, 12, 12, 8, 7, 3, 6], "Roy": [11, 27, 11, 1, 13, 12, 6, 8, 0, 5], "Micaiah": [12, 26, 2, 13, 12, 11, 14, 7, 11, 5], "Leif": [1, 40, 22, 20, 25, 28, 24, 17, 12, 6], "Alm": [21, 50, 26, 5, 21, 20, 18, 22, 17, 6], "Seliph": [2, 43, 22, 11, 23, 28, 25, 19, 12, 6], "Elincia": [6, 40, 16, 18, 24, 25, 19, 12, 19, 8], "Eirika": [23, 44, 20, 12, 26, 26, 22, 17, 16, 6], "Lyn": [8, 44, 23, 8, 31, 36, 21, 14, 12, 6], "Ephraim": [20, 71, 40, 3, 35, 33, 31, 36, 10, 7], "Celica": [20, 53, 6, 35, 31, 31, 34, 21, 25, 6], "Ike": [20, 76, 41, 16, 38, 37, 30, 33, 18, 6], "Eldigan": [14, 54, 27, 8, 34, 26, 11, 29, 31, 8], "Est": [5, 20, 6, 2, 7, 13, 11, 8, 6, 7], "Catria": [20, 58, 31, 24, 34, 44, 34, 24, 18, 8], "Palla": [20, 60, 38, 27, 45, 40, 25, 27, 22, 8], "Katarina": [20, 56, 12, 37, 36, 35, 34, 24, 25, 6]}
const SF_DLC_SKILLS: Record<string, string[]> = {"Pr. Marth": ["Aptitude", "Charm"], "Roy": ["Dual Strike+", "Aegis"], "Micaiah": ["Shadowgift", "Rally Luck"], "Leif": ["Underdog", "Locktouch", "Renewal"], "Alm": ["Resistance +10", "Aggressor", "Rally Resistance"], "Seliph": ["Galeforce", "Avoid +10", "Charm"], "Elincia": ["Charm", "Rally Speed", "Dual Support+", "Renewal"], "Eirika": ["Rally Heart", "Bond", "Luck +4", "Miracle"], "Lyn": ["Avoid +10", "Zeal", "Acrobat", "Astra"], "Ephraim": ["Conquest", "Outdoor Fighter", "Luna", "Deliverer", "Defender"], "Celica": ["Rightful King", "Tomefaire", "Miracle", "Aegis", "Dual Support+"], "Ike": ["Aether", "Patience", "Sol", "Axebreaker", "Luna"], "Eldigan": ["Outdoor Fighter", "Defender", "Charm", "Swordfaire"], "Est": ["Galeforce", "Aptitude", "Underdog", "Luck +4", "Luna"], "Catria": ["Galeforce", "Dual Strike+", "Lancefaire", "Tomefaire", "Astra"], "Palla": ["Galeforce", "Counter", "Rally Strength", "Rally Speed", "Sol"], "Katarina": ["Shadowgift", "Rally Strength", "Rally Magic", "Rally Speed", "Rally Spectrum"]}
const SF_DLC_MODIFIERS: Record<string, (number | string)[]> = {"Pr. Marth": [1, 1, 0, 0, 3, -1, -1, "Lck", "HP"], "Roy": [-1, 0, 3, 0, 0, 1, 0, "Skl", "Str"], "Micaiah": [0, 4, 0, 2, -1, -3, 1, "Mag", "Def"], "Leif": [-1, 0, -1, 4, 2, -1, 0, "Spd", "Skl"], "Alm": [4, 0, 1, -3, -1, 2, 0, "Str", "Spd"], "Seliph": [4, 0, 1, -3, -1, 2, 0, "Str", "Spd"], "Elincia": [-1, 3, 0, 2, -1, -1, 1, "Mag", "HP"], "Eirika": [0, 0, 2, 4, 1, -3, -1, "Spd", "Def"], "Lyn": [0, 0, 2, 4, 1, -3, -1, "Spd", "Def"], "Ephraim": [4, -1, 2, -1, 0, 2, -3, "Str", "Res"], "Celica": [-3, 4, -1, 2, 0, -1, 2, "Mag", "Str"], "Ike": [3, -1, 2, 0, -3, 2, 0, "Str", "Lck"], "Eldigan": [1, -1, 4, 0, -3, 2, 0, "Skl", "Lck"], "Est": [4, -3, 2, -1, 0, 2, -1, "Str", "Mag"], "Catria": [-1, -1, 2, 4, 1, -1, -1, "Spd", "HP"], "Palla": [2, 0, 3, -3, -1, 2, 0, "Skl", "Spd"], "Katarina": [-1, 3, 0, 2, -3, 0, 2, "Mag", "Lck"]}

// Pair Up (miscellaneous/pair-up, "Support Unit's Class Bonus"): Str, Mag, Skl, Spd, Lck, Def, Res, Mov. The Fire Emblem Wiki's Pair Up
// table has the same numbers for every class. "A/B" names both classes of a gendered pair.
const SF_PAIR_UP: Record<string, number[]> = {
  Lord: [0, 0, 0, 3, 3, 0, 0, 0], 'Great Lord': [0, 0, 0, 4, 4, 0, 0, 0], Tactician: [1, 1, 2, 2, 0, 0, 0, 0], Grandmaster: [2, 2, 2, 2, 0, 0, 0, 0],
  Cavalier: [2, 0, 1, 1, 0, 2, 0, 0], Paladin: [2, 0, 2, 2, 0, 2, 0, 0], 'Great Knight': [3, 0, 0, 0, 0, 3, 0, 1], Knight: [2, 0, 0, 0, 0, 4, 0, 0],
  General: [3, 0, 0, 0, 0, 5, 0, 0], Myrmidon: [0, 0, 0, 4, 2, 0, 0, 0], Swordmaster: [0, 0, 0, 5, 3, 0, 0, 0], Mercenary: [0, 0, 2, 3, 0, 1, 0, 0],
  Hero: [0, 0, 3, 3, 0, 2, 0, 0], Fighter: [4, 0, 0, 0, 0, 2, 0, 0], Warrior: [5, 0, 0, 0, 0, 3, 0, 0], Barbarian: [4, 0, 0, 2, 0, 0, 0, 0],
  Berserker: [5, 0, 0, 3, 0, 0, 0, 0], Archer: [2, 0, 2, 0, 0, 2, 0, 0], Sniper: [3, 0, 3, 0, 0, 2, 0, 0], 'Bow Knight': [0, 0, 3, 3, 0, 0, 0, 1],
  Thief: [0, 0, 2, 2, 0, 0, 0, 1], Assassin: [2, 0, 2, 4, 0, 0, 0, 0], Trickster: [0, 2, 1, 3, 0, 0, 0, 1], 'Pegasus Knight': [0, 0, 0, 3, 0, 0, 3, 0],
  'Falcon Knight': [0, 0, 0, 4, 0, 0, 4, 0], 'Dark Flier': [0, 3, 0, 3, 0, 0, 2, 0], 'Wyvern Rider': [3, 0, 0, 0, 0, 3, 0, 0],
  'Wyvern Lord': [4, 0, 0, 0, 0, 4, 0, 0], 'Griffon Rider': [3, 0, 0, 0, 1, 2, 0, 1], Mage: [0, 4, 2, 0, 0, 0, 0, 0], Sage: [0, 4, 2, 0, 0, 0, 2, 0],
  'Dark Mage': [0, 3, 0, 0, 0, 3, 0, 0], Sorcerer: [0, 3, 0, 0, 0, 2, 3, 0], 'Dark Knight': [0, 2, 0, 0, 0, 3, 1, 1],
  'Priest/Cleric': [0, 2, 0, 0, 2, 0, 2, 0], 'War Monk/War Cleric': [2, 2, 0, 0, 2, 0, 2, 0], Troubadour: [0, 2, 0, 1, 0, 0, 3, 0],
  Valkyrie: [0, 3, 0, 2, 0, 0, 3, 0], Villager: [0, 0, 3, 0, 3, 0, 0, 0], Dancer: [0, 0, 0, 3, 3, 0, 0, 0], Taguel: [3, 0, 2, 3, 0, 0, 0, 0],
  Manakete: [2, 2, 0, 0, 0, 2, 2, 0], Lodestar: [2, 0, 0, 3, 3, 0, 0, 0], 'Dread Fighter': [3, 1, 0, 1, 0, 0, 3, 0], Bride: [0, 2, 0, 2, 2, 0, 2, 0],
  Conqueror: [2, 0, 0, 2, 0, 2, 0, 1],
}

const STATS = ['hp', 'str', 'mag', 'skl', 'spd', 'lck', 'def', 'res'] as const
const unit = (name: string) => FE13_UNITS.find((u) => u.name === name)!
const cls = (id: string) => FE13_CLASSES[id].name
const join = (name: string) => {
  const u = unit(name)
  return `${FE13_CHAPTERS.find((c) => c.id === u.joinChapter)!.label} ${u.join.how}`
}
// Where the game's files and Serenes Forest differ, each explained:
//  - Chrom's Mov: 6 there; the Lord class's is 5 (JobData +81) and the person record holds no Mov.
//  - Cynthia's and Gerome's Mov: 8 there; their classes' (Pegasus Knight, Wyvern Rider) is 7.
//  - Libra's Skl: 13 there; War Monk 4 + his own 8 = 12 (static.bin +31).
//  - Brady's Skl: 4 there; his own is 3 (static.bin +31).
const EXCEPTIONS: Record<string, Partial<Record<string, number>>> = {
  Chrom: { mov: 5 },
  Cynthia: { mov: 7 },
  Gerome: { mov: 7 },
  Libra: { skl: 12 },
  Brady: { skl: 3 },
}

describe('Awakening units', () => {
  it("matches Serenes Forest's levels and bases", () => {
    for (const [name, sf] of Object.entries(SF_BASES)) {
      // Serenes Forest's "Avatar" is the app's Robin (M) and (F).
      const units = FE13_UNITS.filter((u) => u.name === name || u.name.startsWith(`${name === 'Avatar' ? 'Robin' : name} (`))
      expect([name, units.length > 0]).toEqual([name, true])
      for (const u of units) {
        const own = u.parent ? u.personal : u.bases
        const ours = [u.level, ...STATS.map((s) => own[s]), u.bases.mov]
        const theirs = [...sf]
        STATS.forEach((s, i) => {
          if (EXCEPTIONS[name]?.[s] !== undefined) theirs[1 + i] = EXCEPTIONS[name]![s]!
        })
        theirs[9] = EXCEPTIONS[name]?.mov ?? theirs[9] ?? u.bases.mov
        expect([u.name, ...ours]).toEqual([u.name, ...theirs])
      }
    }
  })

  it("joins where Serenes Forest's recruitment page says", () => {
    expect(join('Chrom')).toBe('Prologue start')
    expect(join('Sully')).toBe('Ch.1 event')
    expect(unit('Sully').join.turn).toBe(2)
    expect(join('Kellam')).toBe('Ch.3 talk')
    expect(join("Lon'qu")).toBe('Ch.4 end')
    expect(join('Cordelia')).toBe('Ch.7 event')
    expect(join('Lucina')).toBe('Ch.13 end')
    expect(join('Owain')).toBe('Paralogue 5 talk')
    expect(unit('Owain').join.with).toEqual(['Chrom', 'Lissa'])
    expect(join('Severa')).toBe('Paralogue 10 talk')
    // Her talk is with Holland, a person of the paralogue's own file (data/person/X010.bin), whom her AI walks her to (X010.cmb).
    expect(unit('Severa').join.with).toEqual(['Holland'])
    expect(unit('Severa').join.note).toMatch(/^Severa starts the talk: a green unit, she makes for Holland herself and joins when she talks to him\. If Holland falls first, she turns against you\./)
    expect(join('Laurent')).toBe('Paralogue 14 visit')
    expect(unit('Laurent').join.with).toEqual(['Chrom', 'Miriel'])
    expect(join('Noire')).toBe('Paralogue 15 event')
    expect(join("Yen'fay")).toBe('Paralogue 21 talk')
    expect(join('Priam')).toBe('Paralogue 23 end')
  })

  it("reads the classes as the game keeps them: promotions, skills, the Avatar's set", () => {
    const cavalier = Object.values(FE13_CLASSES).find((c) => c.name === 'Cavalier' && !c.female)!
    expect(cavalier.promotesTo.map(cls)).toEqual(['Paladin', 'Great Knight'])
    const lord = Object.values(FE13_CLASSES).find((c) => c.name === 'Lord' && !c.female)!
    expect(lord.skills).toEqual([
      { skill: 'Dual Strike+', level: 1 },
      { skill: 'Charm', level: 10 },
    ])
    // A class neither promoted nor promoting teaches its second skill at Lv 15 (0x2d0f14); Serenes Forest agrees.
    const villager = Object.values(FE13_CLASSES).find((c) => c.name === 'Villager')!
    expect(villager.skills).toEqual([
      { skill: 'Aptitude', level: 1 },
      { skill: 'Underdog', level: 15 },
    ])
    expect(unit('Chrom').classSets.male.map(cls)).toEqual(['Lord', 'Cavalier', 'Archer'])
    expect(unit('Robin (F)').classSets.female.map(cls)).not.toContain('Lord')
    expect(unit('Robin (F)').classSets.female.map(cls)).toContain('Pegasus Knight')
    // The program's full list (0x2cff38): thirteen classes for each gender.
    expect(unit('Robin (M)').classSets.male).toHaveLength(13)
  })

  it('gives each child their fixed parent, and S supports only where the game has an S level', () => {
    expect(FE13_UNITS.find((u) => u.id === unit('Lucina').parent)!.name).toBe('Chrom')
    expect(FE13_UNITS.find((u) => u.id === unit('Owain').parent)!.name).toBe('Lissa')
    const chrom = unit('Chrom')
    const s = (name: string) => chrom.supports.find((x) => x.partner === unit(name).id)!.levels[3]
    expect(s('Sumia')).not.toBeNull()
    expect(s('Robin (F)')).not.toBeNull()
    expect(s('Robin (M)')).toBeNull()
  })

  it("decodes every unit's and class's growths to Serenes Forest's", () => {
    let units = 0
    for (const u of FE13_UNITS.filter((x) => !x.joinChapter.startsWith('fe13-e0'))) {
      const sf = SF_PERSONAL_GROWTHS[u.name] ?? SF_PERSONAL_GROWTHS[u.name.replace(/ \([MF]\)$/, '').replace(/^Robin$/, 'Avatar')]
      expect([u.name, !!sf]).toEqual([u.name, true])
      expect([u.name, ...STATS.map((s) => u.growths[s])]).toEqual([u.name, ...sf])
      units++
    }
    expect(units).toBe(51)
    const names = (k: string) => (k.includes('/') ? [k.split('/')[0], `${k.split(' ')[0]} ${k.split('/')[1]}`] : [k])
    let classes = 0
    for (const c of Object.values(FE13_CLASSES)) {
      const key = Object.keys(SF_CLASS_GROWTHS).find((k) =>
        c.name === 'Taguel' ? k === `Taguel (${c.female ? 'F' : 'M'})` : names(k).includes(c.name),
      )
      expect([c.name, !!key]).toEqual([c.name, true])
      expect([c.name, ...STATS.map((s) => c.growths![s])]).toEqual([c.name, ...SF_CLASS_GROWTHS[key!]])
      classes++
    }
    expect(classes).toBe(Object.keys(FE13_CLASSES).length)
  })

  it("reads the DLC recruits as Serenes Forest lists them: level, stats, Mov, skills, asset and flaw, and modifiers", () => {
    const dlc = FE13_UNITS.filter((u) => u.joinChapter.startsWith('fe13-e0'))
    expect(dlc.map((u) => u.name).sort()).toEqual(Object.keys(SF_DLC_BASES).sort())
    for (const u of dlc) {
      expect([u.name, u.level, ...STATS.map((s) => u.bases[s]), u.bases.mov]).toEqual([u.name, ...SF_DLC_BASES[u.name]])
      // The same skills; the game's order is kept (Lyn's: Zeal first).
      expect([u.name, [...u.skills!].sort()]).toEqual([u.name, [...SF_DLC_SKILLS[u.name]].sort()])
      const sf = SF_DLC_MODIFIERS[u.name]
      expect([u.name, ...STATS.slice(1).map((s) => u.modifiers[s as Exclude<typeof s, 'hp'>])]).toEqual([u.name, ...sf.slice(0, 7)])
      expect(u.supports).toEqual([])
    }
  })

  it("gives a DLC recruit its template's growths plus its asset's and flaw's: Serenes Forest's worked example, Roy", () => {
    const roy = unit('Roy')
    expect(STATS.map((s) => roy.growths[s])).toEqual([40, 35, 35, 45, 35, 55, 30, 20])
    // Marth is made from the old Marth (45, 40, 20, 45, 45, 80, 35, 25) with a Luck asset and an HP flaw.
    expect(STATS.map((s) => unit('Pr. Marth').growths[s])).toEqual([25, 45, 25, 45, 45, 95, 30, 20])
  })

  it("gives every class the pair-up bonus Serenes Forest and the Fire Emblem Wiki list (JobData +56: Mov, then Str to Res)", () => {
    const names = (k: string) => k.split('/')
    const seen = new Set<string>()
    for (const c of Object.values(FE13_CLASSES)) {
      const row = Object.entries(SF_PAIR_UP).find(([k]) => names(k).includes(c.name))
      expect(row, c.name).toBeDefined()
      const p = c.pairUp
      expect([p.str, p.mag, p.skl, p.spd, p.lck, p.def, p.res, p.mov], c.name).toEqual(row![1])
      seen.add(row![0])
    }
    expect([...seen].sort()).toEqual(Object.keys(SF_PAIR_UP).sort())
  })

  it('says when each paralogue and DLC episode opens, from the chapter data, as the Armory does', () => {
    // ChapterData +0x14: the chapter whose clearing opens it; the DLC's is the Outrealm Gate's (CID_E000), once Chapter 4 is cleared.
    const opens = (id: string) => FE13_CHAPTERS.find((c) => c.id === id)!.opensAfter
    expect([opens('fe13-x001'), opens('fe13-x002'), opens('fe13-x005'), opens('fe13-x017'), opens('fe13-x023')]).toEqual([
      'fe13-003', 'fe13-005', 'fe13-013', 'fe13-018', 'fe13-025',
    ])
    expect(FE13_CHAPTERS.filter((c) => c.id.startsWith('fe13-e')).every((c) => c.opensAfter === 'fe13-004')).toBe(true)
    expect(FE13_CHAPTERS.filter((c) => /^fe13-(p|\d)/.test(c.id)).every((c) => c.opensAfter === undefined)).toBe(true)
    // Every paralogue and episode opens after a story chapter that's on the list.
    for (const c of FE13_CHAPTERS) if (c.opensAfter) expect(FE13_CHAPTERS.some((x) => x.id === c.opensAfter && /^fe13-\d/.test(x.id))).toBe(true)
    expect(unit('Palla').join.note).toBe(
      'Only if none of the seven Revenants escapes (its end checks). DLC episodes open at the Outrealm Gate once Chapter 4 is cleared (the chapter data).',
    )
    expect(FE13_UNITS.some((u) => u.join.note?.includes('Serenes Forest') && u.joinChapter.startsWith('fe13-e'))).toBe(false)
  })
})

describe("Awakening's second audit (2026-12-05)", () => {
  const unit = (name: string) => FE13_UNITS.find((u) => u.name === name)!
  it('gives the 17 people with extra levels their Hard and Lunatic bases (0x2dd940, +60 and +61, the +44 block)', () => {
    expect(FE13_UNITS.filter((u) => u.hardBases || u.lunaticBases)).toHaveLength(17)
    // The Fire Emblem Wiki's numbers, which the formula matches exactly.
    expect(unit('Cherche').hardBases).toEqual({ hp: 31, str: 15, mag: 1, skl: 13, spd: 12, lck: 9, def: 16, res: 2 })
    expect(unit('Cherche').lunaticBases).toEqual({ hp: 33, str: 16, mag: 2, skl: 14, spd: 13, lck: 10, def: 17, res: 2 })
    expect(unit('Priam').lunaticBases).toEqual({ hp: 80, str: 45, mag: 4, skl: 47, spd: 42, lck: 41, def: 42, res: 27 })
    expect(unit('Gangrel').hardBases).toEqual({ hp: 54, str: 26, mag: 25, skl: 34, spd: 37, lck: 17, def: 20, res: 19 })
    // Gregor, Nowi and Tharja have no Hard levels.
    expect(unit('Gregor').hardBases).toBeUndefined()
    const lunatic = withDifficulty(FE13_DATA, 'lunatic')
    const cherche = lunatic.units.find((u) => u.name === 'Cherche')!
    expect(cherche.bases.str).toBe(16)
    expect(cherche.personal.str).toBe(16 - FE13_CLASSES[cherche.classId].bases.str)
  })

  it('reads each join condition from the scripts', () => {
    // A talk recruit the end handler also hands over, if alive (FlagGet, UnitIsAlive, UnitTransferByIndex).
    for (const name of ["Say'ri", 'Anna', 'Owain', 'Inigo', 'Brady', 'Kjelle', 'Gerome', 'Yarne', 'Nah']) {
      expect(unit(name).join.note, name).toContain('joins at the end of the chapter if')
    }
    expect(unit('Kellam').join.note ?? '').not.toContain('end of the chapter')
    expect(unit('Tiki').join.note).toContain('Only if she survives the chapter')
    expect(FE13_UNITS.some((u) => u.join.note?.includes('Serenes Forest') && !u.joinChapter.startsWith('fe13-e'))).toBe(false)
    expect(unit('Priam').join.note).toContain('SpotPass data')
    expect(unit('Morgan (F)').join.note).toContain("other parent's first class")
  })

  it('passes only Conquest from Walhart and Shadowgift from Aversa (0x27bc80)', () => {
    const morganM = unit('Morgan (M)')
    const morganF = unit('Morgan (F)')
    expect(inheritableFrom(FE13_DATA, morganM, unit('Walhart'), [])).toEqual(['Conquest'])
    expect(inheritableFrom(FE13_DATA, morganF, unit('Aversa'), [])).toEqual(['Shadowgift'])
  })

  it('gives family their own support scale and hides the DLC with its switch', () => {
    expect(FE13_FAMILY_SUPPORT).toEqual([1, 6, 16, null])
    const lucina = unit('Lucina')
    expect(familySupports(FE13_DATA, lucina, {}).map((f) => f.id)).toEqual(['fe13-chrom'])
    const married = familySupports(FE13_DATA, lucina, { 'fe13-chrom': 'fe13-sumia', 'fe13-sumia': 'fe13-chrom' })
    expect(married).toEqual([{ id: 'fe13-chrom', fixed: true }, { id: 'fe13-sumia', fixed: false }, { id: 'fe13-cynthia', fixed: false }])
    const off = { ...FE13_DATA, dlc: false }
    expect(dlcClassesFor(off, unit('Chrom'))).toEqual([])
    expect(dlcClassesFor(FE13_DATA, unit('Chrom')).length).toBeGreaterThan(0)
    expect(reachableSkills(off, unit('Chrom')).has('Limit Breaker')).toBe(false)
  })
})
