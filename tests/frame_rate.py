"""Makes one page that measures Surigao Strait's frame rate with the old and the new destroyers.
    python3 tests/frame_rate.py            writes superfiring-frame-rate.html; open it in Chrome and press the button.
Nothing is published and no game file changes. The old destroyers are the simple shapes the battle draws when a SMALL entry has no model."""
import re, sys, pathlib
G = pathlib.Path(__file__).resolve().parent.parent / 'game'
page, battle = ((G / n).read_text(encoding='utf8') for n in ('index.html', 'battle.js'))  # no sound.js: the test is silent
battle, n = re.subn(r"model:'(dd\w+)'", r"get model(){ return window.OLD_DD ? undefined : '\1'; }", battle)
if n != 3: sys.exit(f'expected 3 destroyer models in battle.js, found {n}')
tag = '<script src="battle.js"></script>'
if page.count(tag) != 1: sys.exit('battle.js tag not found once')
page = page.replace(tag, '<script>' + battle.replace('</script', '<\\/script') + '</script>')
TOOL = r"""<div id="ddfr" style="position:fixed;left:16px;top:16px;z-index:100000;width:460px;padding:16px;border-radius:10px;background:#10161c;color:#f2f4f2;font:15px/1.45 system-ui;box-shadow:0 8px 30px #0008">
<b>Surigao Strait: old and new destroyers</b><p id="ddt" style="margin:8px 0">Make the window as large as you play in, then press the button. It takes about two minutes. Leave this window in front.</p>
<button id="ddb" style="font:inherit;padding:8px 14px;border:0;border-radius:6px;background:#f2f4f2;color:#10161c;cursor:pointer">Measure</button><div id="ddo"></div></div>
<script>(() => { const $ = i => document.getElementById(i), wait = ms => new Promise(r => setTimeout(r, ms)), med = a => a.sort((x, y) => x - y)[a.length >> 1];
const VIEWS = [['Nine destroyers, near the leading one', S => S.ships.findIndex(u => u.name === 'USS Bryant'), 2.5, 0.25, 420], ['Close beside one destroyer', S => S.ships.findIndex(u => u.name === 'USS Robinson'), 2.2, 0.16, 130], ['The battle line', S => 0, 2.2, 0.18, 380]];
async function shots(B, N){ const gl = B.R.gl, px = new Uint8Array(4), a = [], one = () => { B.step(1, 0.008); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; for (let i = 0; i < Math.min(25, N); i++) one(); await wait(40); for (let i = 0; i < N; i++){ const t = performance.now(); one(); a.push(performance.now() - t); if (i % 10 === 9) await wait(20); } return med(a); }
async function live(B){ B.SC.manual = false; await wait(500); return new Promise(r => { let n = 0, t0 = 0; const f = t => { if (!t0) t0 = t; else n++; if (t - t0 < 4000) requestAnimationFrame(f); else { B.SC.manual = true; r(1000 * n / (t - t0)); } }; requestAnimationFrame(f); }); }
$('ddb').onclick = async () => { const B = window.__bsd, res = {}; $('ddb').disabled = true; $('ddo').textContent = '';
  try { const N = window.DDN || 60; B.setQuality(window.DDQ || 'ultra'); if (B.enterBattle) B.enterBattle();
    for (const [k, old] of [true, false, false, true].entries()){ window.OLD_DD = old; B.startBattle(B.scenarioSpec('surigao', 'A'), Object.assign({}, B.LEVELS.standard, {preset:'standard'}), 1); B.SC.manual = true; const S = B.BT.S; for (let i = 0; i < 40; i++) B.step(1, 0.008);
      for (const [name, pick, yaw, pitch, dist] of VIEWS){ $('ddt').textContent = `Round ${k + 1} of 4, ${old ? 'old' : 'new'} destroyers: ${name}`; B.BT.sel = pick(S); B.BT.cam = 'follow'; Object.assign(B.CAM, {yaw, pitch, dist, goal:null}); await wait(60); const ms = await shots(B, N), fps = await live(B); const r = res[name] = res[name] || {old:[], new:[]}; r[old ? 'old' : 'new'].push([ms, fps]); } }
    const m = (a, i) => a.reduce((s, x) => s + x[i], 0) / a.length, c = B.R.gl.canvas; let h = '<table style="width:100%;margin-top:10px;font-variant-numeric:tabular-nums"><tr><td></td><td align=right>old</td><td align=right>new</td></tr>';
    for (const [n, r] of Object.entries(res)) h += `<tr><td>${n}</td><td align=right>${m(r.old, 0).toFixed(1)} ms<br>${m(r.old, 1).toFixed(0)} fps</td><td align=right>${m(r.new, 0).toFixed(1)} ms<br>${m(r.new, 1).toFixed(0)} fps</td></tr>`;
    $('ddo').innerHTML = h + '</table>'; $('ddt').textContent = `Done. Ultra, ${c.width} × ${c.height}. "ms" is the time to draw one frame, "fps" is what the screen showed. Under 8.3 ms keeps up with a 120 Hz screen, under 16.7 ms with 60 Hz.`; window.DDR = res;
  } catch (e){ console.error(e); $('ddt').textContent = 'The test stopped: ' + e.message; } $('ddb').disabled = false; }; })();</script>"""
i = page.rfind('</body>')
page = page[:i] + TOOL + page[i:] if i > 0 else page + TOOL
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'superfiring-frame-rate.html'); out.write_text(page, encoding='utf8'); print('written:', out.resolve())
