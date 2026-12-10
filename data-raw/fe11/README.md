# Fire Emblem: Shadow Dragon (FE11): the unit data's formats

Read from the user's own cartridge image, `Fire Emblem - Shadow Dragon.nds` in `Documents\FE Games` (North American, YFEE).
`scripts/fe11_extract.py` copies `data/`, `dispos/`, `map/`, `script/`, `m/` (the English text) and `cpu/`, decompressed, plus the ARM9
program and its overlays, into `data-raw/fe11/rom/` (git-ignored, never committed). The readers (`nds_rom.py`, `fe11_extract.py`,
`fe11_data.py`, `fe11_cmb.py`) are the Armory's, copied; its `data-raw/fe11/README.md` has the containers, the script bytecode and the
maps. `scripts/build-fe11-units.py` writes `src/data/fe11/fe11Units.ts`.

## People: `data/database` Person, 80 bytes

+0 PID, +4 face (none for a generic), +8 a generic's army name, +0x0c-+0x13 their own bases (HP, Str, Mag, Skl, Spd, Lck, Def, Res;
signed, added to the class's), +0x14-+0x1b growths (signed: Lena's HP is -5), +0x1c-+0x21 weapon experience (sword, lance, axe, bow,
tome, staff), +0x24 flags (0x01 a woman). Their level and class are the record that places them in a chapter. Every unit's bases, growths
and weapon ranks match Serenes Forest's tables.

## Classes: Job, 92 bytes

+8-+0xf bases (signed), +0x10-+0x17 growths added to the person's (signed), +0x20-+0x27 caps, +0x29 Mov, +0x2c-+0x31 weapon experience
(added to the person's for the rank, where the class can use the weapon: Marth's 30 + the Lord's 1 = D), +0x38 a woman's class, +0x39
0x08 promoted, +0x3c the class it promotes from and +0x40 the one it promotes to (pointers to Job records: a Pegasus Knight to a
Dracoknight, and a Falcoknight names the Pegasus Knight as where it comes from), +0x34 the reclass set and tier (1 male A, 2 male B,
3 female, 4-6 their promoted classes, 0 none: the Lord, Thief, Ballistician, Freelancer, Manaketes, a man's Pegasus Knight, a woman's
Cavalier), +0x35 its column (signed: the class line, 0 Pegasus Knight / Dracoknight / Falcoknight to 11 Curate / Cleric / Bishop; -1
none). A growth below 0 counts as 0 (Serenes Forest's full growths, all 500 unit-and-class rows checked in the test).

## Joins (`scripts/fe11_joins.py`)

Each chapter's placements (`dispos/`, 80-byte records: +0 person, +2 class, +8 team, +9 level, +0x24 flags) and scripts:

- The opening (MapBegin, then Opening, played through) places the units joining at the start: your side's named people with flag 0x01
  (0x80 alone is a scene actor, 0x40 one who only visits: Nyna). The group 'mikata' is only the deployment slots.
- A talk handler (trigger 0x08) that hands a unit over (UnitTransfar) recruits it; every such talk counts (Wendell: Marth or Merric).
- A village (a `_ter` script's tile of kind 8) placing a group of your side. Only Marth visits a village: the Visit command (overlay
  00 0x21c112c) offers one only to a unit with attribute 0x02 (the test, arm9 0x203c810), which only Marth's placements carry
  (+0x0c); a house (kind 9) is anyone's, and the village handlers don't check the visitor.
- The Ending places units joining after the chapter (Cain and Jagen after Prologue II) or hands one over (Horace, Etzel, Ymir). One the
  same scene takes off again doesn't join (Elice in Prologue I's ending).
- The prologue is Normal's only: Chapter 1's opening places the starting army ('mikata1'-'mikata3') on the Hard modes, and Frey and
  Norne never join there. The Endgame's opening places Nagi if 24x was played, Gotoh if not.
- Prologue IV's ending places Norne (z02) only while 4 or fewer of your units are on the map, Marth included (ForceGetCount(0) < 5,
  counted before it clears the map). Its decoy fort (the `_ter` script's tile of kind 19, at (13, 1)), enabled the first player
  phase after Gordin joins, takes any unit but Marth that visits it off as dead (UnitRemoveEventDead; Marth is turned back): it has a
  farewell for Jagen, Cain, Abel and Frey (UnitCheckPID) and Gordin's for anyone else. Each of them says so (`decoy_checks`).
- The gaiden chapters' conditions (`gaiden`, as the Armory reads them): 6x, 12x, 17x and 20x open if Chapters 6, 12, 17 and 20 end
  with fewer than 16 of your units (ForceGetCountAllPlayerUnit: force 0, on the map, and 2, the rest of the army); 24x if Chapter
  24 ends with neither the Falchion (AllianceCheckItem: a unit's or the convoy's) nor Tiki in your army. Shown with each chapter.

Serenes Forest lists a unit joining at a chapter's end under the next chapter; the test allows for it.

## Reclassing (overlay 05, the battle preparations: `sally::JobS`)

- The list (0x2211058): every class whose +0x34 is the unit's current class's, over the whole Job table. A unit's set is so fixed by the
  class it joins in: a reclass stays within the code, and a promotion goes from 1-3 to 4-6.
- Of the female promoted set's two column-0 classes it offers the Dracoknight, or the Falcoknight instead to a unit with flag 0x20000000
  (tested at 0x203c810: the unit's runtime flags +0x98, the person's +0x24, the class's +0x38; no person or class has it). Only the
  promotion sets it, when promoting with the Elysian Whip: a promotion item (+0x11 kind 5) with +0x28 bit 0x04 names the Falcoknight as
  the target (on the map overlay 00 0x21ce594, at the preparations overlay 05 0x220eac0), and the promotion (arm9 0x203d840) sets the
  flag when it's given a target. It's never cleared (loading a save carries it over from an older bit, 0x203b4e8).
- Committing a reclass (0x22103ac) moves the class-limit count from the old column (+0x35) to the new, and sets the class (+0x44); the
  level and experience stay.

## Stats, level-ups and promotion (arm9)

- A stat (0x203c6c0): the person's base (+0x0c) + the class's base (+0x08) + what the unit has gained (unit +0x50), shown as 0 below 0,
  held at the class's cap (+0x20). Mov (0x203c77c): the class's + a bonus (unit +0x6d). So a class change swaps one class's bases for the
  other's, and a stat a lower cap holds back comes back in a class with a higher one.
- A level-up (0x203d6dc), each stat: the chance is the person's growth + the class's, plus a catch-up bonus of a tenth of how far the
  points gained (x100) are behind a running total of the growths (unit +0x58, adding each level the growth, never below 0, unless the
  stat is at its cap). 100 or more gives a point and the rest is rolled; nothing is added at the cap. A unit joins with no points gained
  and running totals of 0 (unit creation, 0x2039ff8: gained from the placement record's +0x1c-+0x23, 0 for every recruit; the totals
  zeroed; only foes the Hard modes level, records flagged 0x10 / 0x100, get them seeded). The planner works the averages out exactly
  (`src/gba/dynamicGrowth.ts`: each stat a distribution of [points, total] through every level-up and class change). Serenes Forest's
  "dynamic growth" page describes the same rule from play.
- The promotion (0x203d840): the class given, or the class's own (+0x40); Lv 1, experience 0.

## Found in the program by the second audit (2026-12-05)

- Reclassing and the preparations run only where the chapter deploys units (MapTbl +0xa, overlay 05 0x2205374): 0 for the prologue and
  Chapters 1-3, set from Chapter 4 on. A Master Seal (arm9 0x2038650-0x20386a8) needs a class with a promotion (+0x40) and Lv 10 or
  more; the Elysian Whip a female Pegasus Knight.
- Each chapter's class-line limits are MapTbl +0xc-+0x17, one byte per line in the order of Job +0x35 (`FE11_CLASS_LIMITS`, the Info
  tab): the preparations' reclass check (overlay 05 0x2210060) refuses a class whose line is at its limit.
- Minerva: Chapter 10's opening sets 'ミネルバ味方', which closes her talk; Maria's talk clears it (bmap010 handlers 3, 4 and 8). Jake:
  Chapter 11's opening closes Caeda's talk with him ('ジェイク味方'); the handler of tile (22, 17), a house any unit visits, opens it.
- The max level (arm9 0x2037fd8): 20 for a promoted class (Job +0x38 0x800) or one with a promotion (+0x40), else 30 (`maxLevel`).
- The replacement units (`PID_REP_*`, Person 60-77, no bases or growths): at a chapter with preparations, when the army is short of the
  deployment count, arm9 0x2021fd4-0x20220e0 makes them; the class picked at random weighted by each line's free places (0x2041d7c), the
  level from the army's average (0x2041928, a promoted unit counted +15), levelled with class growths alone (0x20421c4). Told on the Info
  tab, never units of the Roster (the user's call, 2026-12-05).
- Supports (hidden, one way): Person +0x28 holds five 8-byte slots (the partner, +4 the starting points, +5 / +6 / +7 the points C, B
  and A need; 59 people, 126 slots); in battle each partner of the unit's army within 3 tiles adds C Hit / Avoid +5, B +10 / +10, A +10 /
  +10 and Crit / Crit avoid +5 (overlay 00 0x21c72c4, 0x21c7854-0x21c78e0), several adding up. Points rise by 1 for each partner on the
  map at each new turn (overlay 00 0x21a93d0, arm9 0x203d874), up to A's: no 'never' value, so 35 is reachable (`FE11_SUPPORTS`).
- Palla, Catria and Est (Person +0x24 0x2000000): the Triangle Attack (overlay 00 0x21c7e9c), a trait in the Roster.

## Portraits and icons (`scripts/fe11_portraits.py`)

For the app's Bulk Upload only: the images are the user's, written to `data-raw/fe11/art/` (git-ignored) and never committed. The game
has no skills, so no icons.

- A person's face (Person +4, `FID_...`) is a record of `f/face.bin` (the database's container, 36 bytes a face): +8 the portrait's
  file in `f/`, +12 and +16 the small face's and its palette's in `sf/`, +20 the eyes' and mouth's places.
- The program loads `f/<+8>` (arm9 0x2007ca8) through its decompressor table (0x20ceaf8, by the first byte's top nibble): 0x10 is LZ10,
  and 0x40, which most portraits use, a code for runs of zeros (0x2004070: the output starts as zeros; a byte other than 0 is copied,
  and a 0 is followed by a count of zeros to leave, plus one: one byte, or 15 bits in two when the first's top bit is set).
- Decompressed: 0x200 bytes of palette (256 BGR555 colours, the first transparent), then 0x6400 of 8bpp 8x8 tiles. The first 256
  tiles are the portrait, four 64x64 blocks (each block's 64 tiles left to right, top to bottom) for its top left, top right, bottom
  left and bottom right: 128x128. The rest are the eyes' and mouths' frames drawn over it to blink and talk.

`python scripts/fe11_portraits.py` writes `<name>.png` (128x128, the native size) for each of the 59 units that join.
