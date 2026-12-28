// The welcome: a greeting that follows the visitor's clock, spoken after the first click, then the tour or the room itself.
// A link that ends in #room opens the room without it.
import { DESIGNS } from './data.js';
import * as S from './sound.js';
const $ = i => document.getElementById(i), el = $('welcome'), ui = $('ui'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, calm ? ms * .3 : ms)), q = s => el.querySelector(s), kids = () => [...ui.children].filter(e => e !== el);
let gone, ready, roomReady = false; const isReady = new Promise(r => ready = r);
export const W = {
  open: !!el, gone: new Promise(r => gone = r), progress(p) { if (W.open) q('#w-bar span').style.transform = `scaleX(${p})`; },
  ready(h) { roomReady = true; ready(h); W.progress(1); if (W.open) setTimeout(() => q('#w-bar').classList.add('gone'), 500); },
  drop() { if (!W.open) return; W.open = false; kids().forEach(e => { e.inert = false; }); el.remove(); gone('none'); }
};
if (el) {
  kids().forEach(e => { e.inert = true; }); S.early('music.mp3', 'hello.mp3'); try { S.S.mute = localStorage.getItem('room-music') === 'off'; } catch { }
  q('.wd').innerHTML = Object.entries(DESIGNS).map(([n, d]) => `<button type="button" data-wn="${n}"><span><img src="a/g${n}.jpg" alt="" width="540" height="360"></span><b>${d.name}</b><small>${d.sub}</small></button>`).join('');
  if (ui.dataset.ui === 'gallery') q('.tp').textContent = 'Play tour is always on the page.';   // there the button stands at the bottom
  let now = 'door', busy = false, hurry = null; const main = { door: 'enter', ask: 'tour' };
  const step = k => { now = k; el.dataset.step = k; for (const s of el.querySelectorAll('.ws')) { const on = s.dataset.s === k; s.classList.toggle('on', on); s.inert = !on; } el.focus({ preventScroll: true }); };
  const say = k => S.S.mute ? 0 : S.say(k, true) * 1000, pause = ms => Promise.race([wait(ms), new Promise(r => hurry = r)]);
  const sound = () => { const b = q('#w-sound'), on = !S.S.mute; b.setAttribute('aria-pressed', on); b.lastElementChild.textContent = on ? 'Sound on' : 'Sound off'; }; sound();
  const leave = async (how, ms) => { W.open = false; el.style.transitionDuration = calm ? '1ms' : ms + 'ms'; el.classList.add('out'); kids().forEach(e => { e.inert = false; }); $('view').focus({ preventScroll: true }); gone(how); await wait(ms + 80); el.remove(); };
  const DO = {
    async enter() {   // the first click: from here on the page may make a sound
      if (now !== 'door' || busy) return; busy = true; el.classList.add('said'); if (!S.S.mute) { S.boot(); S.music(true); S.early('voice.mp3'); await Promise.race([S.loadHello(), wait(1500)]); await pause(450); await pause(say('h' + el.dataset.part) + 180); } else await pause(200);
      step('ask'); busy = false; await pause(300); if (now === 'ask') say('ask');
    },
    tour() { if (now !== 'ask') return; step('pick'); say('pick'); }, back() { S.hush(); step('ask'); },
    skip() { if (!W.open || now === 'go') return; if (now !== 'door') say('skip'); leave('skip', 1500); },
    sound() { S.S.mute = !S.S.mute; sound(); if (S.S.mute) { S.hush(); S.music(false); } else if (now !== 'door' || busy) S.music(true); try { localStorage.setItem('room-music', S.S.mute ? 'off' : 'on'); } catch { } }
  };
  const pick = async (n, b) => {   // the chosen picture grows until it fills the screen, and the live room takes over from it
    if (now !== 'pick') return; S.hush(); $('w-name').textContent = DESIGNS[n].name; const im = q('#w-next'), a = b.firstElementChild.getBoundingClientRect(), o = el.getBoundingClientRect(), Wd = o.width, Hd = o.height, s = Math.max(a.width / Wd, a.height / Hd), ix = (Wd - a.width / s) / 2, iy = (Hd - a.height / s) / 2, r = parseFloat(getComputedStyle(b.firstElementChild).borderTopLeftRadius) || 0;
    im.src = n === 1 ? 'a/w1m.jpg' : `a/w${n}.jpg`; await Promise.race([im.decode().catch(() => { }), wait(900)]); im.hidden = false; step('go'); if (!S.S.mute) S.loadVoice();
    im.animate([{ transform: `translate(${a.left - o.left + a.width / 2 - Wd / 2}px,${a.top - o.top + a.height / 2 - Hd / 2}px) scale(${s})`, clipPath: `inset(${iy}px ${ix}px round ${r / s}px)` }, { transform: 'none', clipPath: 'inset(0px 0px round 0px)' }], { duration: calm ? 1 : 1250, easing: 'cubic-bezier(.62,.02,.16,1)', fill: 'backwards' });
    const t = performance.now(); if (!roomReady) q('#w-bar').classList.remove('gone'); const h = await isReady; let ok = true; if (h.now() !== n) { W.progress(0); q('#w-bar').classList.remove('gone'); ok = await h.design(n); } await wait(Math.max(0, 1900 - (performance.now() - t))); leave(ok ? 'tour' : 'fail', 1300); if (ok) { await wait(250); h.tour(); }
  };
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { hurry?.(); return; } if (b.dataset.wn) pick(+b.dataset.wn, b); else DO[b.dataset.w]?.(); });
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); if (now === 'pick') DO.back(); else DO.skip(); } else if (e.key === 'Enter' && e.target === el && main[now]) { e.preventDefault(); DO[main[now]](); } });
  /* the line under the two buttons changes while the pointer or the keyboard is on Skip */
  const s = q('[data-w=skip]'), n = q('.wn'), on = v => () => n.classList.toggle('sk', v); s.addEventListener('pointerenter', on(true)); s.addEventListener('pointerleave', on(false)); s.addEventListener('focus', on(true)); s.addEventListener('blur', on(false));
  if (window === window.parent) el.focus({ preventScroll: true });   // inside another page only a click may take the focus
}
