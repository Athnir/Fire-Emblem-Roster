# Fire Emblem Roster

The unit half of a pair of Fire Emblem companion apps (its partner, the Armory, covers weapons, maps and battle numbers). Plan out
parent pairings, see which children result and what they inherit, project a unit's stats through promotions and class changes, and
build out skill loadouts, all on your device: nothing leaves it.

Every mainline game is in, in the series' order: Shadow Dragon & the Blade of Light, Gaiden, Mystery of the Emblem, Genealogy of the
Holy War, Thracia 776, The Binding Blade, The Blazing Blade, The Sacred Stones, Path of Radiance, Radiant Dawn, Shadow Dragon, New
Mystery of the Emblem, Awakening, Fates, Shadows of Valentia, Three Houses and Engage (Fortune's Weave is too new for solid data). This
app was the Fates Unit Planner.

**Live app:** https://athnir.github.io/Fire-Emblem-Roster/

## Data sources

Each game is read from the user's own copy by a script in `scripts/` (nothing dumped is in the repo), and each game's formats and
routines are in its own `data-raw/<game>/README.md`:

- **Shadow Dragon & the Blade of Light:** the Switch release's Famicom cartridge, `scripts/build-fe1-units.py`.
- **Gaiden:** the translated ROM, `scripts/build-fe2-units.py`, with Shadows of Valentia's names.
- **Mystery of the Emblem:** the clean Japanese ROM, `scripts/build-fe3-units.py`, with names from the translation patch.
- **Genealogy of the Holy War:** the clean Japanese ROM, `scripts/build-fe4-units.py`, with names from the Lil' Nordion patch.
- **Thracia 776:** the clean Japanese ROM, `scripts/build-fe5-units.py`, with names from the Lil' Manster patch.
- **The Binding Blade:** the clean Japanese ROM, `scripts/build-fe6-units.py`, with names from the FE6 Localization patch.
- **The Blazing Blade** and **The Sacred Stones:** the English (U) ROMs, `scripts/build-fe7-units.py` and `scripts/build-fe8-units.py`.
- **Path of Radiance** and **Radiant Dawn:** the user's discs, `scripts/build-fe9-units.py` and `scripts/build-fe10-units.py`, checked
  against Serenes Forest's tables in the tests.
- **Shadow Dragon:** the cartridge, `scripts/build-fe11-units.py` (the class-change rules from Serenes Forest).
- **New Mystery of the Emblem:** the Japanese cartridge, `scripts/build-fe12-units.py`, with Shadow Dragon's official names and Serenes
  Forest's for the rest.
- **Awakening:** the cartridge and DLC, `scripts/build-fe13-units.py` (growths as the game deciphers them, `scripts/fe13_growths.py`).
- **Fates:** Serenes Forest's tables, cross-checked against the Fire Emblem Wiki and tested against the game's own `GameData.bin`
  (`scripts/build-fates-class-sets.py`).
- **Shadows of Valentia:** the cartridge, `scripts/build-fe15-units.py` (joins from the event files, `scripts/fe15_joins.py`).
- **Three Houses:** the Switch cartridge, its update and DLC, `scripts/build-fe16-units.py`.
- **Engage:** the Switch release and its Expansion Pass, `scripts/build-fe17-units.py` (portraits from its 3D models).

## Installing

The live link above is a Progressive Web App (PWA): it installs like a native app on every platform below, straight from the browser,
no app store needed. Same app either way; installing just gets it its own window and icon and offline access instead of living in a
browser tab. It never updates on its own: "Check for updates" at the top looks for a new version, and "Update now" switches to it.

### Windows
Open the link in **Chrome** or **Edge** → click the **install icon** (a monitor with a down arrow)
at the right side of the address bar → **Install**.

### Mac
Open the link in **Chrome** → same install icon in the address bar → **Install**.
(Safari on recent macOS versions also supports this via **File → Add to Dock**.)

### Linux
Open the link in **Chrome** or another Chromium-based browser → same install icon in the address
bar → **Install**.

### Android
Open the link in **Chrome** → tap the **⋮ menu** → **Install app** (or **Add to Home screen**,
depending on Chrome version).

### iPhone / iPad
Open the link in **Safari** specifically (this only works in Safari, not Chrome/Firefox on iOS) →
tap the **Share** button → **Add to Home Screen**. Installing this way (rather than just using it
in a regular Safari tab) also makes iOS much less likely to clear your saved plans over time.

Regardless of platform, use the **Export Backup** button (top of the app) any time you want a
downloadable copy of everything you've saved: it's the one guaranteed way to not lose progress no
matter what the browser does with its storage.

### Restoring real portraits/icons (any platform, including mobile)
The live deployment above doesn't include the real, copyrighted game portraits and skill icons (see
"Development" below for why): you'll see placeholder silhouettes and icons everywhere until you supply
your own. To fix that from any device, no source checkout needed: on the home screen, **Bulk Upload: every game** takes one folder or
.zip with a folder per game named by its number (fe14 for Fates); or in a game, toggle **Edit Mode** (top of the app) → **Bulk
Upload**. Everything's stored on that device only, in the browser's own storage: nothing uploads anywhere.

## Development

```bash
npm install
npm run dev        # start the dev server
npm run test        # run the test suite
npm run build        # production build (web)
npm run dist:win     # build the Windows portable .exe
```

The copyrighted game-extracted art and skill icons (`public/art/`, `public/skills/`) are
intentionally excluded from this repo: see [ART_ASSETS.md](ART_ASSETS.md) for how they're
extracted, and drop your own copies back into `public/` to restore real portraits/icons locally
(the app falls back to placeholder silhouettes/icons without them).
