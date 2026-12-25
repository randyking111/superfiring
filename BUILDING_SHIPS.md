# Building a ship on GitHub

`main` is the master copy of the game. These rules are for every ship chat; other work follows them where they fit. The yard chat's job is over.

1. **Branch:** start from the newest `main` and work on `ship/<name>`. Push early: the branch is your claim. If it already exists, another chat has the ship.
2. **Read** in the Claude project: `claude/ship-review-standard.md`, the ship's research file, and "Where things are in the code" in `claude/ship-work-handoff.md`. The accuracy rules there still apply. Its rules on patch scripts, page versions, checksums and the yard chat do not apply to you.
3. **Edit the files directly.** No patch script.
4. **Avoid clashes:** start your function and table names with the ship's own letters. Put her code next to a related ship, not at the end of a list where everyone else adds theirs. If shared code must change, switch it on for this ship only and say so in the pull request.
5. **`game/battle.js`:** add only the lines she needs (`SHELLS`, `LOADING`, `RADAR_SURF`, `RADAR_BLIND`, `PLANE_AT`). Anything that changes how battles end needs Randy's word.
6. **Check:** run `python3 tests/check_ships.py`. Only your own ship may be listed. Then run it with `--update` and commit `tests/ships.json`. Run `python3 tests/check_battles.py` too: every battle must end as before. Also do the crew and hull checks in the review standard: these tests do not cover them. For Lookout school, give each new date a line in `LINES` in `game/lookout.js` (what gives her away, with its marks), run `python3 tests/check_lookout.py --update`, then without `--update`. Without a line she is simply left out of the quiz.
7. **Open a pull request** (`gh pr create` does not work in Claude chats; use `gh api repos/randyking111/superfiring/pulls -f title=… -f head=ship/<name> -f base=main -f body=…`) with a picture beside a photo from the same viewpoint, her figures beside the documented ones, and what is uncertain. Put the review file in the Claude project as before.
8. **Never merge, and never push to `main`.** Only the merge chat merges, one pull request at a time, on Randy's word. When it asks, or when `main` has moved on and you are still working, merge the newest `main` into your branch, run the check again and push the branch. If `tests/ships.json` clashes, take `main`'s and run `--update` again.
9. **Never publish** to the drawing-office page or the live page.
