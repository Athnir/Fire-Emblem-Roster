import { describe, expect, it } from 'vitest'
import { FE15_DATA } from '../../../games/fe15'
import { FE15_CLASSES, FE15_FATIGUE, FE15_SUPPORTS, FE15_UNITS } from '../fe15Units'

// Serenes Forest's Shadows of Valentia tables, copied here to check the data built from the game's files against them (the DLC's
// Cipher Legends units aren't in the user's dump and aren't listed).
// Base stats: Lv, HP, Atk, Skl, Spd, Lck, Def, Res, Mov.
const SF_BASES: Record<string, number[]> = {"Alm": [1, 28, 10, 7, 6, 7, 5, 4, 5], "Lukas": [2, 22, 10, 4, 4, 2, 5, 2, 4], "Gray": [5, 24, 9, 4, 4, 2, 4, 2, 4], "Tobin": [2, 22, 7, 2, 6, 4, 3, 4, 4], "Kliff": [1, 20, 7, 1, 2, 10, 3, 8, 4], "Silque": [1, 18, 8, 3, 4, 4, 1, 11, 4], "Clair": [1, 20, 8, 4, 7, 11, 4, 8, 7], "Clive": [6, 26, 12, 7, 7, 6, 7, 1, 7], "Forsyth": [4, 28, 11, 4, 5, 3, 7, 5, 4], "Python": [3, 24, 10, 3, 4, 2, 5, 4, 4], "Luthier": [7, 28, 12, 9, 7, 2, 5, 8, 4], "Mathilda": [1, 26, 12, 14, 12, 13, 7, 10, 8], "Delthea": [3, 22, 11, 8, 10, 15, 3, 15, 4], "Tatiana": [1, 28, 14, 12, 10, 2, 3, 18, 5], "Zeke": [3, 40, 20, 13, 14, 4, 14, 6, 9], "Mycen": [7, 44, 22, 14, 11, 3, 18, 8, 9], "Faye": [1, 19, 8, 1, 2, 6, 3, 6, 4], "Celica": [1, 20, 8, 6, 6, 8, 4, 7, 4], "Mae": [1, 20, 9, 1, 7, 5, 2, 10, 4], "Boey": [1, 22, 8, 2, 4, 9, 4, 7, 4], "Genny": [1, 18, 7, 2, 5, 7, 1, 13, 4], "Saber": [1, 22, 9, 9, 10, 6, 4, 6, 4], "Valbar": [1, 30, 14, 5, 2, 1, 12, 0, 4], "Kamui": [3, 24, 10, 5, 8, 2, 6, 2, 4], "Leon": [4, 23, 11, 5, 6, 5, 4, 1, 4], "Palla": [8, 28, 12, 9, 10, 4, 6, 5, 7], "Catria": [5, 24, 11, 12, 12, 12, 5, 9, 7], "Atlas": [10, 30, 14, 3, 3, 4, 5, 4, 4], "Jesse": [6, 28, 11, 10, 12, 9, 5, 7, 4], "Sonya": [5, 24, 13, 11, 12, 4, 5, 12, 4], "Deen": [5, 32, 13, 17, 17, 6, 9, 4, 5], "Est": [3, 20, 9, 5, 11, 5, 4, 12, 7], "Nomah": [7, 28, 12, 16, 8, 1, 6, 14, 4], "Conrad": [7, 32, 15, 18, 16, 8, 10, 12, 8], "Emma": [1, 31, 11, 12, 13, 13, 8, 14, 8], "Randal": [5, 32, 13, 15, 15, 3, 9, 7, 8], "Yuzu": [1, 26, 15, 13, 16, 9, 7, 9, 4], "Shade": [3, 30, 12, 11, 11, 7, 8, 13, 5]}
// Growth rates and maximums: HP, Atk, Skl, Spd, Lck, Def, Res.
const SF_GROWTHS: Record<string, number[]> = {"Alm": [60, 50, 55, 45, 35, 50, 3], "Lukas": [50, 30, 40, 25, 30, 45, 2], "Gray": [45, 40, 30, 30, 25, 25, 0], "Tobin": [40, 30, 50, 25, 30, 30, 0], "Kliff": [35, 30, 45, 60, 20, 40, 0], "Silque": [45, 40, 35, 30, 60, 40, 2], "Clair": [35, 40, 55, 70, 50, 30, 2], "Clive": [55, 40, 35, 25, 25, 30, 2], "Forsyth": [40, 40, 30, 40, 40, 30, 3], "Python": [45, 40, 25, 55, 20, 25, 4], "Luthier": [50, 30, 75, 40, 50, 35, 2], "Mathilda": [40, 50, 45, 55, 45, 40, 4], "Delthea": [30, 70, 35, 55, 40, 20, 4], "Tatiana": [30, 50, 45, 40, 35, 30, 4], "Zeke": [60, 45, 55, 55, 40, 45, 1], "Mycen": [20, 10, 10, 10, 5, 10, 3], "Faye": [40, 40, 30, 30, 30, 40, 3], "Celica": [50, 60, 50, 50, 45, 35, 4], "Mae": [35, 60, 35, 40, 40, 30, 2], "Boey": [55, 45, 55, 30, 25, 45, 1], "Genny": [30, 60, 50, 30, 35, 20, 5], "Saber": [60, 35, 30, 35, 25, 45, 0], "Valbar": [60, 40, 40, 30, 25, 50, 1], "Kamui": [50, 40, 30, 40, 25, 30, 0], "Leon": [45, 30, 50, 30, 30, 30, 4], "Palla": [50, 60, 50, 30, 25, 45, 1], "Catria": [40, 40, 45, 55, 30, 35, 2], "Atlas": [45, 50, 30, 25, 25, 25, 0], "Jesse": [40, 35, 40, 45, 55, 30, 0], "Sonya": [40, 45, 50, 35, 30, 40, 4], "Deen": [60, 45, 35, 40, 15, 40, 0], "Est": [35, 55, 50, 40, 55, 50, 3], "Nomah": [15, 20, 25, 15, 10, 10, 1], "Conrad": [50, 30, 60, 45, 40, 50, 8], "Emma": [45, 40, 40, 45, 55, 40, 10], "Randal": [45, 60, 50, 50, 15, 35, 0], "Yuzu": [40, 55, 60, 60, 35, 30, 2], "Shade": [45, 45, 35, 40, 35, 45, 4]}
const SF_MAXIMUMS: Record<string, number[]> = {"Alm": [52, 41, 41, 39, 39, 41, 40], "Lukas": [52, 40, 40, 38, 40, 42, 40], "Gray": [52, 42, 39, 40, 40, 39, 40], "Tobin": [52, 39, 42, 39, 40, 40, 40], "Kliff": [52, 40, 39, 41, 39, 41, 40], "Silque": [52, 40, 40, 39, 41, 40, 40], "Clair": [52, 40, 40, 41, 41, 38, 40], "Clive": [52, 42, 40, 39, 40, 39, 40], "Forsyth": [52, 40, 39, 41, 40, 40, 40], "Python": [52, 40, 39, 42, 39, 40, 40], "Luthier": [52, 38, 43, 40, 40, 39, 40], "Mathilda": [52, 39, 40, 41, 41, 39, 40], "Delthea": [52, 43, 38, 41, 40, 37, 40], "Tatiana": [52, 42, 40, 40, 37, 41, 40], "Zeke": [52, 41, 40, 41, 40, 38, 40], "Mycen": [52, 41, 41, 39, 39, 41, 40], "Faye": [52, 41, 39, 40, 39, 41, 40], "Celica": [52, 42, 40, 40, 39, 39, 40], "Mae": [52, 42, 40, 40, 40, 38, 40], "Boey": [52, 40, 41, 40, 39, 40, 40], "Genny": [52, 41, 41, 39, 40, 39, 40], "Saber": [52, 40, 40, 40, 39, 41, 40], "Valbar": [52, 41, 40, 38, 38, 42, 40], "Kamui": [52, 41, 39, 41, 39, 40, 40], "Leon": [52, 39, 42, 40, 40, 39, 40], "Palla": [52, 41, 41, 39, 39, 40, 40], "Catria": [52, 40, 41, 41, 39, 39, 40], "Atlas": [52, 42, 40, 39, 40, 39, 40], "Jesse": [52, 39, 40, 40, 43, 39, 40], "Sonya": [52, 41, 42, 39, 38, 40, 40], "Deen": [52, 41, 40, 39, 38, 41, 40], "Est": [52, 41, 40, 39, 41, 39, 40], "Nomah": [52, 42, 40, 40, 39, 39, 40], "Conrad": [52, 37, 43, 39, 39, 42, 40], "All": [52, 40, 40, 40, 40, 40, 40]}
// Class bases: HP, Atk, Skl, Spd, Lck, Def, Res, Mov (the first row of each name).
const SF_CLASSES: Record<string, number[]> = {"Villager": [26, 7, 1, 2, 0, 2, 0, 4], "Cavalier": [24, 9, 3, 5, 0, 5, 2, 7], "Paladin": [28, 12, 5, 8, 0, 8, 5, 8], "Gold Knight": [40, 18, 7, 12, 0, 13, 6, 9], "Skogul": [46, 22, 10, 15, 0, 16, 9, 10], "Soldier": [26, 10, 1, 3, 0, 5, 0, 4], "Knight": [34, 16, 2, 2, 0, 12, 1, 4], "Baron": [40, 22, 6, 4, 0, 18, 7, 4], "Spartan": [46, 26, 8, 6, 0, 22, 8, 4], "Mercenary": [24, 8, 8, 10, 0, 4, 1, 4], "Myrmidon": [30, 11, 11, 14, 0, 7, 6, 5], "Dread Fighter": [36, 15, 16, 18, 0, 11, 6, 7], "Yasha": [40, 18, 20, 22, 0, 14, 9, 7], "Archer": [24, 9, 1, 2, 0, 3, 0, 4], "Sniper": [30, 12, 6, 6, 0, 6, 2, 5], "Bow Knight": [40, 16, 8, 8, 0, 10, 6, 8], "Oliphantier": [43, 18, 10, 10, 0, 12, 7, 7], "Fighter": [28, 10, 7, 6, 7, 6, 4, 5], "Hero": [36, 16, 14, 14, 10, 10, 4, 5], "Conqueror": [42, 20, 17, 16, 10, 10, 6, 5], "Mage (M)": [28, 8, 3, 4, 0, 5, 8, 4], "Sage": [32, 12, 8, 7, 0, 6, 9, 4], "Guru": [37, 15, 11, 10, 0, 9, 12, 4], "Pegasus Knight": [20, 8, 4, 7, 6, 4, 6, 7], "Falcon Knight": [34, 10, 7, 12, 0, 10, 12, 8], "Harrier": [38, 13, 10, 14, 0, 12, 14, 8], "Cleric": [18, 7, 2, 4, 4, 1, 10, 4], "Saint": [30, 10, 7, 8, 0, 5, 8, 5], "Exemplar": [35, 12, 9, 10, 0, 6, 10, 5], "Mage (F)": [20, 9, 1, 7, 5, 2, 10, 4], "Priestess": [32, 12, 8, 9, 0, 6, 6, 4], "Enchantress": [36, 14, 10, 11, 0, 8, 8, 4], "Priestess (Celica)": [24, 5, 1, 1, 0, 1, 0, 4], "Princess": [32, 13, 10, 12, 0, 6, 8, 4], "Rigain": [38, 16, 12, 16, 0, 10, 12, 4], "Brigand": [26, 7, 1, 2, 0, 2, 0, 4], "Arcanist": [28, 8, 3, 4, 0, 5, 8, 4], "Shaman": [32, 12, 8, 7, 0, 6, 9, 4], "Witch": [22, 10, 12, 8, 0, 4, 14, 4], "Revenant": [36, 5, 1, 1, 0, 1, 0, 4], "Entombed": [18, 18, 9, 8, 12, 3, 8, 6], "Tomblord": [36, 27, 10, 12, 7, 15, 12, 5], "Bonewalker": [30, 10, 1, 2, 0, 8, 3, 5], "Lich": [38, 18, 5, 3, 0, 15, 6, 5], "Gargoyle": [26, 8, 3, 9, 0, 7, 7, 7], "Deathgoyle": [34, 15, 11, 16, 0, 10, 10, 7], "Necrodragon": [40, 15, 1, 5, 0, 12, 12, 8], "White Dragon": [40, 24, 8, 12, 0, 20, 17, 8], "Fiend": [40, 22, 5, 3, 0, 19, 10, 4], "Mogall": [32, 15, 10, 18, 0, 8, 4, 3], "Fell God": [182, 11, 1, 1, 0, 11, 20, 2], "Boy/Girl": [26, 7, 1, 2, 0, 2, 0, 4], "Mila’s Servant": [44, 14, 3, 6, 0, 12, 14, 8], "Duma’s Apostle": [48, 17, 1, 3, 0, 14, 10, 8], "Dracul": [44, 18, 10, 10, 0, 2, 2, 5], "Titan": [40, 20, 8, 4, 0, 16, 8, 6], "Garuda": [38, 16, 12, 17, 0, 12, 8, 8], "Guardian": [40, 24, 5, 3, 0, 20, 7, 5], "Vestal": [34, 16, 13, 12, 0, 9, 16, 5], "Fafnir": [46, 26, 10, 12, 0, 18, 14, 9], "Dagon": [32, 18, 10, 8, 0, 23, 18, 3], "Balor": [46, 20, 14, 19, 0, 13, 8, 3], "Deimos": [65, 25, 18, 10, 0, 25, 16, 6], "Fire Dragon": [50, 20, 17, 11, 0, 26, 18, 4], "Fell Dragon": [150, 12, 3, 2, 0, 11, 20, 2], "Lord (Marth)": [32, 15, 16, 15, 12, 10, 6, 5], "Hero (Ike)": [36, 17, 11, 9, 7, 16, 2, 5], "Lord (Lucina)": [28, 12, 15, 17, 11, 7, 10, 5], "Tactician (Robin)": [29, 13, 12, 10, 3, 8, 7, 5], "Lord (Roy)": [34, 16, 12, 11, 6, 11, 4, 5], "Lord (Corrin M)": [31, 14, 15, 12, 9, 8, 3, 5], "Lord (Corrin F)": [30, 15, 13, 14, 8, 7, 5, 5]}
// Support bonuses (characters/support-bonus): "unit|partner" is what the unit gets from the partner, per rank: Hit, Crit, Avoid, Crit
// avoid, then the points and act for C, B and A (0 for no rank).
const SF_SUPPORTS: Record<string, Record<string, number[]>> = {"Alm|Gray": {"None": [0, 3, 0, 0, 0, 0]}, "Alm|Tobin": {"None": [5, 0, 0, 0, 0, 0]}, "Alm|Kliff": {"None": [0, 0, 5, 0, 0, 0]}, "Alm|Clair": {"C": [0, 0, 5, 0, 20, 1], "B": [0, 0, 10, 0, 45, 3], "A": [0, 0, 10, 3, 90, 4]}, "Alm|Mycen": {"None": [5, 0, 0, 0, 0, 0], "C": [5, 0, 5, 0, 10, 4], "B": [10, 0, 10, 0, 25, 4], "A": [15, 0, 15, 0, 45, 4]}, "Alm|Faye": {"C": [0, 0, 0, 3, 20, 1], "B": [0, 0, 0, 7, 45, 3], "A": [0, 5, 0, 7, 90, 4]}, "Alm|Celica": {"None": [0, 20, 0, 10, 0, 0]}, "Lukas|Clair": {"None": [0, 0, 5, 0, 0, 0]}, "Lukas|Clive": {"C": [5, 0, 0, 0, 20, 1], "B": [10, 0, 0, 0, 45, 1], "A": [15, 0, 0, 0, 90, 4]}, "Lukas|Forsyth": {"None": [0, 3, 0, 0, 0, 0]}, "Lukas|Python": {"None": [0, 0, 0, 3, 0, 0]}, "Gray|Alm": {"None": [5, 3, 0, 0, 0, 0]}, "Gray|Tobin": {"C": [5, 0, 0, 0, 20, 1], "B": [10, 0, 0, 0, 45, 3], "A": [15, 0, 0, 0, 90, 4]}, "Gray|Kliff": {"None": [0, 0, 5, 0, 0, 0]}, "Gray|Clair": {"C": [0, 0, 5, 0, 20, 1], "B": [0, 0, 10, 0, 45, 3], "A": [0, 0, 10, 3, 90, 4]}, "Gray|Mycen": {"None": [5, 0, 5, 0, 0, 0]}, "Gray|Celica": {"None": [0, 0, 5, 3, 0, 0]}, "Tobin|Alm": {"None": [5, 3, 0, 0, 0, 0]}, "Tobin|Gray": {"C": [0, 3, 0, 0, 20, 1], "B": [0, 7, 0, 0, 45, 3], "A": [0, 12, 0, 0, 90, 4]}, "Tobin|Kliff": {"C": [0, 0, 5, 0, 20, 1], "B": [0, 0, 10, 0, 45, 1], "A": [0, 0, 15, 0, 90, 3]}, "Tobin|Clair": {"None": [0, 0, 5, 0, 0, 0]}, "Tobin|Mycen": {"None": [5, 0, 5, 0, 0, 0]}, "Tobin|Celica": {"None": [0, 0, 5, 3, 0, 0]}, "Kliff|Alm": {"None": [5, 3, 0, 0, 0, 0]}, "Kliff|Tobin": {"C": [5, 0, 0, 0, 20, 1], "B": [10, 0, 0, 0, 45, 1], "A": [15, 0, 0, 0, 90, 3]}, "Kliff|Gray": {"None": [0, 3, 0, 0, 0, 0]}, "Kliff|Mycen": {"None": [5, 0, 5, 0, 0, 0]}, "Kliff|Celica": {"None": [0, 0, 5, 3, 0, 0]}, "Silque|Faye": {"C": [0, 0, 0, 3, 20, 1], "B": [0, 0, 0, 7, 45, 1], "A": [0, 5, 0, 7, 90, 3]}, "Silque|Jesse": {"None": [10, 0, 0, 0, 0, 0]}, "Clair|Alm": {"C": [0, 3, 0, 0, 20, 1], "B": [0, 7, 0, 0, 45, 3], "A": [5, 7, 0, 0, 90, 4]}, "Clair|Lukas": {"None": [5, 0, 0, 0, 0, 0]}, "Clair|Gray": {"C": [0, 3, 0, 0, 20, 1], "B": [0, 7, 0, 0, 45, 3], "A": [0, 7, 0, 3, 90, 4]}, "Clair|Clive": {"None": [5, 0, 0, 0, 0, 0]}, "Clair|Mathilda": {"None": [0, 0, 5, 0, 0, 0]}, "Clair|Delthea": {"C": [0, 0, 5, 0, 15, 3], "B": [0, 0, 10, 0, 35, 3], "A": [0, 0, 15, 0, 60, 4]}, "Clive|Lukas": {"C": [5, 0, 0, 0, 20, 1], "B": [10, 0, 0, 0, 45, 1], "A": [15, 0, 0, 0, 90, 4]}, "Clive|Clair": {"None": [0, 0, 5, 0, 0, 0]}, "Clive|Forsyth": {"None": [0, 3, 0, 0, 0, 0]}, "Clive|Python": {"None": [0, 0, 0, 3, 0, 0]}, "Clive|Mathilda": {"None": [0, 3, 0, 0, 0, 0], "C": [0, 3, 5, 0, 15, 3], "B": [5, 3, 5, 0, 35, 3], "A": [5, 3, 5, 3, 60, 4]}, "Forsyth|Lukas": {"None": [5, 0, 0, 0, 0, 0]}, "Forsyth|Clive": {"None": [5, 0, 0, 0, 0, 0]}, "Forsyth|Python": {"C": [0, 0, 0, 3, 20, 1], "B": [0, 0, 0, 7, 45, 1], "A": [5, 0, 0, 7, 90, 3]}, "Python|Lukas": {"None": [5, 0, 0, 0, 0, 0]}, "Python|Clive": {"None": [5, 0, 0, 0, 0, 0]}, "Python|Forsyth": {"C": [0, 3, 0, 0, 20, 1], "B": [0, 7, 0, 0, 45, 1], "A": [5, 7, 0, 0, 90, 3]}, "Luthier|Delthea": {"None": [0, 0, 5, 0, 0, 0], "C": [0, 0, 5, 3, 15, 3], "B": [0, 0, 5, 7, 35, 3], "A": [0, 0, 10, 7, 60, 4]}, "Mathilda|Clair": {"None": [0, 0, 5, 0, 0, 0]}, "Mathilda|Clive": {"None": [0, 3, 0, 0, 0, 0], "C": [5, 3, 0, 0, 15, 3], "B": [10, 3, 0, 0, 35, 3], "A": [15, 3, 0, 0, 60, 4]}, "Delthea|Luthier": {"None": [5, 0, 0, 0, 0, 0], "C": [5, 0, 5, 0, 15, 3], "B": [10, 0, 5, 0, 35, 3], "A": [10, 0, 10, 0, 60, 4]}, "Delthea|Clair": {"C": [0, 3, 0, 0, 15, 3], "B": [0, 3, 0, 3, 35, 3], "A": [5, 3, 0, 3, 60, 4]}, "Tatiana|Zeke": {"None": [2, 0, 3, 0, 0, 0], "C": [5, 0, 5, 0, 10, 4], "B": [7, 0, 5, 0, 25, 4], "A": [10, 0, 10, 0, 45, 4]}, "Zeke|Tatiana": {"None": [0, 0, 0, 3, 0, 0], "C": [0, 0, 0, 7, 10, 4], "B": [0, 0, 0, 12, 25, 4], "A": [0, 0, 0, 20, 45, 4]}, "Mycen|Alm": {"None": [0, 0, 0, 3, 0, 0], "C": [0, 3, 0, 3, 10, 4], "B": [0, 3, 0, 7, 25, 4], "A": [0, 7, 0, 7, 45, 4]}, "Mycen|Gray": {"None": [0, 3, 0, 0, 0, 0]}, "Mycen|Tobin": {"None": [5, 0, 0, 0, 0, 0]}, "Mycen|Kliff": {"None": [0, 0, 5, 0, 0, 0]}, "Mycen|Faye": {"None": [0, 0, 0, 3, 0, 0]}, "Mycen|Nomah": {"None": [5, 7, 0, 0, 0, 0]}, "Faye|Alm": {"None": [0, 3, 0, 0, 0, 0], "C": [5, 5, -5, 0, 20, 1], "B": [10, 10, -10, 0, 45, 3], "A": [20, 15, -15, 0, 90, 4]}, "Faye|Silque": {"C": [0, 0, 0, 3, 20, 1], "B": [0, 0, 0, 7, 45, 1], "A": [0, 0, 0, 12, 90, 3]}, "Faye|Mycen": {"None": [5, 0, 5, 0, 0, 0]}, "Celica|Alm": {"None": [0, 10, 0, 20, 0, 0]}, "Celica|Gray": {"None": [0, 3, 0, 0, 0, 0]}, "Celica|Tobin": {"None": [5, 0, 0, 0, 0, 0]}, "Celica|Kliff": {"None": [0, 0, 5, 0, 0, 0]}, "Celica|Faye": {"None": [0, 0, 0, 3, 0, 0]}, "Celica|Mae": {"C": [0, 0, 5, 0, 20, 2], "B": [0, 0, 10, 0, 45, 2], "A": [0, 3, 10, 0, 90, 3]}, "Celica|Boey": {"None": [5, 0, 0, 0, 0, 0]}, "Celica|Genny": {"None": [0, 0, 0, 3, 0, 0]}, "Celica|Atlas": {"None": [0, 3, 0, 0, 0, 0], "C": [0, 3, 0, 0, 15, 3], "B": [0, 7, 0, 0, 35, 4], "A": [0, 12, 0, 0, 60, 4]}, "Celica|Nomah": {"None": [0, 0, 0, 3, 0, 0], "C": [0, 0, 5, 3, 15, 3], "B": [0, 0, 10, 7, 35, 3], "A": [0, 0, 15, 12, 60, 4]}, "Celica|Conrad": {"None": [5, 0, 0, 0, 0, 0], "C": [5, 0, 5, 0, 10, 3], "B": [5, 3, 5, 0, 25, 3], "A": [5, 3, 5, 3, 45, 3]}, "Mae|Celica": {"C": [0, 0, 5, 0, 20, 2], "B": [0, 0, 10, 0, 45, 2], "A": [0, 0, 10, 3, 90, 3]}, "Mae|Boey": {"C": [5, 0, 0, 0, 20, 2], "B": [10, 0, 0, 0, 45, 3], "A": [10, 0, 0, 3, 90, 4]}, "Mae|Genny": {"None": [0, 0, 0, 3, 0, 0]}, "Mae|Nomah": {"None": [0, 0, 5, 3, 0, 0]}, "Boey|Celica": {"None": [5, 0, 0, 0, 0, 0]}, "Boey|Mae": {"C": [0, 0, 5, 0, 20, 2], "B": [0, 0, 10, 0, 45, 3], "A": [0, 3, 10, 0, 90, 4]}, "Boey|Genny": {"None": [0, 0, 0, 3, 0, 0]}, "Boey|Nomah": {"None": [0, 0, 5, 3, 0, 0]}, "Genny|Celica": {"None": [0, 0, 5, 3, 0, 0]}, "Genny|Mae": {"None": [0, 0, 5, 0, 0, 0]}, "Genny|Boey": {"None": [5, 0, 0, 0, 0, 0]}, "Genny|Sonya": {"C": [0, 0, 5, 0, 15, 3], "B": [5, 0, 5, 0, 35, 3], "A": [5, 3, 5, 0, 60, 4]}, "Genny|Nomah": {"None": [0, 0, 5, 3, 0, 0]}, "Saber|Jesse": {"C": [0, 3, 0, 0, 15, 3], "B": [5, 3, 0, 0, 35, 3], "A": [5, 3, 5, 0, 60, 4]}, "Valbar|Kamui": {"None": [0, 0, 5, 0, 0, 0]}, "Valbar|Leon": {"C": [0, 0, 0, 3, 20, 2], "B": [0, 0, 0, 7, 45, 3], "A": [0, 0, 0, 12, 90, 4]}, "Kamui|Valbar": {"None": [0, 3, 0, 0, 0, 0]}, "Kamui|Leon": {"C": [5, 0, 0, 0, 20, 2], "B": [10, 0, 0, 0, 45, 3], "A": [15, 0, 0, 0, 90, 4]}, "Leon|Valbar": {"C": [0, 3, 0, 0, 20, 2], "B": [0, 7, 0, 0, 45, 3], "A": [5, 10, 0, 0, 90, 4]}, "Leon|Kamui": {"C": [0, 0, 5, 0, 20, 2], "B": [0, 0, 10, 0, 45, 3], "A": [0, 0, 15, 0, 90, 4]}, "Palla|Catria": {"None": [5, 0, 0, 0, 0, 0], "C": [5, 0, 0, 0, 15, 3], "B": [10, 0, 0, 0, 35, 3], "A": [10, 0, 5, 0, 60, 4]}, "Palla|Est": {"None": [0, 3, 0, 0, 0, 0], "C": [0, 3, 0, 0, 15, 3], "B": [0, 7, 0, 0, 35, 3], "A": [0, 10, 0, 5, 60, 4]}, "Catria|Palla": {"None": [0, 0, 5, 0, 0, 0], "C": [0, 0, 5, 0, 15, 3], "B": [0, 0, 10, 0, 35, 3], "A": [5, 0, 10, 0, 60, 4]}, "Catria|Est": {"None": [0, 3, 0, 0, 0, 0], "C": [0, 3, 0, 0, 15, 3], "B": [0, 7, 0, 0, 35, 3], "A": [0, 10, 0, 5, 60, 4]}, "Est|Palla": {"None": [0, 0, 5, 0, 0, 0], "C": [0, 0, 5, 0, 15, 3], "B": [0, 0, 10, 0, 35, 3], "A": [0, 0, 10, 5, 60, 4]}, "Est|Catria": {"None": [5, 0, 0, 0, 0, 0], "C": [5, 0, 0, 0, 15, 3], "B": [10, 0, 0, 0, 35, 3], "A": [10, 0, 0, 5, 60, 4]}, "Atlas|Celica": {"C": [0, 0, 5, 0, 15, 3], "B": [0, 0, 10, 0, 35, 4], "A": [0, 0, 10, 3, 60, 4]}, "Jesse|Silque": {"None": [0, 0, 0, 7, 0, 0]}, "Jesse|Saber": {"C": [5, 0, 0, 0, 15, 3], "B": [10, 0, 0, 0, 35, 3], "A": [10, 3, 0, 0, 60, 4]}, "Jesse|Deen": {"C": [0, 3, 0, 0, 15, 3], "B": [0, 7, 0, 0, 35, 3], "A": [5, 7, 0, 0, 60, 4]}, "Sonya|Genny": {"C": [0, 0, 0, 3, 15, 3], "B": [0, 0, 0, 7, 35, 3], "A": [0, 0, 0, 12, 60, 4]}, "Deen|Jesse": {"C": [0, 3, 0, 0, 15, 3], "B": [5, 3, 0, 0, 35, 3], "A": [5, 3, 5, 0, 60, 4]}, "Nomah|Mycen": {"None": [10, 3, 0, 0, 0, 0]}, "Nomah|Celica": {"None": [0, 0, 0, 3, 0, 0], "C": [0, 0, 5, 3, 15, 3], "B": [0, 0, 10, 3, 35, 3], "A": [0, 0, 10, 7, 60, 4]}, "Nomah|Mae": {"None": [0, 0, 5, 0, 0, 0]}, "Nomah|Boey": {"None": [5, 0, 0, 0, 0, 0]}, "Nomah|Genny": {"None": [0, 0, 0, 3, 0, 0]}, "Conrad|Celica": {"None": [0, 0, 0, 3, 0, 0], "C": [0, 0, 5, 3, 10, 3], "B": [0, 0, 10, 3, 25, 3], "A": [0, 0, 10, 7, 45, 3]}, "Berkut|Rinea": {"None": [25, 0, 0, 25, 0, 0]}, "Rinea|Berkut": {"None": [0, 0, 25, 25, 0, 0]}}

// Recruitment (characters/recruitment): the act and how (the DLC's four aren't in the dump).
const SF_RECRUITMENT: Record<string, [number, string]> = {"Alm": [1, "Automatically from the start"], "Lukas": [1, "Automatically before leaving Ram Village"], "Gray": [1, "Automatically before leaving Ram Village"], "Tobin": [1, "Automatically before leaving Ram Village"], "Kliff": [1, "Talk to him at the Ram Village Entrance once you can leave"], "Faye": [1, "Talk to her at the Ram Village Entrance once you can leave"], "Silque": [1, "Talk to her at the Mila Shrine in the Thieves' Shrine"], "Clair": [1, "Automatically at the dungeon cell in the Southern Outpost"], "Clive": [1, "Automatically at the end of the Deliverance Hideout"], "Forsyth": [1, "Talk to him at the Mila Shrine in the Deliverance Hideout after Clive joins"], "Python": [1, "Talk to him at the Deliverance Hideout Entrance after Clive joins"], "Luthier": [3, "Talk to him at the Forest Village Square"], "Mathilda": [3, "Talk to her at the dungeon cell in Desaix's Fortress (if she survived the battle)"], "Delthea": [3, "Talk to her at the Sluice Gate (if Tatarrah was defeated and she survived the battle)"], "Tatiana": [4, "Talk to her at the dungeon cell in Nuibaba's Abode (before defeating a single enemy in Rigel Plains)"], "Zeke": [4, "Talk to him at the Rigelian Village House 1 (if you spoke to Tatiana prior to Rigel Plains)"], "Mycen": [4, "Automatically at the end of the chapter"], "Celica": [2, "Automatically from the start"], "Mae": [2, "Automatically before leaving the Priory"], "Boey": [2, "Automatically before leaving the Priory"], "Genny": [2, "Talk to her at the Priory Entrance once you can leave"], "Saber": [2, "Talk to him at the Novis Greatport Tavern after talking to the Old Timer at the Wharf"], "Valbar": [2, "Talk to him at the Pirate Throne (if he survived the battle)"], "Kamui": [2, "Talk to him at the Pirate Throne (if he survived the battle); if Valbar is alive, Valbar must join first"], "Leon": [2, "Talk to him at the Pirate Throne (if he survived the battle); if Valbar is alive, Valbar must join first"], "Palla": [3, "Talk to her at the Zofia Harbor Entrance (if she survived the battle)"], "Catria": [3, "Talk to her at the Zofia Harbor Entrance (if she survived the battle)"], "Atlas": [3, "Talk to him at the Mountain Village House"], "Jesse": [3, "Talk to him at the dungeon cell in the Desert Stronghold"], "Sonya": [3, "Talk to her at the War Room in Grieth's Citadel (if Deen was defeated)"], "Deen": [3, "Talk to him at the War Room in Grieth's Citadel (if Sonya was defeated)"], "Est": [3, "Talk to her at the dungeon cell in Grieth's Citadel"], "Nomah": [4, "Talk to him at the far end of the Temple of Mila after lowering the water (past the Experience-granting spring)"], "Conrad": [4, "Automatically after clearing Dolth Keep"]}

const STATS = ['hp', 'str', 'skl', 'spd', 'lck', 'def', 'res'] as const

describe('Shadows of Valentia units', () => {
  it("matches Serenes Forest's levels, bases, growths and maximums", () => {
    for (const u of FE15_UNITS) {
      expect([u.name, u.level, ...STATS.map((s) => u.bases[s]), u.bases.mov]).toEqual([u.name, ...SF_BASES[u.name]])
      expect([u.name, ...STATS.map((s) => u.growths[s])]).toEqual([u.name, ...SF_GROWTHS[u.name]])
      expect([u.name, ...STATS.map((s) => u.caps![s])]).toEqual([u.name, ...SF_MAXIMUMS[u.name]])
    }
    expect(FE15_UNITS.length).toBe(Object.keys(SF_BASES).length - 4)
  })

  it("matches Serenes Forest's class bases and its class paths", () => {
    // Res in a class's bases is what it adds to the unit's own (a class change doesn't touch Res): the Dread Fighter's 5 alone.
    const noRes = STATS.filter((s) => s !== 'res')
    for (const c of Object.values(FE15_CLASSES)) {
      const sf = SF_CLASSES[c.name]
      expect([c.name, c.bases.res]).toEqual([c.name, c.name === 'Dread Fighter' ? 5 : 0])
      if (!sf || c.name === 'Villager' || c.name === 'Mage' || c.name === 'Priestess') continue
      expect([c.name, ...noRes.map((s) => c.bases[s]), c.bases.mov]).toEqual([c.name, ...sf.filter((_, i) => i !== 6)])
    }
    const villager = Object.values(FE15_CLASSES).find((c) => c.name === 'Villager')!
    expect(villager.promotions!.map((id) => FE15_CLASSES[id].name)).toEqual(['Cavalier', 'Soldier', 'Mercenary', 'Archer', 'Mage'])
    expect(villager.promoteLevel).toBe(3)
  })

  it('splits the armies and lists supports within each', () => {
    const story = new Map(FE15_UNITS.map((u) => [u.id, u.story]))
    expect(story.get('fe15-alm')).toBe('alm')
    expect(story.get('fe15-celica')).toBe('celica')
    const alm = FE15_SUPPORTS.filter((p) => p.a === 'fe15-alm' || p.b === 'fe15-alm').map((p) => (p.a === 'fe15-alm' ? p.b : p.a))
    expect(alm.sort()).toEqual(['fe15-celica', 'fe15-clair', 'fe15-faye', 'fe15-gray', 'fe15-kliff', 'fe15-mycen', 'fe15-tobin'])
  })

  it("matches Serenes Forest's support bonuses, points and acts", () => {
    const byId = new Map(FE15_UNITS.map((u) => [u.id, u.name]))
    const ours: Record<string, Record<string, number[]>> = {}
    for (const p of FE15_SUPPORTS) {
      for (const [me, other, gets] of [
        [p.a, p.b, p.aGets],
        [p.b, p.a, p.bGets],
      ] as const) {
        const row: Record<string, number[]> = {}
        ;['None', 'C', 'B', 'A'].forEach((rank, i) => {
          if (i === 0 ? gets[0].some(Boolean) : p.points) row[rank] = [...gets[i], i ? p.points![i - 1] : 0, i ? p.acts![i - 1] : 0]
        })
        if (Object.keys(row).length) ours[`${byId.get(me)}|${byId.get(other)}`] = row
      }
    }
    // Where the game's file and Serenes Forest differ, the game's is kept:
    const expected = structuredClone(SF_SUPPORTS)
    // Celica and Conrad: Serenes Forest opens their ranks in Act 3, the file in Act 4 (Conrad joins in Act 4, after Dolth Keep).
    for (const key of ['Celica|Conrad', 'Conrad|Celica']) for (const r of ['C', 'B', 'A']) expected[key][r][5] = 4
    // Tatiana's B with Zeke: Avoid +7 in the file, +5 on Serenes Forest (her C is +5 and her A +10).
    expected['Tatiana|Zeke'].B[2] = 7
    // Rinea and Berkut aren't in the army.
    delete expected['Rinea|Berkut']
    delete expected['Berkut|Rinea']
    expect(ours).toEqual(expected)
    expect(Object.keys(ours).length).toBe(112)
  })

  it("reads every join from the event files: the act and the way as Serenes Forest gives them", () => {
    for (const u of FE15_UNITS) {
      const [act, text] = SF_RECRUITMENT[u.name]
      expect([u.name, u.joinChapter]).toEqual([u.name, `fe15-${u.story}-${act}`])
      // Serenes Forest's way, in the app's words. Clair: "automatically" there; the file's cell scene is a talk with a choice.
      const how = /^Talk/.test(text) || u.name === 'Clair' ? 'talk' : /from the start/.test(text) ? 'start' : /end of the chapter/.test(text) ? 'end' : 'event'
      expect([u.name, u.join.how]).toEqual([u.name, how])
    }
    expect(FE15_UNITS.find((u) => u.name === 'Faye')!.join.note).toMatch(/Celica's army/)
  })

  it("names each join's place and room as the game does (MID_<place>, MID_拠点_<place>_<room>), not Serenes Forest's words", () => {
    const note = (name: string) => FE15_UNITS.find((u) => u.name === name)!.join.note!
    expect(note('Valbar')).toMatch(/^At Pirate Throne Interior \(Entrance\)\./)
    expect(note('Mathilda')).toMatch(/^At Desaix's Fortress Interior \(Dungeon\)\. Only if she survived the battle \(G_ドゼーの砦3_マチルダ死亡\)\./)
    expect(note('Zeke')).toMatch(/^At Rigelian Village \(House 1\)\./)
    expect(note('Est')).toBe("At Grieth's Citadel Interior (Dungeon 1).")
    // Deen and Sonya are in the War Room, not the prison: the desert taken decides which (its boss's fall sets the variable).
    for (const name of ['Deen', 'Sonya']) {
      expect(note(name)).toMatch(/^At Grieth's Citadel Interior \(War Room\)\. Only if Celica's army takes the (north|south) desert/)
      expect(note(name)).toContain('Only one of Deen and Sonya joins.')
    }
    // No note keeps Serenes Forest's own place wording; what the files don't settle is credited to it.
    for (const u of FE15_UNITS) expect(u.join.note ?? '', u.name).not.toMatch(/Serenes Forest:|dungeon cell|Mila Shrine|the Pirate Throne\b/)
    // Palla and Catria both need neither sister to have died at Zofia Coast (the harbor's 出入り口_３姉妹生存チェック).
    for (const name of ['Palla', 'Catria']) expect(note(name)).toContain('Only if neither Palla nor Catria died in the battle at Zofia Coast')
    expect(note('Atlas')).toContain("Only before Grieth's Citadel is cleared, unless you talked to him before then")
    // Celica's army can recruit Kliff and Faye from Act 2 (Ram Village's 村の出入り口_フェード前2章以降).
    for (const name of ['Kliff', 'Faye']) expect(note(name)).toContain("Celica's army recruit them, from Act 2.")
  })

  it('reads the class changes, growths and skills from Job.bin (the second audit, 2026-12-13)', () => {
    const cls = (name: string) => Object.values(FE15_CLASSES).find((c) => c.name === name)!
    // The change table: the Dread Fighter back to a Villager at Lv 10; the Pitchfork's rows (DLC) left out.
    const df = cls('Dread Fighter')
    expect([df.promotions!.map((id) => FE15_CLASSES[id].name), df.promoteLevel]).toEqual([['Villager'], 10])
    expect(cls('Gold Knight').promotions).toBeUndefined()
    // Alm's Hero waits for G_アルム転職許可; Celica's Princess is the Temple of Mila's scene.
    expect(cls('Fighter').storyPromotion).toContain('G_アルム転職許可')
    expect(cls('Fighter').storyPromotion).toContain('Act 4')
    expect(FE15_CLASSES[FE15_UNITS.find((u) => u.name === 'Celica')!.classId].storyPromotion).toContain('Temple of Mila')
    // The class's growth modifiers (成長#2): Genny as a Cleric grows Def at 10%, Python as an Archer Skl at 35%.
    expect(cls('Cleric').growths).toMatchObject({ hp: -10, lck: 5, def: -10, res: 2 })
    expect(cls('Archer').growths).toMatchObject({ skl: 10 })
    expect(cls('Villager').growths).toBeUndefined()
    // Its skills, by the game's names.
    expect(df.skills).toEqual(['Resistance +5: increases Resistance by 5', 'Apotrope: halves damage from magic', "(no name) halves the chance a Hex weapon's curse strikes its own wielder"])
    expect(cls('Baron').skills).toEqual(['Armored: a unit with high defense', 'Heavy Armor: halves damage from bows'])
    // A class change that lifts nothing adds 1 max HP (0x353ed8).
    expect(FE15_DATA.promotion!.noneRaised).toEqual({ hp: 1 })
    expect(FE15_DATA.promotion!.difference).toEqual(['mov', 'res'])
  })

  it("shows the units' own skills, their fatigue and their food (Person.bin)", () => {
    const unit = (name: string) => FE15_UNITS.find((u) => u.name === name)!
    for (const name of ['Palla', 'Catria', 'Est']) expect(unit(name).traits![0]).toMatch(/^Triangle Attack: a combat art of their own \(10 HP, Mt \+8, Hit \+30, Crit \+40\)/)
    expect(unit('Alm').traits).toEqual(expect.arrayContaining([expect.stringMatching(/^Rigelian Royal: lets Alm wield the Royal Sword and the Falchion/)]))
    expect(unit('Lukas').traits).toBeUndefined()
    expect(FE15_FATIGUE['fe15-leon'].tolerance).toBe(0.45)
    expect(FE15_FATIGUE['fe15-alm'].loves).toEqual(['meat (Sausage, Ham, Dried Meat, Raw Meat)'])
    // The re-roll is said, not counted (the user's call).
    expect(FE15_DATA.averagesText).toContain('rolled again')
    // Only leaving a first-tier class with spells carries levels.
    expect(FE15_DATA.spellBookText).toContain('a Villager made a Mage carries nothing')
  })

  it("asks which desert Celica's army crosses, the other leader leaving every tab", () => {
    const desert = FE15_DATA.choices!.find((c) => c.id === 'desert')!
    expect(desert.after).toBe('fe15-celica-2')
    expect(Object.fromEntries(desert.options.map((o) => [o.id, o.leaves]))).toEqual({ north: ['fe15-deen'], south: ['fe15-sonya'] })
  })
})
