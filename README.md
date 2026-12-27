# SIROCCO

**A single-player, 3D real-time strategy game for the browser.** Harvest azurite on the desert world of Irid, build a second base beyond the dunes and decide when to send your army into the fog.

### [▶ Play now in your browser](https://adapttoaiera.github.io/Sirocco/)

Use a desktop browser with WebGL 2 and a mouse or trackpad. No installation or sign-in required. [Check graphics and audio](https://adapttoaiera.github.io/Sirocco/kontrola.html) before playing.

[Download v1.1.1 for the web](https://github.com/AdaptToAIera/Sirocco/releases/download/v1.1.1/Sirocco-Web-1.1.1.zip) · [First battle](#your-first-battle) · [Controls](#controls) · [Build from source](#build-from-source) · [How it was made](#how-it-was-made)

![Sirocco in play. A turbine upgraded to level III powers a growing base on the Irid desert map.](docs/irid.jpg)

## Play locally

1. Download the **web ZIP** above and extract it. Open a terminal in the folder containing `index.html`.
2. Run `python3 -m http.server 8000 --bind 127.0.0.1`. On Windows with the Python launcher, use `py -m http.server 8000 --bind 127.0.0.1`.
3. Open [the game](http://127.0.0.1:8000/). Use the globe in the top bar to switch between English, Slovak and Czech. Click **Start mission** to enable game audio.

The game runs locally in a WebGL 2 browser. All music, textures and voice clips ship with the game. It needs no model server, API key or account. The downloadable web ZIP is ready to serve. GitHub’s automatically generated source archive requires a build.

## Your first battle

For a guided introduction, start **First shipment**. Your harvester works automatically. Deliver 4,800 azurite and build two guard towers. The five-mission campaign takes you from supply runs and relay capture to base defense, a blockade and a tanker escort.

For a full base-building match, open **Generator** and try this setup.

| Operation | Map code | Size | Terrain | Difficulty | Extra objective |
| --- | --- | --- | --- | --- | --- |
| Long battle | `621336` | Large · 396 × 286 | Open dunes | Normal | None |

**Spend the first 1,580 of your 1,700 credits** on a factory (600), a second harvester (420), a turbine (240) and a guard tower (320). Scout before committing your tanks. A gold station gives 350 credits. A blue station repairs nearby units and recharges your EMP.

Both sides pay the same unit costs and use the same production times at matching power and upgrade levels. Difficulty changes how the opponent builds up, reserves forces and attacks. To win, destroy **every enemy structure and unit** while protecting your command post. The mining target is a suggestion. An extra objective becomes mandatory if you select it.

<details>
<summary>See the mission generator and optional objectives</summary>

![Large map 621336 with Open dunes, Normal difficulty and the optional outpost objective selected.](docs/generator.jpg)

Choose **None** for a straight elimination match, **3 stations** to add territory control or **Outpost** to keep a completed forward base. Reusing the map code and settings reproduces the layout in this version. Story missions retain their own objectives.

</details>

## Build and command

| Structure | Job | Tactic |
| --- | --- | --- |
| Factory | Vehicles, launchers, harvesters and builders | Click a completed factory to order from it. Right-click the ground to set its rally point. **Auto** chooses the shortest queue. |
| Barracks | Infantry and tank hunters | Infantry captures transmitters in four seconds. Keep tank hunters behind the front line. |
| Training center | Saboteurs only | Select the center and open **Special**. Saboteurs deal four times their base damage to structures. |
| Bunker | Automatic defense | Select it to see its firing radius. A bunker has 900 hit points at tier I, compared with 675 for a guard tower. |
| Outpost | A new construction radius | Select a **Builder** from **Special** at a factory. Move it to clear ground at least 15 m from your bases, stop and press **D**. Deployment consumes the builder. |

In Long battle, select a completed building to upgrade it through tiers II and III. A selected structure shows its own queue. Click a queued order to cancel it. Clear the selection to see orders from every production building.

| Training center · one saboteur in training | Bunker · firing radius, no production |
| --- | --- |
| ![Selected training center with only a saboteur available](docs/training-center.jpg) | ![Selected bunker with a firing radius and no production queue](docs/bunker.jpg) |

## Controls

| Action | Mouse or keyboard |
| --- | --- |
| Select | Click or drag a box. Hold **Shift** to add units. Double-click to select units of the same type. |
| Move or attack | Right-click the ground or an enemy. **F** starts attack-move, **H** stops units. |
| Organize | **X** selects combat units. **G** changes formation. |
| Save a group | **Shift + 1–9**, or click **+** and a number. Recall with **1–9**. Use these alternatives if the system intercepts **Ctrl**. |
| Camera | **WASD** or middle-drag to pan, scroll to zoom, **Q / E** to rotate, **Space** to return home. |
| Build and deploy | **B** for structures, **V** for vehicles, **D** to deploy a selected builder. |
| Convoy | **C** assign escort, **T** follow tanker, **J** hold or resume, **Z** intercept. |
| Pause and save | **P** opens the pause menu. Saves stay in this browser under the same site address. |
| Help and diagnostics | **?** for the guide, **I** for performance statistics. |

### Audio

The top-bar radio cycles through **AUTO**, **Irid** and five numbered exploration/combat pairs. AUTO reacts to visible combat and returns to exploration after 12 quiet seconds. During Long battle the pair changes every four game minutes outside combat. Unit acknowledgements are in English, with a consistent voice per unit type.

## Build from source

Use Node.js 24 and npm. The tested Three.js r186 modules are vendored with the project.

```sh
git clone https://github.com/AdaptToAIera/Sirocco.git
cd Sirocco
npm ci
npm run build
npm run verify
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

`npm run build` creates a static site in `dist/`. For a subdirectory deployment, copy its **contents** together, preserving `assets/`. Serve JavaScript, CSS and MP3 files with their standard MIME types. The game has no built-in access control. Use your host’s authentication if the site is private.

| Check | Coverage |
| --- | --- |
| `npm test` | Simulation, campaign, formations, audio, production selection, building upgrades, 324 long-battle configurations and 162 paired production checks |
| `npm run test:planner` | Generator controls, campaign progression, seeds, retry and restore across three languages |
| `npm run verify` | SHA-256 comparison of all 35 built files with the unmodified v1.1.1 release. Changes to source or build output can intentionally invalidate this check. |
| [Browser diagnostics](https://adapttoaiera.github.io/Sirocco/kontrola.html) | WebGL, storage, 18 generator checks and decoding of 12 music tracks, 16 effects and 144 voice clips. On a local server, open kontrola.html. |

The release was exercised in the ChatGPT in-app browser on macOS. Automated controller tests use a substitute renderer. Separate runs in Chrome, Safari, Edge and Firefox are still pending. If you report a bug, include the browser, map code, operation, terrain, difficulty and steps to reproduce it.

## How it was made

A player set the direction, played successive builds and flagged issues that automated checks missed. One report changed the win condition of an entire mode. Another exposed a misleading queue that showed a factory’s launcher above a selected training center.

- **Ubuntu** ran Mistral, Qwen and Muse through PI. Mistral became the main model for scoped code, map and interface tasks. The three models also tackled comparable logic, geometry and localization exercises.
- **MacBook Pro** ran early Qwen experiments, FLUX.2 Klein for artwork and textures, Stable Audio for effects, YuE2 for music and offline system voices for unit responses. Audio was selected, edited and checked before packaging.
- **ChatGPT / Codex** contributed directly to the early prototype, then managed the local model workflow, reviewed outputs, assembled selected changes, tested the game and prepared the release.

The opponent runs the game’s simulation logic. No generative model runs during a match.

## Version 1.1.1

Production orders now identify the building that owns them. Selecting a training center shows only saboteurs. Barracks show infantry and tank hunters. A bunker shows its defensive role and firing radius. These changes apply to Long battle in all three interface languages.

[Three.js license and attribution](THREE-LICENSE.txt) · [Report an issue](https://github.com/AdaptToAIera/Sirocco/issues)
