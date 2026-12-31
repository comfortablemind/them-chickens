'use strict'
// Every sound is made here, from a few soft notes and some filtered noise. Nothing plays before the first touch.
const SOUND = (() => {
  const KEY = 'fishing-sound'
  let on = true, ctx = null, out = null, hiss = null, lastReel = 0
  try { on = localStorage.getItem(KEY) != 'off' } catch {}

  function wake() {
    if (!on) return
    const A = window.AudioContext || window.webkitAudioContext
    if (!A) return
    try {
      if (!ctx) {
        ctx = new A()
        out = ctx.createGain(); out.gain.value = .9
        const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -16
        out.connect(soft); soft.connect(ctx.destination)
        hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const d = hiss.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      if (ctx.state != 'running') { const p = ctx.resume(); if (p) p.catch(() => {}) }
    } catch { ctx = null }
  }
  for (const e of ['pointerup', 'touchend', 'keydown', 'pointerdown']) addEventListener(e, wake, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => { if (ctx && document.hidden) { const p = ctx.suspend(); if (p) p.catch(() => {}) } })

  // one note: from f to f2 over its length, at seconds from now
  function note(f, at, len, vol, type = 'sine', f2 = f, into = out) {
    const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime + at
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2 != f) o.frequency.exponentialRampToValueAtTime(f2, t + len)
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + Math.min(.012, len / 4)); a.gain.exponentialRampToValueAtTime(.0001, t + len)
    o.connect(a); a.connect(into); o.start(t); o.stop(t + len + .02)
  }
  // wooden bar: a note with a short, higher knock on top
  const bar = (f, at, vol = .2, len = .5) => { note(f, at, len, vol); note(f * 4, at, len * .22, vol * .3) }
  function wash(at, len, vol, f, f2 = f, q = 1, type = 'bandpass') {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain(), t = ctx.currentTime + at
    s.buffer = hiss; s.loop = true; b.type = type; b.Q.value = q
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len)
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + len * .2); a.gain.exponentialRampToValueAtTime(.0001, t + len)
    s.connect(b); b.connect(a); a.connect(out); s.start(t, Math.random() * .5); s.stop(t + len + .02)
  }
  // a rooster, more or less
  function crow(at) {
    const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 1.4; b.connect(out)
    for (const [t, len, f, f2] of [[0, .13, 470, 620], [.17, .1, 600, 640], [.3, .2, 640, 860], [.52, .85, 900, 430]]) { note(f, at + t, len, .16, 'sawtooth', f2, b); note(f * 1.01, at + t, len, .09, 'square', f2 * 1.01, b) }
  }
  const G = 392, A = 440, C = 523.25, D = 587.33, E = 659.25, G2 = 784, A2 = 880, C2 = 1046.5, E2 = 1318.5
  const tune = (notes, gap, vol = .2) => notes.forEach((f, i) => bar(f, i * gap, vol, .55))

  const ALL = {
    cast() { wash(0, .32, .5, 700, 2600, .8) },
    plop() { note(420, 0, .13, .24, 'sine', 150); note(700, .07, .1, .1, 'sine', 1150); wash(0, .16, .06, 900, 500) },
    bite() { note(620, 0, .09, .26, 'triangle', 880); note(620, .13, .12, .26, 'triangle', 990) },
    reel(tight = 0) { const f = 900 + tight * 900; note(f, 0, .028, .05 + tight * .03, 'triangle', f * .7) },
    surge() { wash(0, .6, .6, 500, 1500, .7); note(150, 0, .4, .2, 'sine', 90) },
    snap() { note(1500, 0, .07, .2, 'triangle', 240); wash(0, .05, .2, 3000, 1500); note(300, .18, .16, .14, 'triangle', 262); note(262, .36, .3, .14, 'triangle', 185) },
    catch1() { tune([C, E], .1) },
    catch2() { tune([C, E, G2], .1) },
    catch3() { tune([G, C, E, G2], .11) },
    catch4() { tune([G, C, E, G2, C2], .12); note(C / 2, .48, 1.1, .12, 'triangle') },
    catch5() { tune([C, E, G2, E, A2, C2, E2], .13); note(C / 2, 0, .8, .12, 'triangle'); note(G / 2, .52, 1.4, .12, 'triangle') },
    catch6() {
      crow(0)
      for (const [f, at] of [[G, 1.5], [C, 1.66], [E, 1.82], [G2, 1.98], [E, 2.3], [G2, 2.46], [C2, 2.62], [E2, 3]]) bar(f, at, .2, .8)
      for (const f of [C / 2, E / 2, G]) note(f, 3, 2.2, .09, 'triangle')
    },
    cash() { bar(E2, 0, .09, .16); bar(E2 * 1.335, .07, .1, .4) },
    buy() { note(170, 0, .1, .26, 'triangle', 110); bar(G2, .07, .14, .22); bar(C2, .15, .14, .4) },
    chick() { note(2300, 0, .06, .035, 'sine', 2900); note(2500, .09, .07, .035, 'sine', 3100) },
    unlock() { tune([C, G2, D, A2, E, C2], .09, .15); note(C / 2, .1, 1.2, .11, 'triangle') },
  }

  return {
    get on() { return on },
    toggle() {
      on = !on
      try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch {}
      if (on) wake(); else if (ctx) { const p = ctx.suspend(); if (p) p.catch(() => {}) }
      return on
    },
    play(name, how) {
      if (!on || !ctx || ctx.state != 'running' || !ALL[name]) return
      if (name == 'reel') { if (ctx.currentTime - lastReel < .075) return; lastReel = ctx.currentTime }
      try { ALL[name](how) } catch {}
    },
  }
})()
