// Room sounds, all made here from filtered noise, the recorded voice, and an original piano piece that loops without a seam.
const CUES = { a: [0, 6.4], b: [6.85, 6.261], tv: [13.561, 4.806], desk3: [18.817, 5.862], c: [25.13, 6.154], d: [31.734, 4.181], e: [36.365, 4.95], f: [41.765, 4.231], g: [46.447, 7.232], h: [54.128, 4.51], i: [59.088, 4.776] };
const HI = {hm: [0, 1.758], ha: [2.208, 1.774], he: [4.432, 1.694], ask: [6.576, 2.008], pick: [9.034, 3.274], skip: [12.758, 4.033]};   // the greeting: morning, afternoon, evening, then the three lines after it
let ctx = null, out, room, noise, beds = {}, now = null, until = 0, mus = null, mg = null;
export const S = { on: false, mute: false }, M = { on: false };   // S: room sounds, M: the music
/* files come early, but are only opened after the first click: browsers keep all sound off until then */
const raw = {}, file = f => raw[f] ??= fetch('a/' + f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), ready = {}, buf = {};
const load = f => boot() ? ready[f] ??= file(f).then(b => ctx.decodeAudioData(b)).then(b => { buf[f] = b; }).catch(() => { delete ready[f]; }).finally(() => { delete raw[f]; }) : Promise.resolve();
export const early = (...l) => { for (const f of l) file(f).catch(() => { delete raw[f]; }); }, loadVoice = () => load('voice.mp3'), loadHello = () => load('hello.mp3');
export function boot() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => { }); return true; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
  out = ctx.createGain(); out.gain.value = .9; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -12; out.connect(lim).connect(ctx.destination); room = ctx.createGain(); room.connect(out);
  const n = ctx.sampleRate * 5, mk = f => { const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); f(d); const k = ctx.sampleRate * .25 | 0; for (let i = 0; i < k; i++) { const t = i / k; d[i] = d[i] * t + d[n - k + i] * (1 - t); } return b; };
  noise = { white: mk(d => { for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }), brown: mk(d => { let x = 0; for (let i = 0; i < n; i++) { x = (x + (Math.random() * 2 - 1) * .02) / 1.02; d[i] = x * 3.5; } }), drops: mk(d => { for (let k = 0; k < 420; k++) { const s = Math.random() * n | 0, l = 60 + Math.random() * 260, a = Math.random() ** 3, f = .10 + Math.random() * .35; for (let i = 0; i < l; i++) d[(s + i) % n] += a * Math.sin(i * f) * Math.exp(-i / l * 5); } }), crackle: mk(d => { for (let k = 0; k < 130; k++) { const s = Math.random() * n | 0, l = 20 + Math.random() * 160, a = Math.random() ** 4; for (let i = 0; i < l; i++) d[(s + i) % n] += a * (Math.random() * 2 - 1) * Math.exp(-i / l * 6); } }) };
  const bed = (name, parts) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(room); for (const [buf, type, freq, q, vol, rate] of parts) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise[buf]; s.loop = true; if (rate) s.playbackRate.value = rate; f.type = type; f.frequency.value = freq; f.Q.value = q; v.gain.value = vol; s.connect(f).connect(v).connect(g); s.start(); } return beds[name] = { g, v: 0 }; };
  bed('rain', [['white', 'highpass', 2600, .4, .10], ['white', 'bandpass', 900, .5, .07, .8], ['brown', 'lowpass', 260, .3, .30], ['drops', 'highpass', 700, .5, .55]]); bed('ac', [['brown', 'lowpass', 520, .4, .30], ['white', 'bandpass', 1500, .7, .012]]); bed('fan', [['brown', 'lowpass', 210, .7, .22]]); bed('fire', [['crackle', 'bandpass', 2100, .5, .9], ['brown', 'lowpass', 180, .5, .35]]); bed('sea', [['white', 'lowpass', 620, .3, .16], ['brown', 'lowpass', 200, .3, .25]]);
  const lfo = (b, hz, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.value = depth; const m = ctx.createGain(); beds[b].g.disconnect(); beds[b].g.connect(m).connect(room); m.gain.value = 1 - depth; o.connect(g).connect(m.gain); o.start(); }; lfo('fan', 2.6, .28); lfo('sea', .12, .45); return true;
}
/* levels follow what is switched on in the room */
export function beds_(st) {
  if (!ctx) return; const v = { rain: st.rain * .55, ac: st.ac ? .34 : 0, fan: [0, .16, .5][st.fan] || 0, fire: st.tv && st.ch === 1 ? .5 : 0, sea: st.tv && st.ch === 2 ? .5 : 0 }, k = S.on ? 1 : 0;
  for (const n in beds) { const x = v[n] * k; if (Math.abs(x - beds[n].v) > .004) { beds[n].v = x; beds[n].g.gain.setTargetAtTime(x, ctx.currentTime, .45); } } room.gain.setTargetAtTime((speaking() && S.on ? .35 : 1) * (M.on ? .4 : 1), ctx.currentTime, .25);
}
export function enable(v) { S.on = v; if (v) { S.mute = false; boot(); } else if (now) { now.g.gain.value = 0; } if (v && now) now.g.gain.value = 1; }
function hit(buf, type, f0, f1, dur, vol, q = .8, at = 0) { const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise[buf]; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .18); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3, dur + .05); }
function tone(f, dur, vol, at = 0) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02); }
export function foley(kind) {
  if (!S.on || !boot()) return;
  if (kind === 'open') { hit('white', 'bandpass', 700, 260, .09, .10, 1.2); hit('brown', 'lowpass', 420, 160, .9, .16, .5, .05); } else if (kind === 'close') { hit('brown', 'lowpass', 300, 200, 1.1, .12, .5); hit('white', 'bandpass', 420, 150, .10, .16, 1, 1.22); tone(88, .16, .20, 1.22); }
  else if (kind === 'slide') hit('brown', 'bandpass', 500, 260, .95, .55, .5); else if (kind === 'cloth') hit('white', 'bandpass', 1500, 3200, 1.9, .05, .5); else if (kind === 'click') { hit('white', 'highpass', 2400, 1800, .018, .22, .8); tone(1300, .02, .05); } else if (kind === 'beep') { tone(1760, .12, .05); tone(2350, .16, .045, .11); } else if (kind === 'shutter') { hit('white', 'highpass', 3000, 1800, .035, .25); hit('white', 'highpass', 2200, 1500, .05, .18, .8, .09); }
}
/* the voice: one file for the greeting, one for the tour. any: it may speak while the room sounds are off */
export const speaking = () => performance.now() < until;
export function say(key, any) {
  const f = HI[key] ? 'hello.mp3' : 'voice.mp3', c = HI[key] || CUES[key]; if (!c) return 0; hush(); until = performance.now() + c[1] * 1000 + 250; if (!buf[f] || !ctx) return c[1]; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[f]; g.gain.value = S.on || any ? 1 : 0; s.connect(g).connect(out); s.start(ctx.currentTime, Math.max(0, c[0] - .02), c[1] + .06); const me = now = { s, g }; s.onended = () => { if (now === me) now = null; }; if (g.gain.value) lift(.22); return c[1];
}
export function hush() { until = 0; if (now) { try { now.s.stop(); } catch { } now = null; lift(1.2); } }

/* the music: quiet, and quieter still while the voice speaks */
const LOOP = 1440 / 15.75, FULL = .42, LOW = .15;
function lift(sec) { if (!mg) return; const t = ctx.currentTime, talk = now && speaking(); mg.gain.cancelScheduledValues(t); mg.gain.setTargetAtTime(!M.on ? 0 : talk ? LOW : FULL, t, sec); if (M.on && talk) mg.gain.setTargetAtTime(FULL, t + (until - performance.now()) / 1000 + .2, 1.3); }
export async function music(v) {
  M.on = v; if (!v) { lift(.3); return; } S.mute = false; if (!boot()) return; await load('music.mp3'); if (!M.on || !buf['music.mp3']) return;
  if (!mus) { mus = ctx.createBufferSource(); mus.buffer = buf['music.mp3']; mus.loop = true; mus.loopStart = .25; mus.loopEnd = .25 + LOOP; mg = ctx.createGain(); mg.gain.value = 0; mus.connect(mg).connect(ctx.destination); mus.start(ctx.currentTime + .03, .5); } lift(1.5);
}
/* silent while the page is out of sight */
let hid = 0; document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { hid = performance.now(); ctx.suspend().catch(() => { }); } else { if (until > hid) until += performance.now() - hid; ctx.resume().catch(() => { }); } });
