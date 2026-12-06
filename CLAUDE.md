# Fire Emblem Roster: the ruleset

The unit half of a pair of apps. Its partner, the Fire Emblem Armory (`../Fates Armory`), covers weapons, forging, shops, maps,
true hit and what supports give. This app covers the units. The rules below were settled with the user. When the user settles a
new rule, add it here.

## Scope

- **Unit data only.** Who joins and when, bases, growths, caps, class sets and promotions, skills, affinities, who supports whom,
  marriages and children, and unit builds. Weapon, shop, map and battle-formula data belongs in the Armory.
- **Pair-up is the one thing in both apps** (user, 2026-11-02): the Armory shows what a class gives on its own; the Roster puts it in
  full builds, with the partner and their stats, as the Fates tab does.
- **The Armory is a separate repo, worked on in its own session. Never edit it from here.** Reading it for reference is fine. If
  one of its readers (`scripts/*_rom.py`, `fe13_*.py` and the rest) is needed, copy it into this repo's `scripts/`.
- **One game picker; every tool for that game sits in the same tabs.** No extra menus or tool-picker steps. A game with nothing
  like a tool (no marriages, no skills) has no tab for it.
- **The picker lists the games in the series' order, by number** (user, 2026-11-04): "14. Fates", each by its own name without
  "Fire Emblem" (user, 2026-11-26, as the Armory's: "Genealogy of the Holy War", "The Binding Blade", "Shadows of Valentia", never
  "Echoes"), and each mainline game the app doesn't have (Fortune's Weave) in its place, grayed out.
- **Every game gets a Bulk Viewer** (user, 2026-11-02): at least the Team Viewer, with saved sets of plans; a game with a second
  generation adds the Parent Checker. It shows only the units with a plan (or in the set shown), never the whole roster, as Fates' does
  (user, 2026-11-05). The games on the shared screens have one of their own since 2026-11-26 (`GbaBulkViewer`: final class, level,
  stats and growths; sets saved per game under `fe-roster-gba-builds`).
- **Rules too long for the tabs go in an Info tab** (user, 2026-11-02, Thracia's rescue, capture and fatigue): the user checks them by
  hand, rather than the tabs working them out and getting busy.
- **Finish one game across every tab before starting the next.** Order: Fates, Path of Radiance, Radiant Dawn, Genealogy of the
  Holy War, Thracia 776, The Binding Blade, The Blazing Blade, The Sacred Stones, Mystery of the Emblem, Awakening, then Shadows of
  Valentia (the user added its files, 2026-10-30), then Shadow Dragon (added 2026-10-30). The Switch games (the FE1 re-release,
  Three Houses, Engage) come once the user can dump them. New Mystery of the Emblem and Gaiden came last (the user added them,
  2026-11-05). Fortune's Weave is skipped (too new for solid data).
- **A new game follows Fates where it has something like it** (user, 2026-11-05, New Mystery: "use the fates section as the default
  when in question", the Roster and skills): the same tabs, the same layout, the Avatar made as Corrin is.
- **Fates is finished** and is the model for the most any game will need (no other game has a web as complex). It's only
  touched to fix bugs.
- **Only what the user owns.** Missing DLC is left out (or taken from wikis later), never obtained.
- **Mainline games only** (user, 2026-11-03): the spin-offs (the Warriors games, Heroes, Tokyo Mirage Sessions, BS Archanea War
  Chronicles) stay out. ROM hacks may come later, each only with its author's permission.

## Art: the game's own, never shipped

- **The app uses the games' real portraits and icons, but none ship in the repo.** `public/art/` and `public/skills/` are
  git-ignored; the repo and the deploy carry blank placeholders, and whoever installs the app supplies the files (Edit Mode →
  Bulk Upload, stored on that device only). See `ART_ASSETS.md`.
- **Placeholders are plain blanks** (a silhouette, an empty icon), never drawn icons: the pixel sprites are the Armory's look.
- **Never commit or push game art, dumped game files, or ROMs.**
- **Every game's art can be loaded at once** (user, 2026-11-03): the home screen's Bulk Upload takes one folder or .zip with a
  folder per game named by its number (`fe9`, `fe14` for Fates...), each laid out as that game's own Bulk Upload takes it, so a name two games
  share (Ike, Marth) can't land in the wrong one. A game's `art` (GameParts) says how its folder is matched and what it can hold.
  Each game's portraits come from a script reading the user's dump into `data-raw/<game>/art/`; `scripts/pack_art.py` packs them
  into the user's personal zip (`Documents\FE Games\FE Roster Art.zip`), never into the repo.
- **Engage's portraits are its 3D models, waist up** (user, 2026-11-04): posed and lit as its status and inventory screens draw
  them (`scripts/fe17_models.py`), since its only 2D art of the units ends at the neck. Each Bond Ring shows its hero's face, and
  each Emblem Ring its Emblem's, from the Somniel's ring book (user, 2026-11-04; Ephraim's, which the book lacks, drawn from his
  model). Skills show the game's icons.
- **The Avatar is two units, a man and a woman, as Fates' Corrins are** (user, 2026-11-04): Engage's two Alears, each with her or his
  own portrait; Three Houses' two Byleths. The Emblem Alear shows both faces. Each is named "Corrin (M)", "Robin (F)" in every game
  (user, 2026-11-26); art keeps the names it was uploaded under ("Byleth (male)": `artNameOf`). Both are listed until the Avatar's
  gender is set for that game in the header's Settings (user, 2026-11-26: Kris, Robin, Corrin, Byleth, Alear): set, the other one
  leaves every tab, and so does what only they have: their child (the other Kana, the other Morgan), their supports, marriages and
  talks (`src/state/avatarStore.ts`).
- **Genealogy's holy blood is a round window, the app's own drawing** (user, 2026-11-05): a slot for each of the 13 lines, each always
  in the same spot (Baldr at the top, then the game's order clockwise). A line the unit has fills in, the whole glass for major blood
  and a ring of its colour for minor. Colours go by element (fire red, thunder yellow, wind green, light gold, dark purple, staff
  white; the sword, lance, axe and bow lines a colour each, all 13 different), and each slot shows an icon for its weapon's kind (a
  lightning bolt, a longsword), not the holy weapon itself. The window is a stand-in until the user's own artwork comes: never a
  generated image, and then the fills and icons go into its blanks (`src/genealogy/HolyBlood.tsx`: `BASIS`, the slots). Pairings
  shows a smaller window on each child, filled in from the picked father (user, 2026-11-05), with the parents each line comes from.
- **Three Houses' abilities and combat arts show the game's icons** (user, 2026-11-04): an ability's square one, a combat art its
  weapon's round one, as the game draws them; spells have none of their own.

## Data sources

- **The game's own files first** (the user's dumps), then Serenes Forest / fireemblemwod.com / the wikis for what the files
  lack. Fates keeps its hand-entered Serenes Forest data.
- **Dumps stay where the user extracted them** (each game's reader has the default path), or in `data-raw/<game>/`, which is
  git-ignored except each game's `README.md` (the formats). Only data derived from them goes in the repo.
- **Japanese-only games:** read the clean Japanese files; English names come from the community translation patches' name
  tables, applied in memory only (as the Armory does). Gaiden, whose only copy is the user's already-translated ROM, shows Shadows
  of Valentia's official names for units and classes instead, and for the foes and items its notes name (the user's call, 2026-11-26:
  Tatarrah, Garth; its translation's menus cut names to five letters, "Pala", "Bird"), the translation's name beside each unit;
  places keep the translation's. New Mystery takes Shadow Dragon's official names where it has them and the Heroes of Shadow
  translation's for the rest, as the Armory reads them (the look-over, 2026-11-26: Cecille, Malicia, Elrean, the Geosphere); a
  renamed unit keeps its id and its portrait's file name.
- **Everything generated comes from a re-runnable script**; fix the generator, never the output. Formats go in
  `data-raw/<game>/README.md`.
- **The game wins.** When the data contradicts a wiki or memory, say so plainly and point to the file.
- **Check mechanics in the program code for each game; never assume they match another game** (stat inheritance, caps, growth
  formulas, support and pair-up bonuses).
- **Anything not confirmed goes under `unconfirmed`, not stated as fact.**
- **Fates' child base stats stay a low estimate** (user, 2026-11-01): the parents count at their join stats and the levels
  above 10 grow at the child's personal growth alone. There's no field for the parents' real stats (it's complex enough); the
  screens say a child usually comes out a point or two higher.
- **Awakening's children join as the game works it out** (user, 2026-11-02): their own stats plus a third of how far each parent
  is above them, from the parents' Unit Planner stats (the program, 0x3a44d0). The parents' stats are already in the planner there.
- **A planner keeps every class change the game allows, up to 30** (user, 2026-11-02, Awakening): the game has no limit; 30 is
  past what most playthroughs use, and can be raised.
- **Planners estimate; they don't promise exact numbers** (user, 2026-11-02, Path of Radiance and Radiant Dawn): Fixed mode counts a
  level as one 100-EXP award, without the weapon's and the foe's growth changes, and Radiant Dawn's +1 on a level where every roll
  fails is left out. The screens say the numbers can run a little low or a point off: The Binding Blade's level-up rolled again when
  nothing rises (up to twice, 0x08025104) too, the averages a rough guide to what to expect, mostly a way to tell a lucky unit from an
  unlucky one (the user's words, 2026-12-05).
- **A difficulty that makes a recruit stronger is a pick in the Unit Planner** (the audit, 2026-11-29): The Binding Blade's Hard gives
  a foe a chapter's event loads that chapter's Hard levels of its class's growths before you recruit it (`hard` on a unit, one row per
  join that gives it, averaged), shown on the Roster's card and picked as the planner's Difficulty.
- **Blossom** (user, 2026-11-02): in Path of Radiance it's in Sothe's skills from the start and can be removed; in Radiant Dawn it's
  a tickbox, assumed kept on for the whole plan, as Aptitude is in Fates. Either way it's a carried skill and takes capacity.
- **Items carried for their growths are picked for the whole plan** (user, 2026-11-29: Mystery of the Emblem's Starsphere and star
  shards, up to four, as Thracia's scrolls): every item's row shown, even one the game skips, saying it adds nothing there (Capricorn,
  a bug), each offered from its chapter under the spoiler block (`heldGrowths`).
- **A weapon that changes a unit's level-ups is a tick box for the whole game** (user, 2026-11-29: Shadow Dragon and the Blade of
  Light's Mercurius, Marth's growths 1.25 times while it's equipped): in the Unit Planner, for the units it's theirs, offered under the
  spoiler block from the chapter it can be had, counted in the Bulk Viewer too (`growthTick`, a game setting).
- **The story's choices of who joins are picked in the Roster** (user, 2026-11-02: Path of Radiance's Nasir or Ena, and the
  Endgame royal; Genealogy's Iuchar or Iucharba; Thracia's route by Ch.15's exit, Olwen or Ilios, and Ced or Saias; Gaiden's and
  Shadows of Valentia's desert, Deen or Sonya: the leader of the desert Celica's army takes falls there, the other joins, 2026-11-26;
  Shadow Dragon and the Blade of Light's Chapter 16 villages, Arran or Samson, and Mystery of the Emblem's Book 1 Chapter 13 villages,
  the audit's marks, 2026-11-29);
  the other options' units drop out of every tab. Genealogy's children and their
  substitutes follow the pairings the same way (a mother not picked yet keeps both).
- **Genealogy's children join as the game makes them** (user, 2026-11-02): the code's formulas ($87:A869, $87:A6E6), from the
  parents' Unit Planner plans. A child's Luck shows its average and range (the game adds a random 1 to 10), and a stat stored
  at 16 or more shows a warning (the save keeps 4 bits, so a reload wraps it).
- **A Path of Radiance save is ticked per unit in Radiant Dawn's Unit Planner** (user, 2026-11-02): the stats that were at their
  cap there, and the A supports, which become +5 bonds. Volug shows half-transformed for Part 1.
- **Thracia keeps each unit's own stats apart from the class, as the game does** (user, 2026-11-02): what's shown is the class's base
  plus their own, held at 20 (HP is kept whole), so a promotion moves the shown stats by the classes' bases and leaves HP. The
  Unit Planner toggles a mounted unit on foot (its dismounted class) and adds up every holy scroll carried (a growth below 0 counts
  as 0).
- **No per-unit stat-up items in the Unit Planners** (user, 2026-11-05): Engage's stat boosters and Thracia's rings are left out,
  and Three Houses' Saint Statues too (user, 2026-11-07). The Armory's Items tab lists them, with what each does (user, 2026-12-06:
  FE1-FE6 first, the rest as the audit reaches each game), so a planner can point there rather than repeat them.
- **A Unit Planner shows one class's caps at a time** (user, 2026-11-07): a single caps (or maximums) block with the class picked in a
  dropdown from those the unit can be in, the plan's last by default, not a block for every class.
- **Class changes are planned as Fates' segments** (user, 2026-11-07, Three Houses and Engage): each class with the levels spent in
  it, added with "+ Add class segment"; each game's own rules count the levels (Three Houses carries the level through a change,
  Engage starts again) and say which changes are allowed. Saved as each game's steps.
- **The GBA games' supports list what each affinity gives per support level** (user, 2026-11-07): a unit holds five support levels
  at most, so the player adds them up; no worked-out bonus per pair.
- **Story class changes are planner steps** (user, 2026-11-02, Thracia: Leif's Prince at the end of Ch.18, Linoan's Sage, Lara's Dancer
  before her Master Seal), as Path of Radiance's story promotions are.
- **What the game has one copy of is flagged, not blocked** (user, 2026-11-02, Thracia's skill manuals): two plans can use it, and a
  note says the game doesn't allow it and names the other unit, as Fates' warning for a spouse picked twice.
- **When units leave and come back shows in the Roster** (user, 2026-11-02, Thracia; Path of Radiance's Gatrie, Shinon and Jill, The
  Sacred Stones' Orson and Ephraim, Three Houses' Dedue: the look-over, 2026-11-26), and stays blank under the spoiler block.
- **A gaiden chapter shows what opens it** (Shadow Dragon and New Mystery, read as the Armory reads them), and New Mystery's prologue
  questions are asked in the game's own words, their buttons the chapter and then the answer ("Proceed to Prologue IV: answered Yes"),
  never naming who joins (the look-over, 2026-11-26).
- **A join note says what the game's files say** (the look-over, 2026-11-26): a talk recruit's partners are the speakers of the talks
  whose code hands that unit over (Path of Radiance's Astrid: Ike alone); a place and room as the game names them (Shadows of
  Valentia's `MID_<place>` and its rooms), citing the scripts' or event sheets' checks for what a join waits on, Serenes Forest's
  words only where the files don't show it, credited; a step that isn't a story chapter says what opens it, as the Armory does (Path
  of Radiance's trial maps: clearing the story by difficulty, a Game Boy Advance link for Trials 4 to 6).
- **Under the block a note names nothing still to come** (user, 2026-11-26): a sentence naming a chapter not reached, a unit not yet in
  the army or a route not yet picked is left out, the rest of the note kept (`src/logic/spoilerText.ts`, `Held`); a chapter is always
  named, never shown by its id. Marriages bend the rule a little, for planning's sake: a parent is listed in Genealogy's Pairings and
  Awakening's Marriage Planner as soon as they join, before any child has come.
- **Support levels are written out with their half levels** (user, 2026-11-03, Three Houses): C+, B+ and A+ where a pair has them,
  and a pair that stops before A shows where it stops.
- **Engage and Three Houses follow Fates' tabs** (user, 2026-11-04): the Avatar as two units, the Unit Planner's growths and
  maximums before the projected stats, the Skill Planner's rows by source (a class, a skill rank, an Emblem) under the loadout,
  saved sets in the planners, the Team Viewer table. Engage's Pact Ring is only noted on Alear's Emblem Ring (user, 2026-11-05), not
  planned in the Supports tab.
- **Engage's Classes tab lists the class types once** (user, 2026-11-05): each type's rule in the game's words (Qi Adept's Chain
  Guard, Covert's terrain Avo) with its classes, rather than on every class; a class shows its Lv 5 (or 25) skill and the skill
  Maddening's foes in it can have.
- **Engage and Three Houses have a Classes tab** (user, 2026-11-04): each class's fixed things, its skills and bases (the least a
  unit shows in it), growths and caps or boosts; Three Houses' adds the exam (level, seal, ranks) and a calculator for its pass chance
  from the ranks and Luck put in, as the game works it out (0x633f60).
- **The Unit Planner estimates any class at any level** (user, 2026-11-04, as Fates' Projected Stats): pick a class the unit can be
  in and a level, and see that class's growths and maximums and the rough stats there, by the shortest way from the class they join
  in (Engage: promoted at Lv 20 unless set). It doesn't change the plan.
- **Skill Planners open small** (user, 2026-11-05): Engage's Emblem rows start closed, opened one at a time or all at once; Three
  Houses' show both, the weapon skills or the class mastery skills, and a box with a chosen skill stays shown, in full, whatever the
  view, until its last chosen skill is taken off.
- **A skill that comes in levels shows its top level alone** (user, 2026-11-04): Sword Prowess Lv 1-4 beside Lv 5, Sword Agility
  1-4 beside 5, Unyielding beside Unyielding++ (the game replaces a lower level with a higher), unless the tickbox shows every level.
  The chains are the game's own upgrade groups.
- **A class's weapons show in the Unit Planner** (user, 2026-11-05): each class in the plan, and each choice at a promotion
  (The Sacred Stones' Sage: Staff, Anima, Light; Mage Knight: Staff, Anima), from the game's class data. A class with none (a
  Dancer, a Transporter) says so.
- **Picture settings live in the Roster** (user, 2026-11-05): the Avatar's looks and hair colour sit with the portraits, as Fates'
  Corrin's do. A child whose hair comes from the Avatar picks the Avatar's colour in the Marriage Planner too (user, 2026-11-07, as
  Fates'). What changes stats (Awakening's asset and flaw) sits in a banner above every tab, as Fates' Corrin Build, set once.
- **Awakening's Avatar is Robin** (user, 2026-11-07), the game's default name: Robin (M) and (F), the ids and art keys kept from
  "Avatar". Its unit dropdowns group the adults, the children and the extras (who join after Chapter 25: the late paralogues' and
  the DLC's). Its Marriage Planner's first box lists only the fixed parents, the second whom they can marry, as Fates'.
- **New Mystery's Kris is made as Corrin is** (2026-11-05, Fates as the default): two units; the class and the three creation answers
  (which add to the bases and growths) in the Unit Planner, as Corrin's boon and bane; the hair, hair colour and eyes in the Roster,
  the portrait built from the game's own parts (body in the class's outfit, eyes, hair turned round the colour wheel). The prologue's
  three questions only move when some units join, so they're picked in the Roster (or asked by the chapter bar), and no one drops out.
- **Every game's Roster is Fates'** (user, 2026-11-05): who the unit is, and nothing to plan. The portrait and name, the class and
  level they join in (and their class set, reclass set or promotions), how and when they join, the story's notes on them, fixed
  traits (affinity, leadership, holy blood, crests), and their personal skill (Genealogy's and Thracia's own skills; Path of
  Radiance's and Radiant Dawn's biorhythm). Their bases, growths, caps or maximums, weapon ranks, gold, other skills and supports
  are in the Unit Planner (growths and caps first, as Fates'), the Skill Planner and the Supports tab.
- **Path of Radiance's and Radiant Dawn's biorhythm stands in the Roster for a personal skill** (user, 2026-11-05): the unit's wave
  as the game works it out (scripts/tellius_biorhythm.py), a point for each step it moves, coloured by state, and what each state adds
  or takes with the turns the unit is in it. Radiant Dawn's moves a turn at a time (25 turns repeat, carried between chapters); Path
  of Radiance's moves 7 points a chapter and 1 for every 10 battles; it shows the wave and each point's boosts, with a note on what
  Tempest and Serenity do, not which chapter lands where (user, 2026-11-05).
- **Three Houses' and Engage's Rosters keep to who the unit is** (user, 2026-11-04 and 11-05): no supports, growths, skill levels
  or skills there (the planners and the Supports tab have them; Engage's proficiencies in the Unit Planner, SP in the Skill Planner,
  support type in the Supports tab, the class's weapons in the Classes tab). Each unit is a Noble or a Commoner, never both. In the Skill Planner a skill's ranks are
  tiers and the classes are grouped by tier. What the ranks (or a budding talent) teach is starred by how many units can learn it,
  any way but as a personal ability (user, 2026-11-05): ★ half the units or fewer, ★★ three or fewer. A dark magic skill and its
  black magic twin work the same and count as one (Black and Dark Tomefaire, Magic Range +1: every unit learns one, no star).
- **Spells are a unit's own in Gaiden, Shadows of Valentia and Three Houses, so each has a Spells tab** (user, 2026-11-06: "more abilities
  than items"; they stay out of the Armory's weapons): pick a unit and see every spell they can get, how (the level and class list, or
  the rank) and its numbers (Mt, Hit, Crit, range, the HP it costs or its uses) and effects, from the game's tables, with its help text
  where the game has one.
- **Three Houses has an Affection tab** (user, 2026-11-06): each unit's tea party (favorite teas, the topics they like, their final lines
  with the reactions right for each), the gifts they like and dislike (and their flower), and their lost items.
- **A class only some can be in keeps its skills to them** (user, 2026-11-04): Three Houses' Dancer and its dances, Sword Avo +20
  and Sword Dance only for the White Heron Cup's candidates (the 24 students and Flayn); Engage's Dancer is Seadall's.
- **Skill Planners don't work out which skill a child inherits** (user, 2026-11-02): the skills are picked, and the general pool
  lists every skill the unit can have in some playthrough, following the game for what can pass (as Fates' looser pool does).
  Awakening's picks the child's other parent and the skill each parent passes on (user, 2026-11-07: Owain's Galeforce from Lissa),
  and shows the classes the other parent gives, as Fates' variable parent. In
  Awakening the classes show as chips to pick, as the DLC classes do, since the lists are long.

## Saved data

- **Never rename a storage key.** The Fates data keeps its `fates-planner-` localStorage keys and the `fates-planner-assets`
  IndexedDB from when the app was the Fates Unit Planner. Renaming either would lose what people have saved and break their
  backups. A new game gets its own prefix.
- **Every save is in the backup.** A new store must be picked up by Export Backup / Import (`src/logic/backup.ts`).
- **The desktop app keeps one address and one data folder** (user, 2026-11-03): it loads from `app://roster/` and saves to
  `%APPDATA%\Fire Emblem Roster`, both set in `electron/main.cjs`. Changing either strands what's saved and leaves a copy behind, as
  the old random port did (a new address every launch: 34 copies, 517 MB). It has no service worker, since its files are on disk.

## Spoiler block

A global switch, as in the Armory: on, a game is played along chapter by chapter, and nothing is shown before the chapter that
reveals it. What that means for each tab is settled with the user as each game is built.

- **On by default, and the app opens on the home screen while it's on** (user, 2026-11-03, as the Armory does): no game picked,
  a few notes on what the app is and the games it covers, and the Bulk Upload for every game. With the block off it opens on the
  last game. Saves from before the default changed were switched on once (the store's version 1).

- **A story split is picked when you reach it** (user, 2026-11-03, Three Houses): with the block on, the Roster asks for what's known
  at the start (Three Houses: the house) and asks for the route only once the chapter bar reaches the split (Chapter 12). With the
  block off, the route is picked straight away.
- **The bar reads as the Armory's** (user, 2026-11-26, `src/components/ChapterBar.tsx`): chapters in full on the bar ("Chapter 5",
  "Part 1, Chapter 5", "Final Chapter"; lists keep "Ch.5", no space, in every game); a split asks "The story splits here: pick the
  route you're playing to carry on." with a button per route, the chapter then the route ("Proceed to Chapter 6: Birthright",
  "Proceed to Chapter 10A"); a route stays picked when you go back before its split, and a "Route:" select for each split passed
  changes it (an earlier one drops the later picks); a pick of who joins (Thracia's Olwen or Ilios, New Mystery's answers) is taken
  back when you go back before the chapter that asks it. Fates' route follows the bar under the block: the route pills give way to
  it, only the route's saved plans and sets are offered, and before the split the lists show every route's units.
- **Three Houses names the house until Chapter 12, then the route** (user, 2026-11-26), on the bar and in its notes, every route
  being locked in at 12; picking a new house steps the bar back to Chapter 11 at the latest and drops the Black Eagles' route (the same
  house picked again changes nothing), and its Info and Classes tabs show the time skip, the leaders' classes and the story's own
  classes from their chapters, on their routes.
- **A personal skill's later form replaces the first once the chapter reaches it** (user, 2026-11-04, Three Houses): Professor's
  Guidance+ from Chapter 11 (the Sothis fusion in Chapter 10), the house leaders' Lineage+ from Part II (Chapter 13); before then
  only the first shows. With the block off, both.
- **Every game gets the block** (user, 2026-11-03): its chapter bar, units shown once they can have joined, picks asked at their
  chapter, time-away lines blank.
- **Felicia and Jakob both stay listed** (user, 2026-11-03, Fates): a note says you get the one of the opposite gender to Corrin,
  and nothing says if or when the other comes, until Corrin's gender is set (user, 2026-11-26): then the one of Corrin's gender comes
  only from Chapter 16 (castle/castle_join.bin: after Chapter 15), and with a female Corrin, Jakob being there early, Dwyer opens as
  her Kana does.
- **Engage's bar has the chapters alone** (user, 2026-11-11): no paralogues, Divine Paralogues or Fell Xenologue. A paralogue (an
  Emblem's, Jean's, Anna's) counts as cleared from the chapter after the one that opens it, and the Expansion Pass's the same (opened
  by Chapter 6, so from Chapter 7). A tick box above the tabs shows the Expansion Pass's content at all (its units, Emblems, Bond Rings
  and classes, flagged in the game's data), off until ticked as any paid DLC is (the user's call, 2026-11-26); shown, it follows those
  rules.
- **Paid DLC is off until its tick box is ticked** (the user's call, 2026-11-26: "Any dlc or extra thing should be off by default but
  if it's in for free we can have it on by default"): Engage's Expansion Pass, Three Houses' Cindered Shadows (the Ashen Wolves and its
  four classes) and Expansion Pass (Anna), Awakening's DLC recruits (the Outrealm Gate's episodes), each game's box above its tabs
  (`src/components/DlcBox.tsx`). A class it hides stays in the data, so a saved plan through it still reads, but no tab offers it.
  What came free stays on: Three Houses' Jeritza, the free update 1.1.0's.
- **Awakening's bar has the story chapters alone too** (the user's call, 2026-11-26, as the Armory's bar and Engage's): the
  Prologue, Chapters 1 to 25 and the Endgame. A paralogue or DLC episode counts from the chapter after the one whose clearing opens it
  (the chapter data's +0x14, `opensAfter`: the Outrealm Gate's episodes from Chapter 5), so a child shows with their paralogue from
  there (`src/awakening/spoiler.ts`; a save from before keeps the story chapter it was on or before).
- **Engage's rings show with their Emblem** (user, 2026-11-03): an Emblem Ring (major), and the Bond Rings (minor) of its world;
  the six rings taken after Chapter 10 don't hide again. The Emblems tab shows Major or Minor rings, picked at its top. An Emblem counts
  from the first chapter after it's reached, the first base after (user, 2026-11-26, as the Armory counts all a battle hands over;
  the generator's `after()`): under the block it shows from the chapter it comes in, but its abilities, its world's Bond Rings and a
  place in the planners wait for the next (`controlFrom`), and its bond levels past its cap for its paralogue to be playable
  (`bondUnlock`, read from each paralogue's note); an Emblem with no unlock variable has no cap: Emblem Alear's bond is set by its
  wearer's support with Alear (C 5, B 10, A 20, the ring rank 21). Engage's fourth support rank is the ring rank, "Ring" (the game's
  ring icon), never "S" (the look-over, 2026-11-26). The Heroes Bond Rings come from the chapter after the first visit to the Somniel
  (Chapter 4), a unit who joins after a chapter's battle (Hortensia) from the next chapter.

## Build and offline

- **Each game is its own file** (`src/games/<id>.ts`, loaded when the game is first picked). Shared screens must not import a
  game's data directly; pass it in.
- **Every file is precached** so each game works offline without being opened first.
- **The deploy reads the repo's own name for its path** (`PAGES_BASE` in `.github/workflows/deploy-pages.yml`).
- **A deploy that fails is urgent:** GitHub Pages stays on the last good build.

## Look and layout

- **Each game has a backdrop, the same in both apps** (the user's call, 2026-11-26): art behind every page, one per game and per route,
  drawn in code (nothing from the games), `src/components/Backdrop.tsx` and `RouteBackground.tsx` word for word the same in the Roster
  and the Armory (a change to one goes to both). Fates' is its chapter splash colours and flowers by route; every other game has its
  slot, the plain page until its art is made. A game's route change fades in a second, and so does a change of game.
- **Everything fits a phone screen, with as little sideways scrolling as can be** (user, 2026-11-05). Stats show as Fates' planner
  shows them, each row a titled block of stats four to a line (src/components/StatBlocks.tsx, every game's stat table); a support
  table shows every level (C, B, A, S and any half levels) with narrow level columns, the partner's name wrapping, other facts under
  the name; long per-level lists (Engage's bond levels and Bond Rings) stack a block per level.
- **A stat at its cap shows green, as the games show it, with a small "max" by its number** (user, 2026-11-26), so the cap doesn't
  rest on colour alone. On a phone it sits under the number, pinned to its right edge, so it never widens a cell four to a line or
  runs into the next stat; from the `sm` width up it follows the number (`CapMark` and `CAP_ROOM` in src/components/StatBlocks.tsx:
  every game's stat table, and Fates' planner).
- **Wording works for every game** ("Lord", not "Corrin", in shared screens).
- **The look-over's game-by-game calls** (user, 2026-11-26): The Blazing Blade is one walk, Lyn's story then a split into Eliwood's or
  Hector's, as the Armory's (Lyn's records build no supports); Fates' bar starts at Chapter 1 (its Prologue brings no one), its pair-up
  words the game's (Attack Stance, Guard Stance, Avo, Ddg) and its Butler and Maid named apart by gender (one class to the game, one
  saved id); Awakening's DLC episodes "Xenologue: ..."; Engage's bracelets "Edelgard, Dimitri and Claude", "Chrom and Robin"; Mystery of
  the Emblem's Book 2 Final Chapter in four parts as the Armory names them; The Binding Blade's manaketes use a "Stone".
- **The two apps match** (user, 2026-11-26): American English in the app's own prose (color, gray, Defense; the games' own words
  keep their spelling), no em dashes, the partner app called "the Armory", the switches lowercase ("Spoiler block: on"), and the
  update button the Armory's: nothing updates on its own (registerType 'prompt'); "Check for updates" looks, a found version shows
  "Update now" for five seconds, and only a tap on it switches and reloads.

## Process

- **Build the base from the data first; the user then checks in-game.** Their corrections become rules here.
- **Check counts and values against outside sources in the tests**, with every exception explained.
- **Back each rule with a test where it can be checked.**
- **Look at each change in the browser before calling it done.**
- **Commit each finished step; push once a whole game is done.** A push to `main` deploys, and the user wants one deploy per
  game, not one per tab (user, 2026-10-29). End commit messages with the
  co-author line.
