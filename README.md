# Superfiring

3D battleship designer and naval battle game, 1906 to 1946. Working title.

| Path | What it is |
|---|---|
| `game/index.html` | Designer, ship models and figures |
| `game/battle.js` | Battles |
| `game/sound.js` | Battle sounds |
| `tests/check_ships.py` | Builds every dated ship and reports any that changed |

## State of the move
**The drawing-office page is still the master copy.** This is a snapshot of its version 1798145248-fdf7 (24 December 2026, about 2:47 pm Central). New ships are built here on branches (`BUILDING_SHIPS.md`) but not merged until this section says the move is done. Until then `main` only takes fresh snapshots of that page.

Not here yet, because other chats are still working on them: Nevada, Dreadnought, Nagato, Pennsylvania 1916 and 1931, the home screen and new name, foam along the hull, the Texas small fix, the bow fix, and the spotting panel. The project notes and older test tools also still live in the Claude project.

## Check a change
    pip install playwright && playwright install chromium
    python3 tests/check_ships.py

If a ship was meant to change, run it again with `--update` and commit `tests/ships.json` with the change.

This test covers ship models and figures. It does not replay battles yet.
