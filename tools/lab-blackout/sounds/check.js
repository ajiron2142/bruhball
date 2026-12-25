// Presses every button on the real page and measures what comes out of the speaker line.
import { peek } from './page.js';
const $ = id => document.getElementById(id), rest = s => new Promise(r => setTimeout(r, s * 1000)), out = [], wrong = []; let ear = null;
addEventListener('error', e => wrong.push(e.message), true); addEventListener('unhandledrejection', e => wrong.push(String(e.reason)));
const say = s => { out.push(s); $('log').textContent = out.join('\n') + '\nerrors: ' + (wrong.join('; ') || 'none'); };
async function hear(s) { const d = new Float32Array(ear.fftSize), end = performance.now() + s * 1000; let peak = 0, sum = 0, n = 0; while (performance.now() < end) { ear.getFloatTimeDomainData(d); for (const x of d) { peak = Math.max(peak, Math.abs(x)); sum += x * x; n++; } await rest(0.03); } return [peak, Math.sqrt(sum / n)].map(x => x.toFixed(3)); }
const set = (id, v) => { if ($(id).checked !== v) $(id).click(); };
$('go').onclick = async () => {
  out.length = 0; const rows = [...document.querySelectorAll('#list button')], text = r => r.querySelector('i').textContent;
  rows[0].click(); const { ctx, main } = peek(); ear = ctx.createAnalyser(); ear.fftSize = 2048; main.connect(ear); await rest(0.3); rows[0].click(); say('sound engine ' + ctx.state + ' at ' + ctx.sampleRate);
  for (const r of rows) {
    const name = r.querySelector('strong').textContent; set('rat', false); set('wind', false); const t = performance.now(); r.click(); while (text(r) === 'Wait') await rest(0.05); const wait = performance.now() - t; await rest(0.6); const alone = await hear(3), only = rows.filter(x => text(x) === 'Stop').length;
    set('rat', true); set('wind', true); const mixed = await hear(5); r.click(); set('rat', false); set('wind', false); await rest(0.9); const after = await hear(0.5);
    say(`${name}: ready in ${wait.toFixed(0)} ms, alone peak ${alone[0]} level ${alone[1]}, with the game peak ${mixed[0]} level ${mixed[1]}, stopped ${after[0]}, playing at once ${only}`);
  }
  rows[1].click(); await rest(1); rows[2].click(); await rest(1); say('switching: ' + rows.map(text).join(' ')); rows[2].click(); await rest(0.9); say('after the last stop ' + (await hear(0.5))[0] + ', done');
};
