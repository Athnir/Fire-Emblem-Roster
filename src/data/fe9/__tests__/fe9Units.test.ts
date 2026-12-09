import { describe, expect, it } from 'vitest'
import { FE9_DATA } from '../../../games/fe9'
import { bexpCostFe9, chaptersNeeded, learnableSkills, project, supportsOf, wearableBands } from '../../../tellius/logic'
import { TELLIUS_STATS } from '../../../tellius/types'

// Serenes Forest's Path of Radiance tables (characters/base-stats, growth-rates, supports; miscellaneous/skills),
// copied here to check the data built from the game's files against them.
// Base stats: Lv, HP, Str, Mag, Skl, Spd, Lck, Def, Res, Mov, Con, Wt.
const SF_BASES: Record<string, number[]> = {"Ike": [1, 19, 5, 1, 6, 7, 6, 5, 0, 6, 9, 9], "Titania": [1, 33, 12, 4, 13, 14, 11, 11, 7, 9, 8, 31], "Oscar": [3, 26, 6, 1, 6, 7, 5, 8, 0, 8, 10, 33], "Boyd": [2, 30, 7, 0, 4, 6, 4, 5, 0, 6, 10, 10], "Rhys": [4, 22, 0, 10, 8, 5, 8, 0, 14, 5, 8, 8], "Shinon": [1, 32, 9, 6, 15, 13, 9, 9, 6, 7, 9, 10], "Gatrie": [9, 31, 12, 0, 6, 5, 5, 14, 0, 5, 12, 16], "Soren": [1, 18, 0, 6, 8, 8, 5, 2, 7, 5, 6, 6], "Mia": [6, 21, 7, 0, 10, 13, 6, 7, 2, 6, 6, 6], "Ilyana": [6, 20, 1, 8, 10, 9, 6, 3, 10, 5, 5, 5], "Marcia": [5, 20, 8, 0, 7, 11, 4, 8, 6, 8, 6, 22], "Mist": [1, 16, 1, 4, 4, 7, 6, 2, 7, 5, 5, 5], "Rolf": [1, 18, 5, 0, 8, 6, 4, 6, 2, 6, 4, 4], "Lethe": [3, 34, 12, 4, 10, 12, 15, 9, 7, 7, 6, 21], "Mordecai": [2, 41, 15, 2, 8, 8, 10, 13, 4, 7, 18, 33], "Volke": [10, 25, 12, 0, 13, 13, 7, 7, 3, 7, 11, 11], "Kieran": [12, 30, 11, 1, 10, 12, 8, 10, 1, 8, 10, 33], "Brom": [8, 28, 10, 1, 9, 7, 4, 13, 2, 5, 13, 17], "Nephenee": [7, 22, 8, 2, 10, 11, 6, 9, 3, 6, 8, 10], "Zihark": [10, 25, 10, 1, 13, 15, 6, 7, 0, 6, 9, 10], "Jill": [8, 24, 11, 0, 10, 9, 6, 11, 2, 8, 7, 35], "Sothe": [1, 20, 5, 1, 7, 11, 5, 4, 0, 7, 6, 6], "Astrid": [1, 20, 6, 2, 6, 7, 3, 5, 4, 8, 7, 29], "Makalov": [10, 30, 9, 2, 7, 10, 8, 10, 2, 8, 10, 33], "Stefan": [8, 38, 19, 8, 27, 25, 5, 12, 9, 7, 13, 13], "Muarim": [9, 45, 16, 4, 13, 15, 11, 12, 5, 7, 14, 29], "Tormod": [7, 20, 2, 10, 9, 9, 8, 4, 9, 5, 6, 6], "Devdan": [4, 36, 14, 7, 15, 13, 16, 11, 10, 7, 12, 16], "Tanith": [10, 32, 16, 10, 18, 24, 18, 15, 13, 9, 8, 25], "Reyson": [3, 22, 1, 10, 11, 14, 15, 2, 20, 5, 8, 5], "Janaff": [8, 39, 13, 5, 15, 17, 16, 11, 10, 6, 6, 6], "Ulki": [7, 41, 15, 4, 14, 12, 10, 14, 9, 6, 10, 10], "Calill": [6, 32, 8, 19, 18, 18, 16, 8, 17, 6, 7, 7], "Tauroneo": [14, 48, 22, 11, 18, 13, 14, 22, 14, 6, 10, 15], "Ranulf": [9, 46, 19, 4, 17, 17, 13, 17, 6, 7, 9, 24], "Haar": [11, 47, 21, 8, 19, 17, 12, 20, 10, 9, 13, 42], "Lucia": [12, 36, 15, 12, 21, 23, 16, 10, 8, 7, 8, 8], "Bastian": [13, 35, 12, 19, 21, 16, 15, 12, 20, 6, 10, 10], "Geoffrey": [11, 43, 18, 9, 17, 19, 12, 21, 9, 9, 11, 35], "Largo": [7, 52, 21, 4, 21, 20, 12, 10, 3, 7, 15, 17], "Elincia": [1, 27, 9, 12, 16, 18, 15, 11, 15, 9, 6, 23], "Ena": [10, 52, 20, 9, 17, 15, 14, 23, 21, 5, 6, 11], "Nasir": [18, 56, 20, 11, 23, 22, 17, 24, 27, 5, 12, 17], "Tibarn": [18, 63, 30, 11, 31, 24, 24, 26, 19, 6, 14, 14], "Naesala": [17, 57, 25, 15, 26, 31, 19, 21, 16, 6, 11, 10], "Giffca": [20, 68, 32, 10, 28, 25, 22, 25, 16, 7, 17, 37], "Leanne": [1, 20, 0, 12, 13, 13, 7, 1, 23, 5, 5, 2]}
const SF_GROWTHS: Record<string, number[]> = {"Ike": [75, 50, 20, 50, 55, 35, 40, 40], "Titania": [80, 45, 25, 60, 50, 45, 40, 45], "Oscar": [55, 45, 20, 50, 45, 30, 35, 30], "Boyd": [75, 60, 5, 50, 45, 35, 25, 25], "Rhys": [40, 5, 60, 50, 40, 50, 25, 55], "Shinon": [75, 65, 20, 70, 65, 35, 50, 40], "Gatrie": [80, 55, 5, 55, 25, 25, 60, 30], "Soren": [45, 5, 60, 55, 40, 30, 15, 55], "Mia": [50, 40, 30, 45, 60, 45, 20, 25], "Ilyana": [45, 25, 50, 45, 30, 45, 15, 50], "Marcia": [55, 40, 20, 50, 55, 40, 25, 30], "Mist": [50, 35, 50, 25, 40, 60, 15, 40], "Rolf": [60, 40, 20, 45, 50, 40, 30, 25], "Lethe": [130, 50, 5, 65, 70, 50, 40, 25], "Mordecai": [150, 65, 0, 55, 50, 40, 40, 20], "Volke": [65, 50, 5, 55, 65, 35, 20, 10], "Kieran": [60, 50, 15, 50, 40, 25, 40, 30], "Brom": [75, 45, 10, 50, 25, 20, 55, 25], "Nephenee": [55, 40, 20, 55, 55, 25, 35, 25], "Zihark": [55, 45, 15, 50, 60, 40, 30, 20], "Sothe": [60, 55, 10, 70, 65, 55, 35, 30], "Jill": [60, 40, 30, 45, 45, 25, 35, 30], "Astrid": [45, 40, 20, 55, 50, 40, 30, 25], "Makalov": [60, 55, 5, 45, 50, 25, 45, 20], "Stefan": [70, 50, 20, 40, 55, 25, 35, 30], "Tormod": [50, 20, 45, 40, 45, 35, 25, 45], "Muarim": [145, 70, 5, 70, 55, 35, 60, 45], "Devdan": [75, 60, 30, 40, 35, 40, 45, 25], "Reyson": [65, 5, 40, 50, 50, 60, 15, 50], "Ulki": [140, 60, 10, 65, 60, 35, 35, 25], "Janaff": [130, 55, 10, 70, 65, 40, 30, 25], "Tanith": [60, 40, 35, 70, 40, 30, 25, 30], "Calill": [50, 25, 45, 45, 45, 30, 40, 35], "Tauroneo": [60, 55, 5, 50, 30, 15, 60, 40], "Ranulf": [130, 50, 0, 55, 55, 35, 35, 20], "Haar": [65, 60, 5, 60, 35, 15, 45, 20], "Lucia": [70, 50, 30, 70, 65, 50, 40, 40], "Bastian": [55, 40, 65, 65, 55, 30, 35, 50], "Geoffrey": [65, 50, 25, 55, 55, 20, 45, 45], "Largo": [80, 70, 5, 45, 45, 30, 25, 20], "Elincia": [60, 30, 80, 45, 40, 60, 25, 35], "Ena": [145, 35, 5, 50, 60, 40, 40, 30], "Nasir": [150, 50, 10, 55, 45, 35, 60, 25], "Tibarn": [145, 70, 5, 70, 65, 50, 60, 25], "Naesala": [135, 60, 40, 70, 75, 20, 55, 35], "Giffca": [160, 75, 5, 70, 60, 40, 50, 30]}
// Chapters together for C / B / A, each pair listed under both units.
const SF_SUPPORTS: Record<string, Record<string, number[]>> = {"Ike": {"Titania": [8, 11, 26], "Oscar": [5, 8, 11], "Soren": [5, 12, 19], "Lethe": [4, 9, 14], "Reyson": [5, 8, 11], "Ranulf": [1, 2, 3], "Elincia": [1, 1, 2]}, "Titania": {"Ike": [8, 11, 26], "Boyd": [7, 15, 20], "Rhys": [5, 8, 11], "Mist": [3, 6, 9]}, "Oscar": {"Ike": [5, 8, 11], "Kieran": [2, 5, 8], "Janaff": [3, 6, 8], "Tanith": [3, 6, 9]}, "Boyd": {"Titania": [7, 15, 20], "Mist": [6, 10, 17], "Brom": [4, 8, 11], "Ulki": [2, 5, 8]}, "Rhys": {"Titania": [5, 8, 11], "Mia": [4, 8, 12], "Rolf": [3, 6, 9], "Kieran": [3, 6, 9], "Ulki": [4, 7, 10]}, "Shinon": {"Gatrie": [3, 8, 10], "Rolf": [0, 2, 4], "Janaff": [1, 4, 8]}, "Gatrie": {"Shinon": [3, 8, 10], "Ilyana": [4, 8, 12], "Marcia": [3, 7, 10], "Astrid": [3, 6, 11]}, "Soren": {"Ike": [5, 12, 19], "Stefan": [4, 9, 12]}, "Mia": {"Rhys": [4, 8, 12], "Ilyana": [4, 8, 12], "Largo": [1, 2, 3]}, "Ilyana": {"Gatrie": [4, 8, 12], "Mia": [4, 8, 12], "Mordecai": [2, 5, 8], "Zihark": [4, 9, 14], "Lucia": [1, 2, 3]}, "Marcia": {"Gatrie": [3, 7, 10], "Rolf": [2, 5, 8], "Kieran": [3, 7, 11], "Tanith": [1, 5, 9]}, "Mist": {"Titania": [3, 6, 9], "Boyd": [6, 10, 17], "Rolf": [1, 3, 7], "Mordecai": [3, 6, 9], "Jill": [1, 3, 5]}, "Rolf": {"Rhys": [3, 6, 9], "Shinon": [0, 2, 4], "Marcia": [2, 5, 8], "Mist": [1, 3, 7], "Tauroneo": [1, 3, 5]}, "Lethe": {"Ike": [4, 9, 14], "Jill": [2, 4, 10], "Muarim": [3, 6, 9], "Ranulf": [1, 2, 3]}, "Mordecai": {"Ilyana": [2, 5, 8], "Mist": [3, 6, 9], "Stefan": [2, 4, 11], "Ulki": [3, 5, 7], "Ranulf": [1, 2, 3]}, "Volke": {"Bastian": [0, 1, 2]}, "Kieran": {"Oscar": [2, 5, 8], "Rhys": [3, 6, 9], "Marcia": [3, 7, 11]}, "Brom": {"Boyd": [4, 8, 11], "Nephenee": [4, 8, 11], "Zihark": [3, 6, 9]}, "Nephenee": {"Brom": [4, 8, 11], "Devdan": [2, 5, 8], "Calill": [1, 3, 5]}, "Zihark": {"Ilyana": [4, 9, 14], "Brom": [3, 6, 9], "Muarim": [3, 6, 9]}, "Sothe": {"Astrid": [3, 7, 11], "Tormod": [3, 6, 9]}, "Jill": {"Mist": [1, 3, 5], "Lethe": [2, 4, 10], "Haar": [1, 2, 4]}, "Astrid": {"Gatrie": [3, 6, 11], "Sothe": [3, 7, 11], "Makalov": [3, 6, 10]}, "Makalov": {"Astrid": [3, 6, 10], "Haar": [1, 3, 5], "Bastian": [1, 3, 4]}, "Stefan": {"Soren": [4, 9, 12], "Mordecai": [2, 4, 11]}, "Tormod": {"Sothe": [3, 6, 9], "Devdan": [1, 4, 7], "Reyson": [1, 3, 5], "Calill": [2, 4, 6]}, "Muarim": {"Lethe": [3, 6, 9], "Zihark": [3, 6, 9], "Largo": [1, 2, 3]}, "Devdan": {"Nephenee": [2, 5, 8], "Tormod": [1, 4, 7], "Largo": [1, 2, 3]}, "Reyson": {"Ike": [5, 8, 11], "Tormod": [1, 3, 5], "Tanith": [2, 6, 11]}, "Ulki": {"Boyd": [2, 5, 8], "Rhys": [4, 7, 10], "Mordecai": [3, 5, 7]}, "Janaff": {"Oscar": [3, 6, 8], "Shinon": [1, 4, 8], "Lucia": [1, 2, 3]}, "Tanith": {"Oscar": [3, 6, 9], "Marcia": [1, 5, 9], "Reyson": [2, 6, 11]}, "Calill": {"Nephenee": [1, 3, 5], "Tormod": [2, 4, 6], "Geoffrey": [1, 2, 3]}, "Tauroneo": {"Rolf": [1, 3, 5], "Largo": [1, 2, 3]}, "Ranulf": {"Ike": [1, 2, 3], "Lethe": [1, 2, 3], "Mordecai": [1, 2, 3]}, "Haar": {"Jill": [1, 2, 4], "Makalov": [1, 3, 5]}, "Lucia": {"Ilyana": [1, 2, 3], "Janaff": [1, 2, 3], "Bastian": [0, 2, 3]}, "Bastian": {"Volke": [0, 1, 2], "Makalov": [1, 3, 4], "Lucia": [0, 2, 3]}, "Geoffrey": {"Calill": [1, 2, 3], "Elincia": [1, 2, 2]}, "Largo": {"Mia": [1, 2, 3], "Muarim": [1, 2, 3], "Devdan": [1, 2, 3], "Tauroneo": [1, 2, 3]}, "Elincia": {"Ike": [1, 1, 2], "Geoffrey": [1, 2, 2]}}
// Recruitment: the chapter each unit joins in ('Final' is the Endgame).
const SF_RECRUITMENT: Record<string, string> = {"Ike": "Prologue", "Titania": "1", "Oscar": "1", "Boyd": "1", "Rhys": "2", "Shinon": "3", "Gatrie": "3", "Soren": "4", "Mia": "7", "Ilyana": "8", "Mist": "9", "Rolf": "9", "Marcia": "9", "Lethe": "10", "Mordecai": "10", "Volke": "10", "Kieran": "11", "Brom": "11", "Nephenee": "11", "Zihark": "11", "Sothe": "12", "Jill": "12", "Astrid": "13", "Makalov": "14", "Tormod": "15", "Muarim": "15", "Stefan": "15", "Devdan": "16", "Tanith": "18", "Reyson": "18", "Janaff": "18", "Ulki": "18", "Calill": "20", "Tauroneo": "21", "Haar": "23", "Ranulf": "23", "Bastian": "24", "Lucia": "24", "Geoffrey": "25", "Largo": "25", "Elincia": "26", "Nasir": "28", "Ena": "28", "Tibarn": "Final", "Naesala": "Final", "Giffca": "Final"}
// Affinities (characters/other-data, from its icons' file names).
const SF_AFFINITY: Record<string, string> = {"Ike": "Earth", "Titania": "Light", "Oscar": "Earth", "Boyd": "Fire", "Rhys": "Fire", "Shinon": "Thunder", "Gatrie": "Light", "Soren": "Dark", "Mia": "Fire", "Ilyana": "Light", "Marcia": "Fire", "Mist": "Water", "Rolf": "Wind", "Lethe": "Sky", "Mordecai": "Water", "Volke": "Wind", "Kieran": "Wind", "Brom": "Water", "Nephenee": "Wind", "Zihark": "Earth", "Jill": "Thunder", "Sothe": "Wind", "Astrid": "Wind", "Makalov": "Thunder", "Stefan": "Sky", "Muarim": "Thunder", "Tormod": "Fire", "Devdan": "Fire", "Tanith": "Earth", "Reyson": "Fire", "Janaff": "Thunder", "Ulki": "Water", "Calill": "Dark", "Tauroneo": "Thunder", "Ranulf": "Wind", "Haar": "Wind", "Lucia": "Earth", "Bastian": "Wind", "Geoffrey": "Fire", "Largo": "Wind", "Elincia": "Sky", "Ena": "Earth", "Nasir": "Light", "Tibarn": "Sky", "Naesala": "Dark", "Giffca": "Dark"}
// Fixed mode's starting growth points (general/fixed-mode/starting-growth-points).
const SF_FIXED_START: Record<string, number[]> = {"Ike": [30, 0, 50, 80, 50, 55, 40, 30], "Titania": [50, 50, 0, 0, 0, 80, 40, 0], "Oscar": [60, 75, 0, 80, 80, 0, 40, 0], "Boyd": [50, 50, 0, 80, 50, 0, 15, 0], "Rhys": [70, 40, 0, 0, 0, 80, 0, 80], "Shinon": [0, 80, 0, 0, 80, 80, 0, 0], "Gatrie": [80, 0, 0, 80, 0, 0, 80, 10], "Soren": [0, 0, 99, 0, 0, 0, 0, 80], "Mia": [60, 70, 0, 50, 0, 0, 0, 0], "Ilyana": [50, 0, 45, 0, 0, 50, 0, 55], "Marcia": [40, 20, 0, 80, 80, 0, 0, 40], "Mist": [60, 50, 90, 80, 25, 0, 50, 50], "Rolf": [80, 0, 0, 0, 50, 80, 0, 0], "Lethe": [80, 80, 0, 0, 80, 50, 80, 0], "Mordecai": [60, 0, 0, 80, 0, 50, 20, 0], "Volke": [45, 0, 0, 45, 0, 90, 0, 0], "Kieran": [50, 50, 0, 0, 0, 70, 60, 0], "Brom": [40, 0, 0, 35, 90, 0, 50, 0], "Nephenee": [50, 60, 0, 0, 50, 40, 30, 0], "Zihark": [0, 75, 20, 50, 80, 80, 30, 0], "Sothe": [50, 0, 0, 0, 50, 40, 30, 0], "Jill": [40, 30, 0, 0, 50, 30, 0, 0], "Astrid": [50, 40, 0, 50, 40, 55, 0, 0], "Makalov": [50, 0, 0, 0, 70, 0, 35, 0], "Stefan": [40, 45, 0, 50, 0, 75, 0, 0], "Tormod": [0, 0, 50, 0, 50, 0, 0, 0], "Muarim": [50, 0, 0, 25, 75, 0, 0, 0], "Devdan": [50, 20, 0, 0, 70, 50, 0, 0], "Reyson": [0, 0, 0, 80, 80, 0, 0, 80], "Ulki": [50, 40, 0, 0, 80, 0, 0, 0], "Janaff": [0, 50, 0, 50, 30, 80, 60, 0], "Tanith": [70, 80, 0, 0, 60, 80, 20, 0], "Calill": [50, 75, 30, 50, 0, 0, 0, 45], "Tauroneo": [50, 0, 0, 30, 0, 30, 0, 50], "Ranulf": [50, 80, 0, 50, 0, 60, 30, 30], "Haar": [40, 0, 0, 50, 25, 40, 20, 0], "Lucia": [50, 0, 0, 20, 10, 55, 0, 0], "Bastian": [50, 0, 30, 0, 0, 50, 0, 0], "Geoffrey": [0, 50, 0, 45, 0, 0, 0, 0], "Largo": [20, 10, 0, 50, 75, 0, 0, 0], "Elincia": [0, 90, 0, 50, 0, 70, 0, 20], "Ena": [0, 75, 0, 50, 35, 75, 0, 40], "Nasir": [50, 0, 0, 50, 20, 90, 50, 15], "Tibarn": [50, 50, 0, 0, 0, 50, 0, 0], "Naesala": [50, 0, 0, 60, 0, 0, 80, 0], "Giffca": [0, 0, 0, 0, 0, 0, 0, 0]}
// Accessories' growth changes (inventory/accessories).
const SF_BAND_GROWTHS: Record<string, Record<string, number>> = {"Knight Ward": {"spd": 30}, "Sword Band": {"skl": 5, "lck": 5}, "Soldier Band": {"hp": 5, "def": 5}, "Fighter Band": {"hp": 5, "str": 5}, "Archer Band": {"skl": 5, "spd": 5}, "Knight Band": {"str": 5, "def": 5}, "Paladin Band": {"hp": 5, "spd": 5}, "Pegasus Band": {"lck": 5, "res": 5}, "Wyvern Band": {"str": 5, "def": 5}, "Mage Band": {"mag": 10}, "Priest Band": {"lck": 5, "res": 5}, "Thief Band": {"skl": 5, "spd": 5}}
const SF_SKILL_CAPACITY: Record<string, number> = {"Nihil": 15, "Vantage": 10, "Adept": 10, "Wrath": 10, "Miracle": 5, "Resolve": 10, "Counter": 10, "Guard": 10, "Corrode": 10, "Parity": 5, "Gamble": 10, "Smite": 10, "Celerity": 15, "Tempest": 5, "Serenity": 5, "Provoke": 5, "Shade": 5, "Renewal": 15, "Saviour": 10, "Paragon": 15, "Reinforce": 15, "Blossom": 15, "Canto": 20, "Insight": 0, "Vigilance": 0, "Daunt": 10, "Mantle": 0, "Discipline": 0, "Iron Wall": 5, "Lumina": 0, "Knife": 0, "Steal": 0, "Aether": 20, "Stun": 20, "Flare": 20, "Sol": 20, "Astra": 20, "Luna": 20, "Colossus": 20, "Deadeye": 20, "Lethality": 20, "Roar": 20, "Cancel": 20, "Vortex": 20, "Blessing": 20, "Boon": 20}

const unitByName = new Map(FE9_DATA.units.map((u) => [u.name, u]))
// Serenes lists Leanne's stats, but no placement file or script puts her on your side: she's only ever a
// green unit (side 2), carried or watching.
const NOT_PLAYABLE = new Set(['Leanne'])

describe('Path of Radiance units', () => {
  it('has every playable unit Serenes Forest lists, and no others', () => {
    const story = FE9_DATA.units.filter((u) => u.join.how !== 'bonus')
    expect(story.map((u) => u.name).sort()).toEqual(Object.keys(SF_BASES).filter((n) => !NOT_PLAYABLE.has(n)).sort())
  })

  it("matches Serenes Forest's levels, bases, Mov, Con and Wt", () => {
    // The one exception: Serenes lists Rhys at 22/0/10/8/5/8/0/14, one roll of his join (the audit, 2026-12-05): his creating
    // record's auto-level bit adds 4 levels of the Priest's growths, each 90-109% rounded down (0x8003d70c), shown as the average.
    for (const [name, sf] of Object.entries(SF_BASES)) {
      if (NOT_PLAYABLE.has(name)) continue
      const unit = unitByName.get(name)!
      const cls = FE9_DATA.classes[unit.classId]
      const ours = [unit.level, ...TELLIUS_STATS.map((s) => unit.bases[s]), cls.mov, unit.con, unit.wt]
      if (name === 'Rhys') {
        expect(ours).toEqual([4, 21.95, 0, 9.95, 7.5, 5, 7.5, 0, 14, 5, 8, 8])
        expect(unit.unconfirmed).toBeUndefined()
        expect(unit.join.note).toContain('HP 21 or 22, Mag 9 or 10, Skl 7 or 8, Spd 5, Lck 7 or 8, Res 14')
        continue
      }
      expect([name, ...ours]).toEqual([name, ...sf])
    }
  })

  it("matches Serenes Forest's growth rates", () => {
    for (const [name, sf] of Object.entries(SF_GROWTHS)) {
      if (NOT_PLAYABLE.has(name)) continue
      const unit = unitByName.get(name)!
      expect([name, ...TELLIUS_STATS.map((s) => unit.growths[s])]).toEqual([name, ...sf])
    }
  })

  it("matches Serenes Forest's affinities", () => {
    // Serenes' icon for Heaven is named "sky"; the game's own name (common.m, MDV_HV) is Heaven.
    for (const [name, affinity] of Object.entries(SF_AFFINITY)) {
      expect([name, unitByName.get(name)!.affinity]).toEqual([name, affinity === 'Sky' ? 'Heaven' : affinity])
    }
  })

  it("joins every unit in Serenes Forest's recruitment chapter", () => {
    // Serenes counts the first chapter they can be deployed in. Kieran, Brom and Nephenee are freed during Ch.10
    // (their handover is in C11.cmb); Tormod and Muarim join at the start of Ch.16, which Serenes lists as after Ch.15.
    const counted: Record<string, string> = { Kieran: '10', Brom: '10', Nephenee: '10', Tormod: '16', Muarim: '16' }
    for (const [name, chapter] of Object.entries(SF_RECRUITMENT)) {
      const unit = unitByName.get(name)!
      const label = FE9_DATA.chapters.find((c) => c.id === unit.joinChapter)!.label
      const expected = counted[name] ?? chapter
      const ours = label === 'Prologue' ? 'Prologue' : label === 'Endgame' ? 'Final' : label.replace('Ch.', '')
      expect([name, ours]).toEqual([name, expected])
    }
  })

  it('says how every talk recruit joins and who talks to them', () => {
    for (const unit of FE9_DATA.units.filter((u) => u.join.how === 'talk')) expect(unit.join.with?.length).toBeGreaterThan(0)
  })

  it('joins every unit in a chapter of the story', () => {
    const ids = new Set(FE9_DATA.chapters.map((c) => c.id))
    for (const unit of FE9_DATA.units) expect(ids.has(unit.joinChapter)).toBe(true)
  })

  it('names only the speakers of the talks that hand a unit over', () => {
    // Ch.13: Ike's talk (36) recruits Astrid; hers with Gatrie (37) recruits Gatrie, not her.
    expect(unitByName.get('Astrid')!.join.with).toEqual(['Ike'])
    // Ch.11: each of Zihark's four talks calls handler 30 (opcode 0x37), which hands him over.
    expect(unitByName.get('Zihark')!.join.with).toEqual(['Lethe', 'Mordecai'])
    expect(unitByName.get('Devdan')!.join.with).toEqual(['Mist', 'Rolf', 'Soren', 'Sothe', 'Tormod'])
  })

  it('says what the scripts make a join wait on', () => {
    const note = (name: string) => unitByName.get(name)!.join.note
    // C04's talk 17 sets the flag C10's turn-4 handler needs; C12's end sets Jill's only if she's on the map.
    expect(note('Marcia')).toBe('Only if Ike talked to her in Ch.3 (she flies off after that talk). She comes back on turn 4, flies to Ike, and their talk recruits her.')
    expect(note('Jill')).toMatch(/^Only if she's still on the map when Ch\.11 ends/)
    // C16 handler 23: Lethe or Mordecai, else the Vague Katti for whoever got there and he walks off.
    expect(note('Stefan')).toMatch(/Lethe or Mordecai is the first.*he gives that unit his Vague Katti and leaves for good\.$/)
    // C29 ends three ways; only the Black Knight's death sets the flag C30 places Nasir by.
    expect(note('Nasir')).toMatch(/If the chapter ends another way \(Ike escapes, or turn 5's ally phase comes\), Ena joins instead\.$/)
    expect(note('Ena')).toMatch(/^Joins if Ch\.27-2 ends without the Black Knight's defeat/)
    expect(FE9_DATA.choices!.find((c) => c.id === 'fe9-black-knight')!.options.map((o) => o.label)).toEqual([
      'Defeated: Nasir joins',
      'Not defeated (Ike escaped, or held out to turn 5): Ena joins',
    ])
  })

  it('says when units leave and come back: Gatrie and Shinon after Ch.7, Jill on Hard', () => {
    const away = (name: string) => unitByName.get(name)!.away ?? []
    expect(away('Gatrie')).toHaveLength(2)
    expect(away('Gatrie')[0]).toBe('Leaves at the start of Ch.8, with Shinon, if alive; his items go to the convoy.')
    expect(away('Gatrie')[1]).toMatch(/^Back in Ch\.13 as a green unit with a Steel Lance and a Vulnerary/)
    expect(away('Shinon')[1]).toMatch(/^Back in Ch\.18 as a foe, with a Brave Bow he drops: rejoins at the chapter's end only if Rolf/)
    expect(away('Jill')).toEqual([expect.stringMatching(/^Hard only: .* On Easy and Normal the talk only comes with that support, and she stays\.$/)])
    expect(FE9_DATA.units.filter((u) => u.away).map((u) => u.name).sort()).toEqual(['Gatrie', 'Jill', 'Shinon'])
  })
})

describe('Path of Radiance trial map units', () => {
  it('lists the five units the always_T groups unlock, each saying how', () => {
    const trial = FE9_DATA.units.filter((u) => u.join.how === 'bonus')
    expect(trial.map((u) => u.name)).toEqual(['Oliver', 'Shiharam', 'Petrine', 'Bryce', 'Ashnard'])
    for (const u of trial) {
      expect(u.joinChapter).toBe('fe9-trial')
      expect(u.join.note).toMatch(/cleared \d+ times/)
      expect(u.unconfirmed).toBeDefined()
    }
    // startup.cmb's TrialAddUnit joins each group from a round (4, 6, 8, 11, 16): the clears before it.
    expect(trial.map((u) => u.join.note?.match(/(\d+) times/)?.[1])).toEqual(['3', '5', '7', '10', '15'])
    expect(trial.map((u) => u.join.note?.match(/from round (\d+)/)?.[1])).toEqual(['4', '6', '8', '11', '16'])
    // Their stats are their records' (class + own + the record's bonuses), which match Serenes Forest's boss tables.
    const stats = (n: string) => TELLIUS_STATS.map((s) => trial.find((u) => u.name === n)!.bases[s])
    expect(stats('Oliver')).toEqual([32, 6, 9, 14, 12, 25, 10, 20])
    expect(stats('Bryce')).toEqual([54, 28, 13, 26, 18, 17, 27, 18])
    for (const u of trial) expect(u.unconfirmed).toMatch(/SysGetRound/)
  })

  it('says on its step what opens each trial map (the program: main.dol 0x801e3400, 0x801f5544, 0x801f7880)', () => {
    const step = FE9_DATA.chapters.find((c) => c.id === 'fe9-trial')!
    expect(step.title).toBe('Unlocked by clearing the story or by a Game Boy Advance link')
    expect(step.note).toMatch(/^Trial 1 opens once the story is cleared, on any difficulty; Trial 2 once it's cleared on Normal or Hard; Trial 3 once it's cleared on Hard\./)
    expect(step.note).toMatch(/Trial 4 opens with a Game Boy Advance link to The Blazing Blade or The Sacred Stones, Trial 5 with a link to The Blazing Blade, and Trial 6 with a link to The Sacred Stones\.$/)
  })

  it("matches Serenes Forest's King Daein Ashnard, the one whose stats are only his class's and his own", () => {
    const ashnard = unitByName.get('Ashnard')!
    const cls = FE9_DATA.classes[ashnard.classId]
    expect(TELLIUS_STATS.map((s) => ashnard.bases[s])).toEqual([60, 35, 16, 27, 27, 0, 35, 26])
    expect([cls.mov, ashnard.con, ashnard.wt]).toEqual([10, 14, 49])
  })
})

describe('Path of Radiance fixed mode', () => {
  it("matches Serenes Forest's starting growth points", () => {
    for (const [name, sf] of Object.entries(SF_FIXED_START)) {
      const unit = unitByName.get(name)!
      expect([name, ...TELLIUS_STATS.map((s) => unit.fixedStart![s])]).toEqual([name, ...sf])
    }
  })

  it('adds the growth rate each level and turns every 100 points into +1', () => {
    // Soren: Mag growth 60 from 99 points. Lv 2: 159 -> +1, 59 left. Lv 3: 119 -> +1, 19 left. Lv 4: 79 -> nothing.
    const soren = unitByName.get('Soren')!
    const stages = project(FE9_DATA, soren, { promoteAt: null, targetLevel: 4, mode: 'fixed' })
    const final = stages.at(-1)!
    expect(final.stats.mag - soren.bases.mag).toBe(2)
    expect(final.points!.mag).toBe(79)
    // Never more than 255 points in a stat.
    const ike = unitByName.get('Ike')!
    for (const st of project(FE9_DATA, ike, { promoteAt: 20, targetLevel: 20, mode: 'fixed' })) {
      for (const s of TELLIUS_STATS) expect(st.points![s]).toBeLessThan(100)
    }
  })

  it('gives whole stats near the average', () => {
    const ike = unitByName.get('Ike')!
    const fixed = project(FE9_DATA, ike, { promoteAt: 20, targetLevel: 20, mode: 'fixed' }).at(-1)!
    const average = project(FE9_DATA, ike, { promoteAt: 20, targetLevel: 20 }).at(-1)!
    for (const s of TELLIUS_STATS) {
      expect(Number.isInteger(fixed.stats[s])).toBe(true)
      expect(Math.abs(fixed.stats[s] - average.stats[s])).toBeLessThanOrEqual(1)
    }
  })
})

describe('Path of Radiance bands', () => {
  const bandByName = new Map((FE9_DATA.bands ?? []).map((b) => [b.name, b]))

  it("matches Serenes Forest's growth changes for every band", () => {
    expect([...bandByName.keys()].sort()).toEqual(Object.keys(SF_BAND_GROWTHS).sort())
    for (const [name, sf] of Object.entries(SF_BAND_GROWTHS)) {
      const ours = Object.fromEntries(Object.entries(bandByName.get(name)!.growths).filter(([, v]) => v))
      expect([name, ours]).toEqual([name, sf])
    }
  })

  it('adds a band to the growth rate for the levels it is worn, in either mode', () => {
    const soren = unitByName.get('Soren')!
    const mage = bandByName.get('Mage Band')!.id
    // Random: Lv 1 -> 11 is 10 level-ups; 5 of them with +10 Mag growth add half a point on average.
    const plain = project(FE9_DATA, soren, { promoteAt: null, targetLevel: 11 }).at(-1)!
    const banded = project(FE9_DATA, soren, { promoteAt: null, targetLevel: 11, bands: [{ bandId: mage, levels: 5 }] }).at(-1)!
    expect(banded.stats.mag - plain.stats.mag).toBeCloseTo(0.5)
    // Fixed: 99 starting points, then 5 levels of 70 and 5 of 60: 99 + 350 + 300 = 749, so +7 with 49 left.
    const fixed = project(FE9_DATA, soren, { promoteAt: null, targetLevel: 11, mode: 'fixed', bands: [{ bandId: mage, levels: 5 }] }).at(-1)!
    expect(fixed.stats.mag - soren.bases.mag).toBe(7)
    expect(fixed.points!.mag).toBe(49)
  })

  it('offers the Knight Ward only to units that can equip it', () => {
    const offered = (name: string) => wearableBands(FE9_DATA, unitByName.get(name)!, { promoteAt: 20, targetLevel: 20 }).map((b) => b.name)
    expect(offered('Ike')).not.toContain('Knight Ward')
    expect(offered('Soren')).not.toContain('Knight Ward')
    expect(offered('Gatrie')).toContain('Knight Ward')
    expect(offered('Oscar')).toContain('Knight Ward')
    expect(offered('Ike')).toContain('Sword Band')
  })

  it("gives the Knight Ward's +30 Spd only to classes that can wear it", () => {
    const ward = bandByName.get('Knight Ward')!
    const ike = unitByName.get('Ike')!
    const gatrie = unitByName.get('Gatrie')!
    const with_ = (u: typeof ike) => project(FE9_DATA, u, { promoteAt: null, targetLevel: 20, bands: [{ bandId: ward.id, levels: 10 }] }).at(-1)!
    const without = (u: typeof ike) => project(FE9_DATA, u, { promoteAt: null, targetLevel: 20 }).at(-1)!
    expect(with_(ike).stats.spd).toBeCloseTo(without(ike).stats.spd)
    expect(with_(gatrie).stats.spd - without(gatrie).stats.spd).toBeCloseTo(3)
  })
})

describe('Path of Radiance supports', () => {
  it("matches every pair's chapters on Serenes Forest (the game's totals less the levels already reached)", () => {
    let pairs = 0
    for (const [name, partners] of Object.entries(SF_SUPPORTS)) {
      const unit = unitByName.get(name)!
      const ours = Object.fromEntries(supportsOf(FE9_DATA, unit.id).map(({ partner, support }) => [partner.name, chaptersNeeded(support)]))
      expect([name, ours]).toEqual([name, partners])
      pairs += Object.keys(partners).length
    }
    expect(pairs).toBe(FE9_DATA.supports.length * 2)
  })
})

describe('Path of Radiance skills', () => {
  it("matches Serenes Forest's capacities", () => {
    const byName = new Map(Object.values(FE9_DATA.skills).map((s) => [s.name, s]))
    // Serenes' spellings. Not listed here, since no playable unit or class has them and they can't be learned:
    // Iron Wall (unused), Mantle (Sephiran's) and Discipline.
    const alias: Record<string, string> = { Saviour: 'Savior', Corrode: 'Corrosion' }
    const notListed = new Set(['Iron Wall', 'Mantle', 'Discipline'])
    for (const [name, cap] of Object.entries(SF_SKILL_CAPACITY)) {
      if (notListed.has(name)) {
        expect(byName.has(name)).toBe(false)
        continue
      }
      const skill = byName.get(alias[name] ?? name)
      expect([name, skill?.capacity]).toEqual([name, cap])
    }
  })

  it('teaches only skills with a scroll the game names', () => {
    const ike = unitByName.get('Ike')!
    const names = learnableSkills(FE9_DATA, ike, 'JID_HERO').map((id) => FE9_DATA.skills[id].name)
    expect(names).toContain('Vantage')
    expect(names).toContain('Aether')
    // Daunt's and Celerity's scroll items (IID_HORROR, IID_SWIFT) have no name, and Sol is a Paladin's.
    expect(names).not.toContain('Daunt')
    expect(names).not.toContain('Celerity')
    expect(names).not.toContain('Sol')
  })

  it('limits the mastery skills to their classes', () => {
    const sol = Object.values(FE9_DATA.skills).find((s) => s.name === 'Sol')!
    expect(sol.onlyClasses?.map((id) => FE9_DATA.classes[id]?.name).filter(Boolean)).toContain('Paladin')
  })
})

describe('Path of Radiance level projection', () => {
  it("adds Serenes Forest's promotion gains (Ranger to Lord: HP +4, Str +3, Mag +2, Skl +2, Spd +2, Def +3, Res +2)", () => {
    const ike = unitByName.get('Ike')!
    const stages = project(FE9_DATA, ike, { promoteAt: 1, targetLevel: 1 })
    const before = stages[0].stats
    const after = stages[stages.length - 1].stats
    expect(TELLIUS_STATS.map((s) => after[s] - before[s])).toEqual([4, 3, 2, 2, 2, 0, 3, 2])
    expect(stages[stages.length - 1].mov).toBe(7)
  })

  it('holds stats at the class caps', () => {
    const ike = unitByName.get('Ike')!
    const final = project(FE9_DATA, ike, { promoteAt: 20, targetLevel: 20 }).at(-1)!
    for (const s of TELLIUS_STATS) expect(final.stats[s]).toBeLessThanOrEqual(final.caps[s])
  })
})

describe("Path of Radiance, the audit's marks (2026-12-05)", () => {
  it("gives each laguz its transformation gauge's start (PersonData +0x34) and the rules", () => {
    const gauge = (n: string) => unitByName.get(n)!.gauge
    expect([gauge('Lethe'), gauge('Ranulf'), gauge('Muarim'), gauge('Mordecai'), gauge('Tibarn')]).toEqual([16, 10, 5, 0, 16])
    expect(gauge('Ike')).toBeUndefined()
    expect(FE9_DATA.gaugeText).toMatch(/gains 4 a turn and 2 a battle/)
  })

  it('prices a level of bonus EXP as the program does (0x80037818, 0x8017d52c)', () => {
    const base = FE9_DATA.classes['JID_PRIEST']
    const promoted = FE9_DATA.classes['JID_BISHOP']
    expect(bexpCostFe9(base, 1, false, false)).toBe(85)
    expect(bexpCostFe9(promoted, 1, false, false)).toBe(148)
    expect(bexpCostFe9(promoted, 19, false, false)).toBe(444)
    // Blossom ×10/7, Paragon halved, each rounded down.
    expect(bexpCostFe9(base, 1, true, false)).toBe(121)
    expect(bexpCostFe9(base, 1, false, true)).toBe(42)
    expect(FE9_DATA.rules.bexpCost).toEqual({ paragon: 'SID_ELITE' })
  })

  it("keeps the skills locked to a unit (Janaff's Insight, Ulki's Vigilance: capacity 0) unremovable", () => {
    for (const id of ['SID_INSIGHT', 'SID_VIGILANCE']) if (FE9_DATA.skills[id]) expect(FE9_DATA.skills[id].removable).toBe(false)
  })
})
