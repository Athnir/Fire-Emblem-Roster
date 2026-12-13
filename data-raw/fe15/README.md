# Fire Emblem Echoes: Shadows of Valentia (FE15): the unit data's formats

Read from the user's own cartridge image, `Fire Emblem Echoes Shadows of Valentia.3ds` in `Documents\FE Games` (title CTR-P-AJJE,
decrypted: its NCCH has the NoCrypto flag; `FE15_ROM` overrides the path). `scripts/fe15_extract.py` copies `Data/`, `Scripts/`, the
North American English text (`m/@NOA_EN`) and the program into `data-raw/fe15/romfs/` (git-ignored, never committed);
`scripts/build-fe15-units.py` writes `src/data/fe15/fe15Units.ts`. The tables are Awakening's binary format (`scripts/fe13_bin.py`),
one table per file; English names are `m/@NOA_EN/Name.bin` (MPID) and `Job.bin` (MJID).

## People: `Data/Person.bin`, 168 bytes per PID

+0 PID, +4 the name label, +8 the class (JID), +24 the army (BID_アルム軍 Alm's, BID_セリカ軍 Celica's), +29 the level, +52-+58
bases (HP, Atk, Skl, Spd, Lck, Def, Res; absolute), +60-+66 their own maximums (the same stats: Shadows of Valentia keeps maximums
per character, not per class), +68-+74 growths. Everything matches Serenes Forest's tables for every unit. Also read: +30 (`成長`) 1 for
every unit, which makes the level-up add the class's growth modifiers (below); +32 (`疲労耐性`, f32) the fatigue tolerance: a fatigued
unit's max HP falls in proportion to its fatigue, to that share of it once its fatigue equals its max HP (`0x1582e0`, the limit
`0x44f6f4`: params.bin's `疲労最大率` 1.0, `疲労対象` 0, HP); スキル1-8 their own skills (Triangle Attack, a combat art of Palla's, Catria's
and Est's: Skill.bin's numbers; Rigelian and Zofian Royal, which the equip check reads for the lords' weapons, `0x44fe64`; Protagonist,
the defeat check, `0x44f2fc`; Living Lost on ten of the story's units, not traced, so not shown); and the `好物` table (`FID_<person>`): a
liking 0 to 3 for each kind of provision (Item.bin's `好み属性`), the fatigue it recovers times params.bin's `疲労回復率` (0.5, 1, 1.5, 3:
`0x44d9dc`). The Roster card shows the tolerance and what each loves, likes and dislikes (the 7-Eleven quest's food aside).

## Classes: `Data/Job.bin`, 160 bytes per JID

+4 the name label, +34 (u16, `武器`) the weapons it can use (a bit per item kind: 2 sword, 4 lance, 8 axe, 16 bow, 32 black magic, 64
white magic, 128 monster weapons; the equip check 0x44fe64, `scripts/class_weapons.py`), +36-+43 bases (HP, Atk, Skl, Spd, Lck, Def, Res, Mov), +60-+66 (`成長#2`, signed) the growth
it adds to the unit's (the level-up, `0x356b48`, held 0 to 255), +88 the class it changes from (the class tree: a Villager branches into
five classes for men, four for women), スキル1-8 its skills (the Unit Planner's "Class skills"; the Dread Fighter's unnamed `SID_呪い低減`
halves a Hex's chance, `0x335f84`). The class changes are the `ＣＣ` table's (`CC_<class>`, 20-byte rows: +0 the class, +4 the level, +8 a
variable, +12 an item): a Mila statue offers a row whose level is set and no higher than the unit's, whose variable is set (`0x457b4c`)
and whose item is held (`0x457b98`). So the Dread Fighter goes back to a Villager at Lv 10; Alm's Fighter becomes a Hero at any level
once `G_アルム転職許可` is set (the Sage's Hamlet's `賢者の家_ハルク会話初回`, Celica's army's first talk with Halcyon in Act 4); Celica's
Priestess has a row of level 0, which no statue offers, and becomes a Princess in the Temple of Mila's scene (`ミラの間_イルマイベント`,
Act 3). The rows needing the Pitchfork (`IID_村人のフォーク`, every other final class back to a Villager at 1) are DLC, not in the
cartridge's Item.bin: left out. The class change itself (`0x353d90`): Lv 1 and no EXP, HP to Def lifted to the new class's bases where
lower, max HP +1 when none is (`0x353ed8`); Res isn't touched, and Mov is the class's. A class's Res in the app's bases is what it adds
to the unit's own: the Dread Fighter's Resistance +5, which the stat getter adds in code (`0x44f7bc`); Job.bin's own Res bases are no
floor for anything and aren't kept. A level-up where nothing grows is rolled again, up to four tries in all (`0x356c78`-`0x356d98`): the
averages don't count it and say so (the user's call, 2026-12-13).

## Supports: `Data/Reliance.bin`

Four tables, read by `read_supports` in the generator:

- 支援効果: per character (SUPID_), a count and a list of 20-byte entries, [partner PID][16 bytes]: what that character gets from the
  partner in reach, four signed bytes (Hit, Crit, Avoid, Crit avoid) for each of no rank, C, B and A. A pair with only the first four
  set has a fixed bonus from the start and no conversations (Alm and Gray). Bytes can be negative: Faye gets Avoid -5/-10/-15 from Alm.
- 支援関係: a 40-byte row per PID, [PID][a byte per character in the same row order]; the lower half holds each pair once: the points
  pattern of a pair with conversations (0 none).
- 必要経験値: the patterns (REXID_), C, B and A's points: 1 is 20/45/90, 2 is 15/35/60, 3 is 10/25/45.
- 支援会話条件: per character (RCID_), a count and 8-byte entries, [partner PID][the act C, B and A open in][0]. A pair with
  conversations but no entry opens from Act 1.

All of it matches Serenes Forest's support-bonus page but three values (the test lists them): Celica and Conrad's ranks open in Act 4
here (Serenes Forest: 3; Conrad joins in Act 4), and Tatiana's B with Zeke gives Avoid +7 (Serenes Forest: +5).

How the bonuses apply is the program's (0x3111b0, run for each side of the battle calculation 0x2ee950: the forecast and the fight,
attacking or defending; read in the Armory, its `scripts/build-fe15-supports.py`, which checks the instructions): a partner counts while
it stands 1 to 3 tiles, counted in steps (|dx| + |dy|), from the tile the unit fights from, and is in the unit's own army (foes' pairs
too); its row is the pair's current rank's alone (each already the whole bonus at that rank, so ranks don't stack); and every partner in
reach adds its row, with no cap, the forecast showing the four that give the most.

## Spells (the Spells tab)

Read with `scripts/fe15_bin.py` (copied from the Armory's): Echoes' tables describe themselves, so each field is read by its name.

- **The lists**: each person (Person.bin) names two 習得魔法 records, 習得魔法系 (+116, the black magic list) and 習得神聖系 (+120, the
  white magic list); each record is six entries of [the spell (IID_), s16 rank, u16 level]. Most people share the generic lists; the
  units who can reach a casting class have their own (MSID_<name>).
- **Which list** (Job.bin): a class's 魔法成長 (+23) picks it, 1 the black magic list (Mage, Sage, Priestess, Celica's Priestess and
  Princess), 2 the white (Cleric, Saint), 0 none; its ランク (+20) is 0 for a first class, 1 a promoted one.
- **What a unit knows** (code.bin `0x1a9d0c`, worked out from the class each time): every entry of the class's list whose level is at
  most `0x450ec8`'s level, and of rank 1 only in a promoted class (`0x4487cc`). `0x450ec8`: the unit's level (+0xe1), plus for a rank-0
  entry the levels it carries (+0xee). A class change (`0x353e8c`, `0x356114`) sets the carried levels to the larger of what they were
  and the level it was made at less 1, at most 20, but only when the class left has a spell list and is of the first tier (`0x353da4`-
  `0x353db8`, the unit setup `0x356034` the same); a new unit starts at 0 (`0x356774`). So only leaving a Mage, a Cleric or Celica's
  Priestess carries: a Villager made a Mage carries nothing.
- **The spells** (Item.bin, 種類 5 black magic, 6 white): 威力 Mt (a healing spell's heal: 効果 2 or 3), 命中 Hit, 必殺 Crit, 内射程 and
  外射程 the range (255: set by a skill, SID_魔力射程 Atk, SID_半魔力射程 Atk/2, SID_四半魔力射程 Atk/4), 消費HP the HP it costs, ヘルプ the
  help text. The three Invokes, all named "Invoke", summon different classes (召喚, a person): the tab names each by its class.
  Nosferatu's two hidden skills, SID_神殺し_非表示 and SID_眼光封じ, have no English text; Serenes Forest gives what they do (it can
  KO a god, and Oculus doesn't stop it).
- **Who**: the classes a unit can reach through the class tree, and a male one through a Dread Fighter's change back to Villager
  (Job.bin's ＣＣ table: each class's class changes with the level they need, CC_魔戦士男 Villager at 10, CC_村人男 its five at 3; the
  other final classes list a Villager too, at 1, with the Pitchfork, the DLC's, left out). 19 units.

Every spell's HP cost, Mt, range and Hit matches Serenes Forest's black and white magic pages
(`src/data/fe15/__tests__/fe15Spells.test.ts`).

## Joins (`scripts/fe15_joins.py`)

From the event sheets (`Data/Event/<location>.bin`, one per place, in Awakening's container) and the map scripts (`Scripts/*.cmb`, Fates'
bytecode, `scripts/fates_cmb.py`):

- A sheet is sections (DAT_ labels: 共通 shared, 1章-5章 an act's) of 44-byte rows: [sequence (where one starts), command, condition 1,
  comparison (1 ==, 2 !=, 4 >=), condition 2, arguments 1-6]. A unit joins by `仲間入り` (join the party; the people in arguments 1, 4
  and 5). The `アドベンチャーをスキップ` sequences (skipping the adventure parts) repeat the joins and are left out.
- Back from the join: sequences are entered by `サブルーチン呼び出し`, `ジャンプ`, `はい選択` / `いいえ選択` (a yes/no answer) and
  `イベントジャンプ`, or by talking to a portrait a spot adds (`立ち絵追加`: argument 1 the sequence, argument 4 the person). A talk to
  the person before any scene jump makes the join a talk (most are a talk then a yes/no); an act's closing event (`...エンディング`) an
  ending; otherwise a scene on arrival (Lukas, Gray and Tobin; Mae and Boey; Clive).
- The act: an act section on the way, a chapter condition (`*章` == or >= N), or the act the game's own variable names carry
  (`G_<location><N>_...`), the earliest; with none on the way, the act the location's variables carry. The place: the location's name
  (`m/@NOA_EN/Name.bin`, MID_<location>), and the room: back from the join to a sequence the sheet adds as a place to go
  (`移動先追加`), named `MID_拠点_<location>_<room>` (Deen and Sonya in Grieth's Citadel Interior's War Room, not its prison; Est in its
  Dungeon 1). The army: the person's (Person.bin +24); Ram Village's talks with Faye and Kliff also have a Celica's-army branch,
  opened from Act 4.
- Conrad joins in Dolth Keep's map script (its winning handler calls `ev::JoinUnit('PID_コンラート')`); the only script join.
- Alm joins as the Prologue ends and Celica as Act 1 ends (each in that part's closing event): each is listed from the next act's start.

Every act matches Serenes Forest's recruitment page, and so does the way but Clair's (there "automatically"; the file's cell scene is a
talk with a choice). What a join waits on (`scripts/fe15_recruitment.py`, CONDITIONS) cites the sheet's variables on its way where they
settle it (the builder checks each is there): a death in the battle (`G_ドゼーの砦3_マチルダ死亡`, `G_水門3_デューテ死亡`, which Luthier's
join waits on too, `G_海賊の砦2_バルボ死亡`, `G_リゲル平野4_ジーク死亡`, which Tatiana's waits on: Serenes Forest's "before defeating a
single enemy in Rigel Plains" isn't in her sheet), Zeke's turn on Rigel Plains (`G_リゲル平野4_ジークイベント`), the Wharf's event before
Saber's (`G_ノーヴァの港2_桟橋イベント`), Clive's scene before Python's (`G_解放軍のアジト1_強制会話_アジト奥`), and the desert taken
(`G_ギースの砦内部3_ソニアかディーン`, set when a desert's boss falls: `Scripts/砂漠の北.cmb` 2, Sonya; `砂漠の南` 1, Deen), which the
Roster asks as a story choice (`desert`); Palla's and Catria's harbor entrance (`出入り口_３姉妹生存チェック` sets `3姉妹生存チェック` once
either died at Zofia Coast, `G_ソフィアの海岸3_パオラ死亡`, `G_ソフィアの海岸3_カチュア死亡`, and shows both only while it's 0); Atlas's
house (`アトラス表示`: his portrait while `ギースの砦クリア済み` isn't 1, and after only once his first talk set `G_山の村3_アトラス会話`).
Kliff's and Faye's Ram Village sheet lets Celica's army recruit them too, from the first act on the join's ways her army reaches (Act 2:
`村の出入り口_フェード前2章以降`). The rest are Serenes Forest's words, credited so. Whether Atlas or Palla leaves the army on the Valley
Approach (`Scripts/GMAP.cmb`'s world map handler 12 checks Est's and Atlas's talks) isn't read: set aside for the user's look in the game.
The DLC's Cipher Legends units aren't in the user's dump.

## Portraits and icons (`scripts/fe15_portraits.py`)

For the app's Bulk Upload only: read from the cartridge image directly (the face files aren't copied into `romfs/`), written to
`data-raw/fe15/art/` (git-ignored) and never committed. No skill icons are written.

- A person's face is Person.bin +12 (`FID_<name>`). `face/FaceData.bin` (88 bytes a record) has one per use: `FSID_BU_<name>` is the
  bust-up (the program builds `FSID_BU_%s`, and `FSID_BU_%s%s` for a variant: `上級`, Alm's and Celica's once promoted, and `下画面`,
  the lower screen's); its +12 names the archive, `face/face/<+12>.arc` (`player/アルム_bu`).
- The archive is Awakening's container: its Info table has [name, index, size, offset] per expression, offsets counted from the Data
  label; each is an LZ11 BCH (`通常.bch.lz` the normal one).
- The BCH has one texture. Its GPU commands set texture unit 0's size (register 0x82, width << 16 | height), its address in the data
  section (0x85) and its format (0x8e: 13, ETC1A4): 256x256, decoded by `scripts/ctr_texture.py` (`scripts/ctr_formats.py` takes the
  other formats).

`python scripts/fe15_portraits.py` writes `<name>.png` for each of the 34 units, as they join (Alm and Celica unpromoted).
The texture is the figure down to the waist; the file is cut to the head and shoulders (a 136-pixel square from just above the
head, centred on it, scaled to 256), as the app's square portrait boxes show the other games'. `--full` keeps the whole texture.
