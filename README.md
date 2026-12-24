# Superfiring

3D battleship designer and naval battle game, 1906 to 1946. Working title.

| Path | What it is |
|---|---|
| `game/index.html` | Designer, ship models and figures |
| `game/battle.js` | Battles |
| `game/sound.js` | Battle sounds |
| `tests/check_ships.py` | Builds every dated ship and reports any that changed |

## Master copy
**`main` is the master copy of the game** since 24 December 2026. It started from the last drawing-office version, 1798154615-0936 (5:23 pm Central).

- All work happens on branches and comes in through pull requests: `BUILDING_SHIPS.md`.
- **Only the merge chat merges** ("Finish the move to GitHub", 24 December 2026), one pull request at a time, and only on Randy's word.
- The drawing-office page and the live page are published copies. Nobody edits them directly. They are updated from `main` on Randy's word.
- Project notes, research and reviews still live in the Claude project. Older test tools do too.

## Check a change
    pip install playwright && playwright install chromium
    python3 tests/check_ships.py

If a ship was meant to change, run it again with `--update` and commit `tests/ships.json` with the change.

This test covers ship models and figures. It does not replay battles yet.
