# Superfiring

3D battleship designer and naval battle game, 1906 to 1946. Working title.

| Path | What it is |
|---|---|
| `game/index.html` | Designer, ship models and figures |
| `game/battle.js` | Battles |
| `game/sound.js` | Battle sounds |
| `game/tour.js` | Guided ship tours. Publish it together with the page |
| `game/shot.js` | "The shot", the story of USS Texas and U-203. Publish it together with the page |
| `game/texas.js` | Texas mode: the chapter list and the 1944 chapter. Publish it together with the page |
| `game/intern.js` | "Seventy ships": the internment of 21 November 1918, seen from USS Texas. Opens with `INTERN.open()`, or with `#internment` at the end of the address. Publish it together with the page |
| `game/why.js` | "Why did she change?": a slider through a ship's dated versions. Publish it together with the page |
| `tests/check_ships.py` | Builds every dated ship and reports any that changed |
| `tests/check_phone.py` | Plays with two thumbs on an emulated phone. Run it after a change to the battle controls or the layout |
| `tests/check_battles.py` | Fights and replays 80 fixed battles and reports any that end differently |
| `tests/check_range.py` | Plays the call-for-fire practice range (gunnery lesson G11) on computer and phone sizes. Run it after a change to the lesson, Texas of 1944 or the Cherbourg map |
| `tests/check_tour.py` | Walks the guided tour of USS Texas on computer and phone sizes. Run it after a change to her models or the tour |
| `tests/check_shot.py` | Plays "The shot" through all three choices, by keyboard and by touch. `--odds 400` also prints how often the torpedoes miss, damage or sink her |
| `tests/check_texas.py` | Plays the 1944 chapter from the home screen to the end, on computer and phone sizes. Run it after a change to Texas mode, the tour, the home screen or the Cherbourg battle |
| `tests/check_intern.py` | Plays the internment scene on computer and phone sizes and times its frames. Run it after a change to the scene, to Texas or New York of 1918, or to the battle view |
| `tests/check_why.py` | Walks "Why did she change?" for USS Texas on computer and phone sizes. Run it after a change to her versions, the tour or the slider |
| `tests/check_whatif.py` | Plays the "what if" battle of 25 April 1918 on computer and phone sizes. Run it after a change to that battle, its ships, the setup screen, the battle menu or the report. `--trial` fights it 3,000 times (about seven minutes) |
| `tests/war_college.py` | Fights the war college's 5,200 stored battles again (about half an hour; needed when `RULES` goes up) |

## Master copy
**`main` is the master copy of the game** since 24 December 2026. It started from the last drawing-office version, 1798154615-0936 (5:23 pm Central).

- All work happens on branches and comes in through pull requests: `BUILDING_SHIPS.md`.
- **Only the merge chat merges** ("Finish the move to GitHub", 24 December 2026), one pull request at a time, and only on Randy's word.
- The drawing-office page and the live page are published copies. Nobody edits them directly. They are updated from `main` on Randy's word.
- Project notes, research and reviews still live in the Claude project. Older test tools do too.

## Check a change
    pip install playwright && playwright install chromium
    python3 tests/check_ships.py
    python3 tests/check_battles.py

If a ship was meant to change, run it again with `--update` and commit `tests/ships.json` with the change.

The checks don't cover crew drills, hull holes or frame rate. A battle that ends differently means a change reached the battle rules or a ship's figures: that needs Randy's word.
