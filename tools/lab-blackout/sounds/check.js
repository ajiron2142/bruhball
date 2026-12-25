// Presses every button on the real page and measures what comes out of the speaker line.
import { peek } from './page.js';
const $ = id => document.getElementById(id), rest = s => new Promise(r => setTimeout(r, s * 1000)), out = [], wrong = []; let ear = null;
addEventListener('error', e => wrong.push(e.message), true); addEventListener('unhandledrejection', e => wrong.push(String(e.reason)));
const say = s => { out.push(s); $('log').textContent = out.join('\n') + '\nerrors: ' + (wrong.join('; ') || 'none'); };
async function hear(s) { const d = new Float32Array(ear.fftSize), end = performance.now() + s * 1000; let peak = 0, sum = 0, n = 0, hits = 0, was = 0; while (performance.now() < end) { ear.getFloatTimeDomainData(d); let p = 0; for (const x of d) { p = Math.max(p, Math.abs(x)); sum += x * x; n++; } if (p > 0.03 && was <= 0.03) hits++; was = p; peak = Math.max(peak, p); await rest(0.03); } return `peak ${peak.toFixed(3)} level ${Math.sqrt(sum / n).toFixed(4)} heard ${hits}`; }
$('go').onclick = async () => {
  out.length = 0; const rows = [...document.querySelectorAll('#list button')], text = r => r.querySelector('i').textContent;
  rows[0].click(); const { ctx, main } = peek(); ear = ctx.createAnalyser(); ear.fftSize = 2048; main.connect(ear); await rest(0.2); rows[0].click(); await rest(0.8); say('sound engine ' + ctx.state);
  $('song').click(); $('only').click();
  for (const r of rows) { r.click(); const a = await hear(0.9); const b = await hear(5); r.click(); await rest(0.7); say(`${r.querySelector('strong').textContent}: taste ${a}, while he plays ${b}, stopped ${await hear(0.4)}`); }
  rows[0].click(); $('thud').click(); say('with landings ' + await hear(5)); $('all').click(); say('with everything ' + await hear(5)); $('song').click(); say('everything and the radio ' + await hear(6)); $('only').click(); rows[2].click(); await rest(1); say('switching: ' + rows.map(text).join(' ')); rows[2].click(); await rest(0.9); say('after the last stop ' + (await hear(0.5)) + ', done');
};
