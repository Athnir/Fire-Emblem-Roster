# Path of Radiance (FE9) game files: the units

Read from the user's own disc (NA, GFEE01), extracted with Dolphin (Properties > Filesystem > Extract Entire Disc). The files stay
on the user's PC (`scripts/fe9_files.py` has the default path; `FE9_FILES` overrides it) and are never committed; only data built
from them is. GameCube files are big-endian. The readers `fe9_files.py` and `fe9_cmb.py` are copied from the Armory, whose
`data-raw/fe9/README.md` covers the weapons, maps and scripts.

Generator: `scripts/build-fe9-units.py` (readers in `scripts/fe9_units.py`) writes `src/data/fe9/fe9Units.ts`.
`src/data/fe9/__tests__/fe9Units.test.ts` checks it against Serenes Forest's tables.

## FE8Data.bin's named tables

`FE8Data.bin` is pointer-relocated: header `size, data size, pointer count, name count`, the data at 0x20 (pointers are offsets
from there), then the pointer offsets, then `(data offset, name offset)` pairs naming 112 tables, then the names. Among them:
`PersonData`, `JobData`, `ItemData`, one `SID_*` table per skill, `RelianceData` (supports), `ChapterData`, `KiznaData` (not
decoded) and `DivineData` (not decoded).

### PersonData: a count, then 84-byte records

| Offset | |
| --- | --- |
| 0 | `PID_` |
| 4 | `MPID_` name label (`common.m`) |
| 0x0C | `FID_` portrait |
| 0x10 | `JID_` class |
| 0x14 | affinity: `telius`, `heaven`, `light`, `dark`, `water`, `wind`, `thunder`, `fire`; their names are `MDV_TELI` (Earth), `MDV_HV` (Heaven), `MDV_LIT`, `MDV_D`, `MDV_WAT`, `MDV_WD`, `MDV_TH`, `MDV_FI` in `common.m` |
| 0x18 | weapon ranks, a 9-letter string: sword, lance, axe, bow, fire, thunder, wind, staff, light (`-` none) |
| 0x1C-0x24 | up to three skills (`SID_`) |
| 0x30 | a person number (u16) |
| 0x32 | biorhythm phase (u16): 0 is rolled (0-365) each time the game boots (0x8001aff0) |
| 0x34 | non-zero on laguz only (5, 10, 16) |
| 0x35 | biorhythm period: 0 is 30, and every record's is 30 (0x8001b00c) |
| 0x36 | level |
| 0x37, 0x38 | Con and Wt, added to the class's (signed) |
| 0x39-0x40 | HP, Str, Mag, Skl, Spd, Lck, Def, Res, added to the class's bases (signed) |
| 0x41-0x48 | growth rates, same order |
| 0x49-0x50 | Fixed mode's starting growth points, same order (they match Serenes Forest's table for every unit) |

A unit's stats when they join are the class's bases plus their own; every playable unit matches Serenes Forest but Rhys, whose
creating record (Ch.2's bmap03_mikata_c, every difficulty's copy) has the auto-level bit (flag byte 98, bit 0) with Lv 1 under his
own 4: the loader (0x8003eae8) keeps the higher level and, for the bit, adds to each stat Lv × the class's growth (JobData +0x54) ×
a random 90-109% / 100, rounded down (0x8003d70c). So he joins with HP 21 or 22, Mag 9 or 10, Skl 7 or 8, Spd 5, Lck 7 or 8 and Res
14 (`AUTO_LEVELED`; Serenes Forest's 22/0/10/8/5/8/0/14 is one roll), shown as the average. Personal growths are the whole growth
rate (they match Serenes Forest's for every unit). A laguz's transformation gauge as it's made is PersonData +0x34 (0x8003c1b4): the
Roster shows it with the gauge's rules (0-20; +4 a turn and +2 a battle untransformed, −3 and −1 transformed: 0x8003bf5c,
0x8003c038).

### JobData: a count, then 100-byte records

| Offset | |
| --- | --- |
| 0 | `JID_` |
| 4 | `MJID_` name label |
| 0x0C | the class it promotes to (a base class), comes from (a promoted class), or transforms to (laguz) |
| 0x14 | weapon ranks (the 9-letter string; `*` is a type picked at promotion: the Paladins' second weapon, the Sages' staff or knife) |
| 0x18-0x24 | class skills (`SID_HIGHER` marks a promoted class, `SID_LYCANTHROPE` a transformed laguz) |
| 0x2C-0x34 | attributes (`human`, `alize` = laguz, `mage`, `fly`, `armor`, `knight`, `beast`, `bird`, `dragon`) |
| 0x3C, 0x3D, 0x3E | Con, Wt, Mov |
| 0x40 | skill capacity |
| 0x42 | movement type |
| 0x44-0x4B | base stats |
| 0x4C-0x53 | caps |
| 0x54-0x5B | growth rates, used for generic units (Serenes Forest's class growth rates) |
| 0x5C-0x63 | small signed values (±5): by Serenes Forest's Fixed mode formula, what defeating this class adds to the growth rate when growth points are counted; the app's projection doesn't count them |

Promotion adds the promoted class's bases minus the base class's, and the Con, Mov and capacity differences (they match Serenes
Forest's promotion gains). In the program (`sys/main.dol`, read with `scripts/gc_dol.py`): a unit stores only what it has gained,
and each stat is class base + personal base + gains, held at the class's cap (0x8003b490; Luck is personal + gains, held at 40).
Promoting (0x8003d2c4) switches the class, so the bases change; level goes to 1, HP fills, weapon ranks rise to at least the new
class's, and Fixed mode's growth points are halved, rounding down (0x8003d464). A unit promotes on its own at Lv 20 plus 100 EXP
(0x8003d13c). The Master Seal (0x8003d538) needs Lv 10, and refuses a class with `SID_HIGHER` (promoted, and every laguz),
`SID_ANIMALIZE` or `SID_EVENTCC`. `SID_EVENTCC` marks the Ranger and the Thief, which only the story promotes: Ike in Ch.18's
`Opening0` (C19) and Volke at Ch.19's end (C20, if you pick "Hire." when he asks). Sothe never promotes. The generator finds the
story's promotions by their `UnitClassChange` calls (`story_promotions()`).

Loading a class (0x8001a958) gives it Shove (`SID_TACKLE`) unless it has Canto (`SID_TWICE`): every foot and laguz class shoves,
the mounted and flying ones don't. The app lists Shove among those classes' skills.

Laguz: transforming (0x8003bbd4) switches the unit to the class's other form (`+0x0C`), so the transformed class's bases and caps
apply, and Con, Wt and Mov follow the form. Nothing is doubled (that's Radiant Dawn). Laguz classes have `SID_HIGHER`, so they stop
at Lv 20 and count as level + 20 for EXP.

### Skills: one `SID_` table each, 40 bytes

0 `SID_`, 8 `MSID_` name label, 0x0C and 0x10 help labels (`Mess_Help_skill_*`), 0x14 an effect id, 0x18 index, 0x19 icon,
0x1A capacity, 0x1B the number of items at the list 0x20 points to, 0x1C the number of `JID_` or `PID_` strings at the list 0x24
points to. The learn check (0x801058c4) wants an icon, every item of the first list in the convoy or held by a unit (each skill's
own scroll, or `IID_ESOTERIC`, the Occult scroll, for a mastery skill), and, if the second list has any, the unit or its class in
it (the mastery skills' classes, Sothe's Blossom). Smite (index 0x45) also needs Shove (0x44).

Carrying skills: capacity used is every skill but the class's own, a unit's own included (0x8017c3c8); the learn screen
(0x801be92c) refuses a unit with five skills besides the class's. A skill can be removed (0x8017bc94) if it has an icon and a
capacity and isn't the class's; it's gone for good. Blossom (`SID_FRAC90`, Sothe's): a failed growth roll is rolled again
(0x80034130), Fixed mode turns 90 points into a stat (0x80034ba8), and EXP is cut to 7/10 (0x8003d094).

Skill scrolls are items named like the skill (`SID_AMBUSH` -> `IID_AMBUSH`, "Vantage"). Some have no name (Paragon, Celerity,
Tempest, Serenity, Daunt, Canto, Blossom, Reinforce, Insight, Vigilance): the app takes those as never handed out, so only those
who start with the skill have it. Unconfirmed in-game.

### RelianceData: supports

A count (41 people), then for each: `PID_`, a partner count, and 8-byte entries (partner `PID_`, then three bytes C, B, A). An
entry whose partner pointer is 0 is empty and skipped. Every pair appears under both people, 68 pairs in all.

The three bytes are totals: Serenes Forest's chapters together are C, B - 1 and A - 2 for all 136 entries, because viewing a
conversation adds a point to both units (0x8017fc70). A pair gains a point for each chapter they start deployed together
(0x80015234, from each map's opening), none while a conversation is waiting, and none in Ch.27-2. A conversation is offered when
the points equal C, B or A and both units have fewer than five support levels (C counts 1, B 2, A 3; 0x80036b20).

## Who joins, and when (`Scripts/Cnn.cmb`, `zmap/bmapNN/dispos.cmp`, `zmap/always/dispos.cmp`)

Chapter file `Cnn` is the chapter before it in the game's numbering (01 the Prologue, 29 Ch.27-2, 31 the Endgame); `MCTnn` in
`common.m` is its title. A unit joins in the first chapter where the script:

- calls `Join(group)` on a group from `zmap/always/dispos.cmp` (a placement file outside any map). In a base handler (trigger kind
  14, an Info conversation) that's a join at the base: Sothe (`always_saza`), Calill (`always_kariru`), Largo (`always_rarugo`). In
  a chapter's `Opening0`, at its start: Lethe and Mordecai (Ch.10), Tormod and Muarim (`always_c16`, Ch.16). The `always_dbg_*`
  groups are the debug starts' and `always_T_03`...`always_T_15` the bonus units (Oliver, Shiharam, Petrine, Bryce, Ashnard),
  which the app lists on its trial step (below);
- calls `UnitTransferToForceByPID(pid, 0)`. In a talk handler (trigger kind 8, whose first two arguments are the two speakers'
  PIDs), or a function only talks call, it's a talk recruit, with whoever speaks with them in the talks whose code (or a
  handler they call, opcode 0x37) hands them over (`talk_handovers`): Ch.11's four talks with Zihark each call handler 30, and
  Ch.13's Astrid-to-Gatrie talk (37) recruits Gatrie, not her, so only Ike recruits Astrid (talk 36);
- sets down a group with a side-0 unit that isn't a deployment template (not `mikata`/`mik...`) or a cutscene (`event`): Ranulf's
  `bmap24_m01_c`, Bastian's and Lucia's `bmap25_m01_c` (a turn-2 handler), the Endgame royals' turn-3 groups;
- sets down a `mikata` group with `InstantDisposFirst`: how the first chapters bring in their new units.

The other `mikata` groups are deployment templates. They can list units before they join (Ranulf in Ch.21's `bmap22_mikata_c`;
its Normal copy has Calill in his slot), so they count only for a unit nothing else joins (Geoffrey, Ch.25). Every join matches
Serenes Forest's recruitment page (Kieran, Brom and Nephenee are freed during Ch.10, which Serenes counts as Ch.11).

Conditions the scripts put on joins (`CONDITIONS` in the generator):

- **Marcia (Ch.9, C10):** Ike's talk with her in Ch.3 (C04 talk 17) sends her off the map and sets `G_Ｍａｐ４マーシャ会話`; her
  death (handler 18) sets `G_マーシャ死亡`. C10's turn-4 handler (23, player phase) places her green (`SEQ_TALKMOVE_TO_IKE`) only
  with the first flag and not the second, and talk 28 hands her over.
- **Jill (Ch.12, C13):** Ch.11's end (C12 handler 53) sets `G_ジル仲間条件` only if `UnitCheckExistsByPID(PID_JILL)`: she's a foe
  there who arrives on turn 5. C13's turn-2 handler (13, ally phase) needs the flag; she flies to Ike and talk 14 hands her over.
- **Stefan (Ch.15, C16):** a one-tile area (handler 4) sets `ソーンバルケ登場トリガ`, and the after-every-action handler 23 asks
  `MindGetMe()`: Lethe or Mordecai, and he joins (`bmap16_m01_c`, `UnitTransferToForceByPID`); anyone else gets his Vague Katti
  (`MindGetItem('IID_WATOU')`) and he walks off the map for good.
- **Nasir or Ena (Ch.28, C30):** `RestoreSallyDisposition` and `Opening1` add `bmap30_m02_c` (Nasir) when the flag
  `G_漆黒の騎士倒した` is set, `bmap30_m01_c` (Ena) otherwise. Ch.27-2 (C29) ends three ways: handler 12 sets the flag when the
  Black Knight is defeated and ends the chapter; the exit tiles (handlers 1-3, calling 0) end it when Ike leaves by them, or the
  unit carrying him; handler 13, turn 5's ally phase, ends it. Only the first sets the flag. C30's and C31's `Opening0` set it
  only on the debug starts (when `DBG_最初からやってる`, set by the Prologue, is unset).
- **Tibarn, Naesala or Giffca (Endgame, C31):** `BMSetValue(0, DialogGetRes())` after a four-way question: Tibarn 0, Naesala 1,
  Giffca 2, "Don't call." 3 (none). A turn-3 handler places `bmap31_m_tibarn_c`, `_m_naesala_c` or `_m_giffca_c` by the answer.
  On Easy and Normal (the script's `Normal()`) it's asked on turn 2 (handler 18); on Hard, after Ashnard's first defeat (51, 22, 23).

The Roster lets you pick both (`FE9_CHOICES`), and the other options' units drop out of every tab's lists.

When units leave and come back (`AWAY`, shown in the Roster, blank under the spoiler block):

- **Gatrie and Shinon:** Ch.8's `Opening0` (C09 handler 12) sends each one's items to the convoy (`UnitPutToWarehouse`, all eight
  slots: main.dol 0x800bbfd0), if alive, then moves both to team 7 (`UnitTransferToForceByPID(pid, 7)`); C07's and C14's own
  transfers to 7 are inside the debug starts' branch. Ch.13's `FinalDisposition` (C14 handler 18) places Gatrie green and gives
  him a Steel Lance and a Vulnerary, having no weapon; talk 37 (Astrid to Gatrie) hands him over, and the end (handler 54) sends
  the green units off. Ch.18's `FinalDisposition` (C19 handler 14) places Shinon as a foe with a Brave Bow (set to drop) and a
  Vulnerary; the end (handler 49) hands him over only if Rolf's talk (22) set `シノン会話ヨファ` and his death event (38) set
  `シノンを倒したのがアイク` (Ike beat him), and takes the Brave Bow back.
- **Jill (Ch.20, C21):** talks 26 and 27 (with Shiharam, either way round) send her to army 1 unless she has an A support with
  Mist or Lethe (`PersonGetYellLevel` 3). `Opening1` (handler 22) sets the talks' flag under `Normal()`, true on Easy too, when
  she has neither, so only on Hard can the talk take her; no later script brings her back.

## Bands (ItemData)

ItemData records are 96 bytes (the Armory's README has the weapon fields). Bytes 85-92 are signed growth changes, HP, Str,
Mag, Skl, Spd, Lck, Def, Res, which the item gives while equipped. The accessories (type `acc`) with any are the eleven bands
and the Knight Ward (Spd +30); they match Serenes Forest's accessories page. The Knight Ward's rule flag `eqD` limits it to
classes with the skill `SID_EQ_D` (Soldiers, Halberdiers, Knights, Generals, the horseback knights and Paladins). Weapons have
values there too (the Iron Sword's Str -5, Skl +5, Spd +5, Res -5...): Serenes Forest's Fixed mode formula counts them as
the weapon's alteration. Only the first equipped accessory counts, in both modes and for bonus EXP (Random 0x800341a0, Fixed
0x80035a98); a weapon's values count in Fixed mode only. The Unit Planner counts the bands and leaves weapons out.

## Fixed mode

From a second playthrough the game offers Fixed mode (bit 0x80 of 0x803307a7). Each award of EXP adds, per stat, (growth rate +
the class fought's change at JobData +0x5C + the weapon's + the first equipped accessory's) × EXP / 100, rounded half up, held
between 0 and 255 (0x800351fc, 0x80034ff0). The level-up (0x80034ba8) turns 100 points into +1, twice at most (90 with Blossom);
a stat at its cap still spends its points. Promotion halves them. Each unit starts with its own points (PersonData 0x49-0x50).
The Unit Planner counts a level as one award of 100 EXP with the band worn: close, not exact (the user's choice, 2026-11-02).

Random mode (0x80034130): each stat rolls the unit's growth plus the accessory's; a sure point per 100 (two at 200); gains cut at
the caps after all eight are rolled; a level that gains nothing stays empty. No class growth, nothing by difficulty. Bonus EXP
levels a unit up exactly as battle does (0x801bccc4).

## The trial maps' units

`zmap/always/dispos.cmp` also holds `always_T_03`, `_05`, `_07`, `_10` and `_15`: Oliver (Bishop, Lv 2), Shiharam (Wyvern Lord,
Lv 10), Petrine (Paladin, Lv 18), Bryce (General, Lv 20) and Ashnard (King Daein, Lv 20). Serenes Forest: they join the trial
maps once the game has been cleared that many times from beginning to end. Their stats are their records' (the audit, 2026-12-05):
the class's bases + their own + the record's stat bonuses (dispos bytes 67-74, added by 0x8003708c at 0x8003ed5c), no auto-level
bit (0x48 / 0x4C), which match Serenes Forest's boss tables (`TRIAL_STATS_CHECK`). startup.cmb's last handler, TrialAddUnit (which
`fe9_cmb.py` cut at the handler table until then), joins each group once the round (SysGetRound) is at least 4, 6, 8, 11 and 16, so
each group's number is the clears before it; that the round counts clears isn't traced.

What opens each trial map is the program's, worded as the Armory words it, on the Roster's trial step: clearing the Endgame (the
chapter byte reaching 32, 0x8002e3a4) calls 0x801e3400, which sets bits of the trial word by difficulty (Easy 0x1, Normal 0x1 and
0x2, Hard 0x1, 0x2 and 0x4); a Game Boy Advance link (0x801f5544) sets 0x10 for The Blazing Blade and 0x20 for The Sacred Stones
(0x08 for The Binding Blade opens nothing); the trial menu (0x801f7880) opens Trial 1 on 0x1, 2 on 0x2, 3 on 0x4, 4 on 0x10 or
0x20, 5 on 0x10 and 6 on 0x20.

## Portraits and icons (`Face/`, `window/icon.tpl`; `scripts/tellius_art.py`)

`python scripts/tellius_art.py fe9` writes every unit's portrait (`art/<name>.png`, 256x256) and every skill's icon
(`art/skills/<name>.png`, 32x32) for the app's Bulk Upload, and a labelled `contact_sheet.png` to check them by eye (all
git-ignored). The names are the app's (`artId`), read from the generated `src/data/fe9/fe9Units.ts`. `scripts/gc_texture.py`
decodes the GameCube textures (TPL: magic 0x0020AF30, then (image header, palette header) offset pairs; the formats' 4x4/8x4/8x8
tiles, CMPR, and the palettes).

- `Face/facedata.bin` (pointer-relocated like `FE8Data.bin`): a count and a pointer to 32-byte records, `FID_`, `MPID_`, the
  file, then 16-bit numbers: eye 1 x, y; eye 2 x, y; mouth x, y (-1 when the face has none: Oscar's eyes); the rest not
  decoded. PersonData +0x0C is the unit's `FID_` (a laguz's is the untransformed face). `FID_L_<name>` records name the
  conversation portraits (`L_<name>.cms`, 232x296 or 336x336, the same scale).
- `Face/<name>.cms`: LZ10, then a TPL of C8 (8-bit paletted, RGB5A3 palette) textures: the status screen's 192x128 bust, six
  mouth frames (open, half, closed, then the same again), three frames per eye (open, half, closed; when both eyes share one
  position the frames cover both and the two sets are the same), and the 64x64 face for the map and lists. The bust has
  transparent holes where the frames go; each frame's top-left is the record's x, y.
- A portrait is the bust with both eyes open and the mouth closed (the third mouth frame), cut to a 128x128 square (its full
  height, centred on the eyes and mouth) and scaled up 2x with Lanczos.
- `window/icon.tpl`: two C8 textures; the second (1024x96) holds the skill icons, 32x32 in rows of 32. A skill's icon byte
  (+0x19) is its place plus one; 0 is none. Shove (`SID_TACKLE`) has none, so the app's Shove icon has no file.

## Biorhythm (`scripts/tellius_biorhythm.py`)

value = sin(2π x / period), x = 7 × the chapter's file number + 236161 + battles // 10 − phase (0x801660c4; 0x801660a8 ignores the
map's turn). The battle set-up (0x801a5268) adds 1 to both units' counts. The value against −0.8, −0.4, 0.4, 0.8 (0x8036a8c8) picks a row
of the 5×5 table at 0x80277888 (Str/Mag, Def/Res, Hit, Avoid, Crit): only Hit and Avoid move, +5 in Best and Good, −5 in Bad and Worst.
Tempest (SID_TEMPER) doubles, then Serenity (SID_CALM) halves toward zero (0x80165fbc, 0x8016600c). Only Ike, Boyd, Titania, Oscar,
Shinon, Gatrie, Soren, Mia, Mist and Rolf (and Greil and Zawana) have a phase of their own; the rest are rolled at boot and never saved.
