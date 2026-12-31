'use strict'
// Draws the whole picture: five places, the hen, the rod, the line, the fish under water, the chicks. Needs data.js and fish.js.
// drawScene(g, w, h, v) is the only thing to call. It keeps no game state: it only remembers the last phase, to time splashes.
// Still parts are painted once per place and size into offscreen canvases (layout), the rest is drawn each frame.
const SCENE = (() => {
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x
  const mix = (a, b, f) => a + (b - a) * f
  const ease = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f) }
  const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const FONT = 'ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif'

  // sky and water: colours from top to bottom. strip: the open water seen from above, far to near. wave: height, length, speed.
  const LOOK = {
    pond:  { sky: ['#8fd3ea', '#cdeee0', '#fff3c9'], strip: ['#bfe6c4', '#7cc7a4'], water: ['#58ae92', '#358a7a', '#1f665f', '#154a48'], crest: '#e6ffe0', glint: '#f6ffe0', wave: [2.2, 90, 1.1], ray: .2, shade: '#0d3535', drop: '#e9fff4', post: ['#a9764a', '#7c5231'], bits: '#d9f2b0' },
    river: { sky: ['#3f9fe0', '#8fd0f3', '#e2f6fb'], strip: ['#a8e2ee', '#4db4d0'], water: ['#3da3c4', '#2583ac', '#17608a', '#104568'], crest: '#ffffff', glint: '#ffffff', wave: [2.8, 70, 2.6], ray: .22, shade: '#0a2f4a', drop: '#ffffff', post: ['#b5835a', '#80583a'], bits: '#d8f4ff' },
    lake:  { sky: ['#a9b6cc', '#d3d0da', '#f6dfd3'], strip: ['#dfd8d9', '#a9b9c3'], water: ['#87a3b0', '#658797', '#456878', '#2f4e5e'], crest: '#f7f3f0', glint: '#fff3e8', wave: [1.4, 120, .7], ray: .1, shade: '#1b3543', drop: '#f6fbff', post: ['#8d8078', '#655a55'], bits: '#e6eef0' },
    sea:   { sky: ['#5b4b9a', '#ee7f7c', '#ffd58a'], strip: ['#f7a873', '#2f9d9f'], water: ['#1f9197', '#117585', '#0b546f', '#083a56'], crest: '#fff0d0', glint: '#ffe9a8', wave: [6, 170, 1.25], ray: .16, shade: '#062c44', drop: '#fff6e0', post: ['#9b6a52', '#6b4540'], bits: '#bff0e4' },
    deep:  { sky: ['#070a24', '#141a4a', '#3a3676'], strip: ['#2c3478', '#1b2a63'], water: ['#172a63', '#10204f', '#0a1537', '#050a20'], crest: '#7fe8ff', glint: '#bfe9ff', wave: [2.8, 130, .9], ray: .05, shade: '#3c5cae', drop: '#9ff4ff', post: ['#5a4a68', '#3a304c'], bits: '#7ff5ff' },
  }

  // ---- small shapes
  const canvas = (w, h, s) => { const c = document.createElement('canvas'); c.width = max(1, Math.ceil(w * s)); c.height = max(1, Math.ceil(h * s)); const g = c.getContext('2d'); g.scale(s, s); return [c, g] }
  const sprites = {}
  const sprite = (key, w, h, paint) => { if (!sprites[key]) { const [c, g] = canvas(w, h, 1); paint(g, w, h); sprites[key] = c } return sprites[key] }
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`
  const glow = color => sprite('glow' + color, 128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 62); for (const [f, a] of [[0, 1], [.35, .42], [.7, .1], [1, 0]]) q.addColorStop(f, rgba(color, a)); g.fillStyle = q; g.fillRect(0, 0, 128, 128) })
  const shine = (g, color, x, y, rx, ry, a) => { g.globalAlpha = a; g.drawImage(glow(color), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1 }
  const fogBank = () => sprite('fog', 256, 64, (g, w, h) => { const r = random(4); for (let i = 0; i < 26; i++) { const x = mix(50, w - 50, r()), y = mix(24, 40, r()), s = mix(18, 46, r()); g.globalAlpha = .16; g.drawImage(glow('#ffffff'), x - s, y - s * .5, s * 2, s) } })
  const rayBeam = () => sprite('ray', 32, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,235,1)'); q.addColorStop(1, 'rgba(255,255,235,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(.5, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h) })
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fill() }
  const oval = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, max(0, rx), max(0, ry), a, 0, TAU); g.fill() }
  const poly = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill() }
  const box = (g, x, y, w, h, r) => { r = min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
  const cloud = (g, x, y, s, color, a = 1) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); for (const [dx, dy, r] of [[-1, 0, .42], [-.45, -.3, .55], [.2, -.42, .66], [.75, -.12, .48], [1.15, .06, .32]]) { g.moveTo(x + dx * s + r * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU) } g.rect(x - s, y, s * 2.15, s * .4); g.fill(); g.globalAlpha = 1 }
  const ridge = (g, w, base, high, len, seed, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(-5, base + 2); for (let x = -5; x <= w + 12; x += 6) g.lineTo(x, base - high * (.62 + .25 * sin(x / len + seed) + .13 * sin(x / len * 2.3 + seed * 3))); g.lineTo(w + 12, base + 2); g.closePath(); g.fill() }
  const pine = (g, x, base, h, color) => { g.fillStyle = color; g.fillRect(x - h * .03, base - h * .15, h * .06, h * .16); for (let i = 0; i < 4; i++) { const y = base - h * (.08 + i * .2), r = h * (.25 - i * .05); poly(g, x - r, y, x, y - h * .36, x + r, y) } }
  const tree = (g, x, base, s, a, b) => { g.fillStyle = '#6b4a35'; g.fillRect(x - s * .07, base - s * .6, s * .14, s * .62); g.fillStyle = a; dot(g, x, base - s * .95, s * .45); dot(g, x - s * .36, base - s * .72, s * .3); dot(g, x + s * .36, base - s * .72, s * .32); g.fillStyle = b; dot(g, x - s * .1, base - s * 1.08, s * .26) }
  const rock = (g, x, y, s, a, b) => { g.fillStyle = a; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s * .9, y - s * .7, x - s * .1, y - s * .75); g.quadraticCurveTo(x + s * .9, y - s * .65, x + s, y); g.closePath(); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(x - s * .7, y - s * .32); g.quadraticCurveTo(x - s * .5, y - s * .68, x, y - s * .68); g.quadraticCurveTo(x + s * .3, y - s * .6, x + s * .1, y - s * .5); g.quadraticCurveTo(x - s * .4, y - s * .5, x - s * .7, y - s * .32); g.fill() }

  // ---- the still picture of each place. L: the measures. k: height of the visible sky. b: the far bank.
  const LAND = {
    pond(g, L, r) {
      const { w, yH: b, k } = L
      shine(g, '#fffbe0', w * .8, b - k * .72, k * .55, k * .55, .9); g.fillStyle = '#fffdf0'; dot(g, w * .8, b - k * .72, k * .1)
      ridge(g, w, b, k * .5, 95 + w * .05, 1.2, '#b4dcb6'); ridge(g, w, b, k * .34, 70 + w * .05, 3.4, '#8cc78c')
      const x = w * .62, y = b - k * .22, s = k * .15 // the barn
      g.fillStyle = '#c9503f'; g.fillRect(x - s * .6, y - s * .55, s * 1.2, s * .9); g.fillStyle = '#a83c31'; poly(g, x - s * .72, y - s * .5, x - s * .42, y - s * .95, x, y - s * 1.2, x + s * .42, y - s * .95, x + s * .72, y - s * .5); g.fillStyle = '#fff3e0'; g.fillRect(x - s * .2, y - s * .25, s * .4, s * .6); g.fillStyle = '#a83c31'; g.fillRect(x - s * .15, y - s * .2, s * .3, s * .55)
      ridge(g, w, b, k * .2, 60 + w * .04, 5, '#6cb26c')
      for (const [f, z] of [[.42, .3], [.5, .24], [.8, .3], [.9, .42], [1, .36]]) tree(g, w * f, b - k * .03, k * z, '#4e9a56', '#76bd68')
      g.fillStyle = '#5aa552'; g.beginPath(); g.moveTo(0, b + 3); for (let i = 0; i <= w; i += 5) g.lineTo(i, b - 3 - r() * k * .035); g.lineTo(w, b + 3); g.fill()
      { const x = w * .71, s = max(15, k * .13); g.fillStyle = '#7c5231'; g.fillRect(x - 1.5, b - s * 1.1, 3, s * 1.1); g.fillStyle = '#f4dfb4'; g.fillRect(x - s, b - s * 1.75, s * 2, s * .8); g.fillStyle = '#6b4a35'; g.font = `700 ${s * .36}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NO FISHING', x, b - s * 1.33, s * 1.8); g.strokeStyle = '#d8402f'; g.lineWidth = max(1.5, s * .1); g.beginPath(); g.moveTo(x - s * .9, b - s * 1.2); g.lineTo(x - s * .46, b - s * 1.48); g.stroke() } // somebody crossed out the NO
    },
    river(g, L, r) {
      const { w, yH: b, k } = L
      for (const [x, y, s] of [[.2, .85, .14], [.62, .95, .11], [.95, .75, .15]]) cloud(g, w * x, b - k * y, k * s, '#ffffff', .85)
      const peak = (x, h, z, a, c) => { g.fillStyle = a; poly(g, x - z, b, x, b - h, x + z, b); g.fillStyle = c; poly(g, x, b - h, x + z, b, x + z * .15, b, x + z * .12, b - h * .45); g.fillStyle = '#fff'; poly(g, x, b - h, x - z * .3, b - h * .7, x - z * .14, b - h * .74, x - z * .04, b - h * .62, x + z * .1, b - h * .74, x + z * .3, b - h * .7) }
      const m = max(w, k * 1.6)
      peak(w * .36, k * .72, m * .3, '#9fb9d8', '#86a3c8'); peak(w * .98, k * .8, m * .34, '#9fb9d8', '#86a3c8'); peak(w * .68, k * .95, m * .36, '#8aa8cc', '#7292ba')
      ridge(g, w, b, k * .3, 50 + w * .05, 2, '#5f9a83')
      for (const [n, z, c, d] of [[1.6, .32, '#3f8069', .06], [1.1, .44, '#2b6655', 0]]) for (let i = 0, q = w / k * 7 * n; i < q; i++) { const x = (i + r()) / q * w; if (Math.abs(x - L.fall) > k * .17) pine(g, x, b - k * d * r(), k * z * mix(.65, 1.1, r()), c) }
      g.fillStyle = '#6f7f86'; poly(g, L.fall - k * .2, b + 2, L.fall - k * .13, b - k * .4, L.fall + k * .14, b - k * .42, L.fall + k * .22, b + 2); g.fillStyle = '#dff5fb'; poly(g, L.fall - k * .08, b + 2, L.fall - k * .055, b - k * .4, L.fall + k * .06, b - k * .41, L.fall + k * .09, b + 2)
      for (let i = 0; i < w / 26; i++) rock(g, r() * w, b + 3, mix(5, 13, r()), '#7d8d92', '#a3b2b4')
    },
    lake(g, L, r) {
      const { w, yH: b, k } = L
      shine(g, '#fff0dc', w * .66, b - k * .5, k * .7, k * .7, .8); g.fillStyle = '#fff6ea'; dot(g, w * .66, b - k * .5, k * .13)
      ridge(g, w, b, k * .5, 80 + w * .06, .6, '#c3c5d2'); 
      for (const [z, c, n, f] of [[.3, '#b3bac8', 9, 0], [.42, '#97a5b4', 6, .5]]) { for (let i = 0, q = w / k * n; i < q; i++) { const x = (i + r()) / q * w; if (sin(x / w * 9 + f * 5) > -.35) pine(g, x, b, k * z * mix(.6, 1.1, r()), c) } const q = g.createLinearGradient(0, b - k * .22, 0, b); q.addColorStop(0, 'rgba(240,226,222,0)'); q.addColorStop(1, 'rgba(240,226,222,.85)'); g.fillStyle = q; g.fillRect(0, b - k * .22, w, k * .22 + 1) }
      const x = w * .9; g.fillStyle = '#7f909e'; oval(g, x, b + 2, k * .3, k * .05); for (const [d, z] of [[-.13, .44], [.02, .58], [.15, .4]]) pine(g, x + d * k, b, k * z, '#6f8391')
    },
    sea(g, L, r) {
      const { w, yH: b, k } = L, x = L.sun
      shine(g, '#ffe7a0', x, b - k * .08, k * .95, k * .8, .85)
      for (const [f, y, s, c] of [[.3, .78, .15, '#d8697f'], [.86, .86, .17, '#c65f86'], [.55, .6, .1, '#ffb28a'], [.98, .46, .12, '#ff9f86'], [.42, .4, .08, '#ffc79a']]) { g.save(); g.translate(w * f, b - k * y); g.scale(1.9, .55); cloud(g, 0, 0, k * s, c, .8); g.restore() }
      g.fillStyle = '#fff4c8'; g.save(); g.beginPath(); g.rect(0, 0, w, b); g.clip(); dot(g, x, b - k * .08, k * .17); g.restore()
      { const x = w * .93, s = k * .16; g.fillStyle = '#8c4f6a'; oval(g, x, b + 1, s * 1.1, s * .28); g.strokeStyle = '#6f3d5c'; g.lineWidth = max(2, s * .13); g.beginPath(); g.moveTo(x, b); g.quadraticCurveTo(x - s * .1, b - s * .8, x + s * .25, b - s * 1.4); g.stroke(); g.lineCap = 'round'; for (const a of [-2.9, -2.2, -1.2, -.3, .3]) { g.beginPath(); g.moveTo(x + s * .25, b - s * 1.4); g.quadraticCurveTo(x + s * .25 + cos(a) * s * .5, b - s * 1.75 + sin(a) * s * .2, x + s * .25 + cos(a) * s * .8, b - s * 1.3 + sin(a) * s * .25); g.stroke() } } // one small island, one palm
    },
    deep(g, L, r) {
      const { w, yH: b, k } = L
      g.save(); g.translate(w * .55, b - k * .7); g.rotate(-.5); for (let i = 0; i < 26; i++) shine(g, i % 3 ? '#6d6bd0' : '#b877c8', (r() - .5) * w * 1.3, (r() - .5) * k * .3, k * mix(.1, .3, r()), k * mix(.06, .16, r()), .13); g.restore()
      g.fillStyle = '#fff'; for (let i = 0; i < 60 + w * b / 2600; i++) { g.globalAlpha = mix(.25, .9, r()); dot(g, r() * w, r() * b, mix(.4, 1.1, r())) } g.globalAlpha = 1
      const x = w * .8, y = b - k * .66, s = k * .13; shine(g, '#c9d4ff', x, y, s * 4, s * 4, .55); g.fillStyle = '#f3f1dc'; dot(g, x, y, s); g.fillStyle = '#d9d8c8'; dot(g, x - s * .3, y - s * .25, s * .2); dot(g, x + s * .3, y + s * .3, s * .26); dot(g, x + s * .25, y - s * .45, s * .12)
      ridge(g, w, b, k * .1, 60 + w * .1, 2, '#1d2154')
    },
  }

  // ---- the still ground under water
  const GROUND = {
    pond(g, L, r) { bed(g, L, '#1c4f45', '#143d38', 5); for (let i = 0; i < L.w / 45; i++) rock(g, r() * L.w, L.floor + 4 + r() * 8, mix(5, 14, r()), '#2b6154', '#3d7a68'); const x = L.w * .8, y = L.floor + 2, s = L.hen * .2; g.fillStyle = '#7e8f86'; g.save(); g.translate(x, y); g.rotate(-.35); g.fillRect(-s * .5, -s, s, s * 1.3); g.fillStyle = '#a34f43'; g.fillRect(-s * .5, -s * .6, s, s * .6); g.restore() }, // a lost tin can
    river(g, L, r) { bed(g, L, '#1f5670', '#17445c', 4); for (let i = 0; i < L.w / 13; i++) rock(g, r() * L.w, L.floor + 6 + r() * 12, mix(6, 20, r()), ['#3a7088', '#2e6079', '#4a7f92'][i % 3], '#6699a8') },
    lake(g, L, r) { bed(g, L, '#33515f', '#263f4c', 6); const x = L.w * .72, y = L.floor + 5, s = L.hen * .5; g.strokeStyle = '#2b4653'; g.lineCap = 'round'; for (const [a, z, t] of [[-2.6, 1.3, .16], [-2, .7, .09], [-.6, .9, .11]]) { g.lineWidth = s * t; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * s * z * .5, y - s * .1, x + cos(a) * s * z, y + sin(a) * s * z * .7); g.stroke() } }, // a sunken branch
    sea(g, L, r) { bed(g, L, '#0d4a62', '#0a3a52', 9); for (let i = 0; i < L.w / 38; i++) { const x = r() * L.w, y = L.floor + 6 + r() * 6, s = mix(8, 20, r()), c = ['#8a4a6a', '#a8605a', '#3f7f86'][i % 3]; g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = s * .22; for (const a of [-2.2, -1.57, -.95]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * s * .8, y + sin(a) * s); g.stroke() } } },
    deep(g, L, r) { const { w, h, floor: f, D } = L; ridge(g, w, h, h - f + D * .34, 60, 1, '#0b1740'); bed(g, L, '#0a1436', '#070f2c', 8); for (let i = 0; i < w / 40; i++) { const x = r() * w, y = f + 3 + r() * 8; shine(g, ['#45f0d0', '#c46cff', '#5aa8ff'][i % 3], x, y, 13, 13, .55); g.fillStyle = '#d5fff6'; dot(g, x, y, 1.6) } },
  }
  function bed(g, L, a, b, high) { const { w, h, floor: f } = L; for (const [c, y, z, len, q] of [[a, 0, high * 1.5, 90, 2], [b, 14, high, 55, 5]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, f + y + z * (sin(x / len + q) * .7 + sin(x / len * 2.3) * .3)); g.lineTo(w + 8, h); g.fill() } }

  // ---- measures, still pictures and the fixed places of small things, made anew only when the place or size changes
  let L = null
  function layout(g, w, h, v) {
    const m = g.getTransform ? g.getTransform() : { a: 1, b: 0 }, s = clamp(Math.hypot(m.a, m.b) || 1, 1, 2)
    const top = Math.round(v.top || 0), bottom = Math.round(v.bottom || 0), key = [v.spot, w, h, top, bottom, s].join()
    if (L && L.key == key) return L
    const see = max(140, h - top - bottom), wide = w > see * 1.25, look = LOOK[v.spot] || LOOK.pond, r = random(v.spot.length * 77 + v.spot.charCodeAt(0))
    const hen = clamp(min(w * .28, see * .27), 50, 172), y0 = Math.round(top + see * (wide ? .52 : .42)), yH = Math.round(y0 - clamp(see * .085, 16, 62))
    const floor = h - bottom - see * .045, D = floor - y0, deck = Math.round(y0 - hen * .24), end = Math.round(hen * 1.12), bobX = Math.round(clamp(mix(end, w, wide ? .56 : .6), end + hen * .8, w - 40))
    L = { key, spot: v.spot, w, h, s, top, bottom, see, hen, y0, yH, floor, D, deck, end, bobX, look, k: max(60, yH - top), fall: w * .6, sun: w * .66, amp: look.wave[0] * clamp(hen / 105, .7, 1.4) }
    // small things
    const many = (n, f) => Array.from({ length: Math.round(n) }, (_, i) => f(i))
    L.glints = many(clamp(w / 22, 14, 44), () => ({ x: r(), d: r(), s: r(), q: r() }))
    L.bits = many(clamp(w * D / 7000, 12, 44), () => ({ x: r(), y: r(), s: r(), q: r() }))
    L.weeds = v.spot == 'deep' ? [] : many(clamp(w / 36, 8, 26), i => ({ x: (i + r()) / clamp(w / 36, 8, 26) * w, h: D * mix(.12, .34, r() ** 2) * (v.spot == 'river' ? .6 : 1), q: r() * 9, z: mix(3, 6, r()) * clamp(hen / 105, .8, 1.5) }))
    L.school = many(v.spot == 'deep' ? 0 : 7, i => ({ x: (i % 4) * 17 + r() * 8, y: (i % 3) * 12 + r() * 6, q: r() * 9 }))
    L.stars = many(16, () => ({ x: r() * w, y: r() * yH * .9, q: r() * 9 }))
    L.jelly = many(clamp(w / 95, 4, 9), i => ({ x: (i + .3 + r() * .5) / clamp(w / 95, 4, 9), y: .16 + .62 * ((i * .47 + r() * .3) % 1), s: hen * mix(.11, .24, r()), c: ['#5ff0e0', '#ff8ad8', '#a08cff', '#7fd0ff'][i % 4], q: r() * 9 }))
    // the picture
    const [back, b] = canvas(w, h, s)
    let q = b.createLinearGradient(0, 0, 0, yH); look.sky.forEach((c, i) => q.addColorStop(i / 2, c)); b.fillStyle = q; b.fillRect(0, 0, w, yH + 2)
    b.save(); LAND[v.spot](b, L, r); b.restore()
    const flat = L.amp * 1.7 + 2
    q = b.createLinearGradient(0, yH, 0, y0); q.addColorStop(0, look.strip[0]); q.addColorStop(1, look.strip[1]); b.fillStyle = q; b.fillRect(0, yH, w, y0 - yH + flat + 1)
    q = b.createLinearGradient(0, y0 + flat, 0, h - bottom); look.water.forEach((c, i) => q.addColorStop([0, .28, .68, 1][i], c)); b.fillStyle = q; b.fillRect(0, y0 + flat, w, h)
    b.save(); b.beginPath(); b.rect(0, yH, w, y0 - yH - L.amp * 1.5); b.clip()
    if (v.spot == 'sea') shine(b, '#ffd890', L.sun, y0 - 6, w * .22, y0 - yH + 10, .5)
    if (v.spot == 'deep') shine(b, '#9fb4ff', w * .8, y0 - 8, w * .16, y0 - yH, .4)
    b.restore()
    b.save(); GROUND[v.spot](b, L, r); b.restore()
    L.back = back; L.flat = flat; L.dock = dock(L, r)
    return L
  }

  // the dock with what lies on it
  function dock(L, r) {
    const { hen: z, deck, end, y0, h, s, look, spot } = L, x0 = -4, up = deck - z * .75, [c, g] = canvas(end + z * .4, h - up, s), [a, b] = look.post
    g.translate(0, -up)
    const post = (x, wide, from) => { g.fillStyle = b; g.fillRect(x, from, wide, h - from); g.fillStyle = a; g.fillRect(x, from, wide * .45, h - from) }
    post(z * .16, z * .1, deck); post(end - z * .2, z * .13, spot == 'sea' ? deck - z * .3 : deck)
    g.strokeStyle = b; g.lineWidth = z * .05; g.beginPath(); g.moveTo(z * .22, y0 + z * .3); g.lineTo(end - z * .15, deck + z * .06); g.stroke()
    g.globalCompositeOperation = 'source-atop'; let q = g.createLinearGradient(0, y0, 0, L.floor); q.addColorStop(0, rgba(look.water[0], .4)); q.addColorStop(.35, rgba(look.water[1], .72)); q.addColorStop(1, rgba(look.water[spot == 'sea' || spot == 'deep' ? 3 : 2], spot == 'sea' || spot == 'deep' ? 1 : .85)); g.fillStyle = q; g.fillRect(0, y0, end + z, h); g.globalCompositeOperation = 'source-over'
    if (spot == 'sea') { g.fillStyle = '#e9e2d0'; dot(g, end - z * .135, deck - z * .3, z * .085); g.fillStyle = '#5c8f7c'; for (let i = 0; i < 6; i++) dot(g, end - z * .19 + r() * z * .12, y0 + r() * z * .12, z * .02) }
    g.fillStyle = b; g.fillRect(x0, deck, end + 4, z * .1); g.fillStyle = a; g.fillRect(x0, deck, end + 4, z * .055)
    g.fillStyle = rgba(b, .8); for (let x = z * .17; x < end - 4; x += z * .19) g.fillRect(x, deck, max(1, z * .014), z * .055)
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x0, deck, end + 4, max(1, z * .012))
    const bucket = (x, c1, c2) => { g.fillStyle = c1; poly(g, x - z * .1, deck - z * .2, x + z * .1, deck - z * .2, x + z * .075, deck, x - z * .075, deck); g.fillStyle = c2; oval(g, x, deck - z * .2, z * .1, z * .025) }
    if (spot == 'pond') { bucket(z * .15, '#6fa3b8', '#3d6a7c'); g.strokeStyle = '#d98a94'; g.lineWidth = max(1.5, z * .02); g.lineCap = 'round'; g.beginPath(); g.moveTo(z * .13, deck - z * .2); g.quadraticCurveTo(z * .12, deck - z * .27, z * .17, deck - z * .25); g.stroke() }
    if (spot == 'river') { g.fillStyle = '#4e7a55'; box(g, z * .03, deck - z * .17, z * .27, z * .17, z * .03); g.fill(); g.fillStyle = '#e8c15a'; g.fillRect(z * .14, deck - z * .13, z * .05, z * .04) } // tackle box
    if (spot == 'lake' || spot == 'deep') { const x = z * .14; g.fillStyle = '#4b4450'; g.fillRect(x - z * .07, deck - z * .04, z * .14, z * .04); g.fillRect(x - z * .06, deck - z * .25, z * .12, z * .03); g.fillStyle = '#ffe08a'; box(g, x - z * .05, deck - z * .22, z * .1, z * .18, z * .03); g.fill(); g.strokeStyle = '#4b4450'; g.lineWidth = max(1.2, z * .015); g.beginPath(); g.arc(x, deck - z * .25, z * .06, Math.PI, TAU); g.stroke() }
    if (spot == 'sea') { const x = z * .15; g.lineWidth = z * .07; g.strokeStyle = '#fff4ea'; g.beginPath(); g.arc(x, deck - z * .15, z * .11, 0, TAU); g.stroke(); g.strokeStyle = '#e2533f'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, deck - z * .15, z * .11, i * TAU / 4, i * TAU / 4 + .7); g.stroke() } }
    return { c, y: up, w: end + z * .4, h: h - up }
  }

  // ---- water surface
  const surf = (x, t) => { const [, len, sp] = L.look.wave; return L.y0 + L.amp * (sin(x / len * 4 - t * sp) + .45 * sin(x / len * 9.1 - t * sp * 1.7 + 1)) }
  function wavePath(g, t, dy = 0) { const st = clamp(L.w / 60, 8, 16); g.moveTo(-4, surf(-4, t) + dy); for (let x = -4 + st; x < L.w + st; x += st) g.lineTo(x, surf(x, t) + dy) }

  // ---- small life above the water, far to near
  const bird = (g, x, y, s, f, color) => { g.strokeStyle = color; g.lineWidth = max(1.6, s * .16); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - s, y - f * s * .5); g.quadraticCurveTo(x - s * .45, y - s * .35 - f * s * .15, x, y); g.quadraticCurveTo(x + s * .45, y - s * .35 - f * s * .15, x + s, y - f * s * .5); g.stroke() }
  const ABOVE = {
    pond(g, t, v) {
      const { w, k, yH, y0, hen } = L
      for (let i = 0; i < 2; i++) cloud(g, ((i * .55 + .3 + t * .004) % 1.3 - .15) * w, yH - k * (.8 + i * .1), k * (.1 + i * .03), '#ffffff', .8)
      // the frog on its leaf, right at the front of the pond
      const x = w - hen * .3, y = surf(x, t) - 1, s = hen * .15, hop = v.still ? 0 : max(0, sin(((t % 9) - 7.6) / .6 * Math.PI)) * (t % 9 > 7.6 && t % 9 < 8.2 ? 1 : 0), puff = max(0, sin(t * 2.2)) ** 3
      g.fillStyle = '#3f8f4c'; oval(g, x, y, s * 2, s * .42); oval(g, x - s * 3.4, y - s * .8, s * 1.3, s * .26); g.fillStyle = '#6ab75a'; oval(g, x, y - s * .1, s * 1.9, s * .34); g.fillStyle = '#ffd3e4'; for (const a of [-2.6, -2, -1.57, -1.1, -.5]) oval(g, x - s * 3.4 + cos(a) * s * .4, y - s * 1.1 + sin(a) * s * .3, s * .36, s * .16, a)
      const f = y - s * .1 - hop * s * 3
      g.fillStyle = '#4f9d3a'; oval(g, x + s * .75, f - s * .35, s * .55, s * .35, -.4); oval(g, x - s * .6, f - s * .25, s * .4, s * .26, .4); g.fillStyle = '#72c04a'; oval(g, x, f - s * .65, s * .95, s * .7); g.fillStyle = '#e6f3b4'; oval(g, x - s * .4, f - s * .4, s * (.5 + puff * .16), s * (.36 + puff * .16))
      g.fillStyle = '#72c04a'; dot(g, x - s * .62, f - s * 1.25, s * .33); dot(g, x + s * .15, f - s * 1.3, s * .33); const shut = t % 4.3 < .16; g.fillStyle = '#fff'; if (!shut) { dot(g, x - s * .66, f - s * 1.27, s * .22); dot(g, x + s * .11, f - s * 1.32, s * .22); g.fillStyle = '#20301c'; dot(g, x - s * .72, f - s * 1.27, s * .12); dot(g, x + s * .05, f - s * 1.32, s * .12) }
      g.strokeStyle = '#2f6b2a'; g.lineWidth = max(1, s * .08); g.beginPath(); g.arc(x - s * .35, f - s * .9, s * .4, .3, 2.6); g.stroke()
      // dragonfly
      const p = t * .35, dx = w * (.58 + .2 * sin(p) + .05 * sin(p * 3.7)), dy = y0 - hen * (.75 + .3 * sin(p * 1.9)); g.strokeStyle = '#2f7fa8'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(dx - 5, dy); g.lineTo(dx + 9, dy + 2); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; const fl = v.still ? .8 : .5 + .5 * sin(t * 60); oval(g, dx - 2, dy - 4, 2.2, 6 * fl + 1, -.3); oval(g, dx + 2, dy - 4, 2.2, 6 * fl + 1, .3)
    },
    river(g, t, v) {
      const { w, k, yH, fall } = L
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = max(1.5, k * .012); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 9; i++) { const f = (t * .8 + i * .37) % 1, x = fall + (i / 8 - .5) * k * .11 * (1 + f * .4); g.moveTo(x, yH - k * .4 * (1 - f)); g.lineTo(x, yH - k * .4 * max(0, 1 - f - .14)) } g.stroke()
      for (let i = 0; i < 4; i++) { const f = (t * .25 + i / 4) % 1; shine(g, '#ffffff', fall + (i - 1.5) * k * .07, yH + 3 - f * k * .08, k * (.08 + f * .08), k * (.05 + f * .05), .75 * (1 - f)) }
      const a = t * .3; bird(g, w * .45 + cos(a) * k * .3, yH - k * .78 + sin(a) * k * .07, k * .06, .4 + .5 * sin(t * 1.3), '#2c4a63')
    },
    lake(g, t, v) {
      const { w, k, yH, y0, s } = L, p = (t * .012 + .45) % 1.4 - .2, x = p * w, u = k * .1, dip = sin(t * .5) * u * .12
      g.save(); g.beginPath(); g.rect(0, 0, w, yH + (y0 - yH) * .35); g.clip(); g.fillStyle = '#7c8fa0'; const by = yH + (y0 - yH) * .35 // somebody lives here
      for (let i = 0; i < 3; i++) oval(g, x - u * (1.7 + i * 1.5), by + dip * (i % 2 ? 1 : -1), u * .62, u * (.62 - i * .12)); g.strokeStyle = '#7c8fa0'; g.lineWidth = u * .34; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - u * .3, by + u); g.quadraticCurveTo(x + u * .1, by - u * .4, x, by - u * 1.25 + dip); g.stroke(); oval(g, x + u * .22, by - u * 1.35 + dip, u * .4, u * .22, .1); g.restore()
      const fog = fogBank(); for (const [y, z, a, sp] of [[-.34, .3, .5, 5], [-.1, .34, .85, -8], [.07, .3, .8, 12]]) { const wide = max(w * .9, k * 2.2), o = ((t * sp) % wide + wide) % wide; g.globalAlpha = a; for (let x = o - wide; x < w; x += wide) g.drawImage(fog, x - wide * .12, yH + y * k - k * z / 2, wide * 1.24, k * z) } g.globalAlpha = 1
    },
    sea(g, t, v) {
      const { w, k, yH, y0, look } = L, x = ((t * .006 + .42) % 1.3 - .15) * w, s = k * .13
      g.save(); g.translate(x, yH + 2 + sin(t * 1.1) * 1.5); g.rotate(sin(t * .9) * .05); g.fillStyle = '#7a3f63'; poly(g, -s * .6, 0, s * .7, 0, s * .45, s * .24, -s * .42, s * .24); g.fillStyle = '#fff1dc'; poly(g, s * .02, -s * 1.5, s * .02, -s * .1, s * .62, -s * .1); g.fillStyle = '#ffd1b0'; poly(g, -s * .06, -s * 1.3, -s * .06, -s * .1, -s * .5, -s * .1); g.restore()
      for (let i = 0; i < 3; i++) { const q = t * (.13 + i * .03) + i * 2.1; bird(g, w * (.55 + .36 * sin(q)), yH - k * (.4 + i * .17 + .06 * sin(q * 2.3)), k * (.075 - i * .012), v.still ? .5 : sin(t * 6 + i * 2) * (sin(t * .8 + i) > 0 ? 1 : .15) + .3, '#fff8ee') }
      for (let i = 0; i < 3; i++) { const f = (i + .5) / 3, y = mix(yH, y0, f), a = L.amp * (.35 + f * .6); g.fillStyle = ['rgba(240,140,110,.5)', 'rgba(150,130,130,.5)', 'rgba(45,150,155,.75)'][i]; g.beginPath(); g.moveTo(0, y0 + L.flat); for (let x = 0; x <= w + 16; x += 16) g.lineTo(x, y + a * sin(x / (50 + f * 60) - t * (.8 + f * .3) + i * 2)); g.lineTo(w + 16, y0 + L.flat); g.fill() }
    },
    deep(g, t, v) {
      const { w, k, yH } = L; g.fillStyle = '#fff'
      for (const s of L.stars) { g.globalAlpha = .45 + .55 * sin(t * 1.6 + s.q * 5); if (g.globalAlpha > .1) dot(g, s.x, s.y, 1.5) } g.globalAlpha = 1
      const f = (t % 11) / .9; if (f < 1 && !v.still) { const x = w * (.35 + .4 * f), y = yH - k * (.95 - .3 * f); const q = g.createLinearGradient(x, y, x - k * .3, y - k * .12); q.addColorStop(0, `rgba(255,255,255,${1 - f})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = q; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - k * .3, y - k * .12); g.stroke() }
    },
  }

  function glints(g, t) {
    const { w, yH, y0, look, spot } = L; g.strokeStyle = look.glint; g.lineCap = 'round'
    for (const s of L.glints) {
      const d = s.d, run = spot == 'river' ? .16 : .012, x = ((s.x + t * run * (.4 + d)) % 1.1 - .05) * w; let a = .5 + .5 * sin(t * (1 + s.s * 1.6) + s.q * 30), px = x
      if ((spot == 'sea' || spot == 'deep') && s.s > .4) px = (spot == 'sea' ? L.sun : w * .8) + (s.x - .5) * w * .26 * (.5 + d)
      a *= spot == 'lake' ? .3 : .75; if (a < .06) continue
      const len = mix(3, 15, d) * (.6 + s.s * .8) * (spot == 'river' ? 1.8 : 1), y = mix(yH + 3, y0 - 6, d)
      g.globalAlpha = a; g.lineWidth = mix(1, 2.4, d); g.beginPath(); g.moveTo(px - len, y); g.lineTo(px + len, y); g.stroke()
    }
    g.globalAlpha = 1
    if (spot == 'river') { const x = (t * .07 % 1.2 - .1) * w, y = y0 - 7 + sin(t * 2) * 1.5; g.fillStyle = '#e8893a'; oval(g, x, y, 7, 3, sin(t) * .5); g.strokeStyle = '#a85a20'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 5, y); g.stroke() }
  }

  // ---- under water, behind the fish
  function below(g, t, v) {
    const { w, y0, D, look, spot, floor, hen } = L
    if (look.ray) { const b = rayBeam(); for (let i = 0; i < 5; i++) { const x = w * (.16 + i * .2) + sin(t * .22 + i * 2) * 16, z = w * .09 + 22; g.save(); g.globalAlpha = look.ray * (.65 + .35 * sin(t * .5 + i * 1.7)); g.transform(1, 0, -.28 + .05 * sin(t * .2 + i), 1, x, y0 + L.amp + 2); g.drawImage(b, -z / 2, 0, z, D * .85); g.restore() } }
    g.lineCap = 'round'
    if (L.weeds.length) for (let n = 0; n < 2; n++) { g.strokeStyle = { pond: ['#2f7d5a', '#468f52'], river: ['#2b7a86', '#3a8f80'], lake: ['#48707a', '#5b8078'], sea: ['#1c7a76', '#7a4a72'] }[spot][n]; for (let i = n; i < L.weeds.length; i += 2) { const s = L.weeds[i], a = (sin(t * .9 + s.q) * .13 + (sin(s.q * 7) < 0 ? -1 : 1) * mix(.1, .2, s.q / 9)) * s.h + (spot == 'river' ? s.h * .4 : 0); g.lineWidth = s.z; g.beginPath(); g.moveTo(s.x, floor + 10); g.bezierCurveTo(s.x - a * 1.3, floor - s.h * .35, s.x + a * 1.5, floor - s.h * .6, s.x + a * .9, floor - s.h); g.stroke() } }
    if (L.school.length) { const x0 = (1.25 - (t * .035 + .3) % 1.5) * w, yy = y0 + D * (.62 + .05 * sin(t * .3)), z = hen * .075; g.fillStyle = look.shade; g.globalAlpha = .32; for (const s of L.school) { const x = x0 + s.x * hen / 90, y = yy + s.y * hen / 90 + sin(t * 2 + s.q) * 2; oval(g, x, y, z, z * .42); poly(g, x + z * .8, y, x + z * 1.6, y - z * .45, x + z * 1.6, y + z * .45) } g.globalAlpha = 1 }
    if (spot == 'deep') deepLife(g, t, v)
    g.fillStyle = look.bits
    for (const s of L.bits) { const up = spot == 'deep' ? .006 : .012 + s.s * .02, y = 1 - (s.y + t * up) % 1, x = s.x * w + sin(t * .6 + s.q * 20) * 6 + (spot == 'river' ? t * 22 % w : 0), a = min(1, y * 6) * (spot == 'deep' ? .35 + .6 * max(0, sin(t * 1.3 + s.q * 30)) : .3); g.globalAlpha = a; dot(g, x % w, y0 + 6 + y * (D - 6), (spot == 'deep' ? 1 : 1.3) + s.s * 1.6) }
    g.globalAlpha = 1
  }
  function deepLife(g, t, v) {
    const { w, y0, D } = L
    for (const j of L.jelly) {
      const beat = sin(t * 1.7 + j.q), x = j.x * w + sin(t * .17 + j.q) * w * .05, y = y0 + D * j.y + sin(t * .4 + j.q) * D * .03 - beat * j.s * .12, a = j.s * (1 + beat * .1), b = j.s * (.85 - beat * .1)
      shine(g, j.c, x, y, j.s * 3, j.s * 3, .42 + beat * .1); g.strokeStyle = j.c; g.globalAlpha = .6; g.lineWidth = max(1.1, j.s * .08); g.beginPath()
      for (let i = -2; i <= 2; i++) { const u = x + i * a * .36; g.moveTo(u, y); g.bezierCurveTo(u + sin(t * 2 + i + j.q) * a * .35, y + j.s * .8, u - sin(t * 2 + i + j.q) * a * .4, y + j.s * 1.5, u + sin(t * 1.4 + i) * a * .3, y + j.s * (2.1 - Math.abs(i) * .3)) } g.stroke()
      g.globalAlpha = .62; g.fillStyle = j.c; g.beginPath(); g.moveTo(x - a, y); g.bezierCurveTo(x - a, y - b * 1.5, x + a, y - b * 1.5, x + a, y); g.quadraticCurveTo(x + a * .66, y + b * .22, x + a * .33, y); g.quadraticCurveTo(x, y + b * .22, x - a * .33, y); g.quadraticCurveTo(x - a * .66, y + b * .22, x - a, y); g.fill()
      g.globalAlpha = .7; g.fillStyle = '#fff'; oval(g, x - a * .35, y - b * .65, a * .22, b * .13, -.5); g.globalAlpha = 1
    }
    // someone down there is watching
    for (let i = 0; i < 2; i++) { const f = (t * .11 + i * .5) % 1, n = Math.floor(t * .11 + i * .5); if (f > .5 || f % .24 < .012) continue; const x = w * (.3 + ((n * .37 + i * .29) % .62)), y = y0 + D * (.84 + .06 * i), a = min(1, f * 14, (.5 - f) * 14); g.globalAlpha = a; g.fillStyle = '#ffe98a'; oval(g, x - 6, y, 3.4, 4.4); oval(g, x + 6, y, 3.4, 4.4); g.fillStyle = '#1a1430'; dot(g, x - 6 - sin(t) * 1, y + .5, 1.6); dot(g, x + 6 - sin(t) * 1, y + .5, 1.6) }
    g.globalAlpha = 1
  }

  // ---- signs, splashes, bobber
  function burst(g, x, y, r, word, a, b, turn, ink = '#fff') {
    g.save(); g.translate(x, y); g.rotate(turn); g.font = `900 ${r * (word.length > 1 ? .62 : 1.3)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const rx = word.length > 1 ? max(r, g.measureText(word).width * .5 + r * .5) : r
    g.beginPath(); for (let i = 0; i < 24; i++) { const q = i / 24 * TAU, z = i % 2 ? .8 : 1.12; g.lineTo(cos(q) * rx * z, sin(q) * r * z) } g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .2; g.strokeStyle = b; g.stroke(); g.fillStyle = a; g.fill(); g.fillStyle = ink; g.fillText(word, 0, r * .05); g.restore()
  }
  const mem = { phase: '', spot: '', t: 0, ang: .8, bend: 0, dist: 1, turn: 0, reel: 0, near: 0, splash: [], snap: -9, x: 0 }
  const splash = (x, size, t) => { mem.splash.push({ x, size, t, q: Math.floor(t * 1000) % 9973 }); if (mem.splash.length > 9) mem.splash.shift() }
  function splashes(g, t, still) {
    const { hen, look } = L; mem.splash = mem.splash.filter(s => t - s.t < 1.5 && t >= s.t)
    for (const s of mem.splash) {
      const a = t - s.t, y = surf(s.x, t), u = hen * .34 * s.size
      rings(g, s.x, y, u * (.4 + a * 1.6), max(0, 1 - a / 1.4) * .9)
      if (still) continue
      const r = random(s.q), n = 8 + s.size * 6; g.fillStyle = look.drop; g.globalAlpha = clamp(1.5 - a * 1.4, 0, 1)
      for (let i = 0; i < n; i++) { const vx = (r() - .5) * u * 6, vy = -u * mix(2.2, 6, r()), px = s.x + vx * a, py = y + vy * a + u * 7.5 * a * a, z = max(1.2, u * mix(.035, .085, r())); if (py < y + 2) oval(g, px, py, z, z * 1.35) }
      if (a < .35) { const f = a / .35, hi = u * 1.5 * sin(f * Math.PI) ** .8; g.globalAlpha = .85 * (1 - f); g.beginPath(); for (let k = -2; k <= 2; k++) { // five tongues of water, each with a round drop at its tip
        const x = s.x + k * u * .24, tx = x + k * u * .26 * (.6 + f), ty = y - hi * [1, .82, .5][Math.abs(k)], b = u * .17, d = u * (k ? .075 : .095); g.moveTo(x - b, y + 2); g.quadraticCurveTo(x - b * .3, mix(y, ty, .55), tx - d * .8, ty); g.arc(tx, ty, d, Math.PI, TAU); g.quadraticCurveTo(x + b * .3, mix(y, ty, .55), x + b, y + 2) } g.fill() }
      g.globalAlpha = 1
    }
  }
  const rings = (g, x, y, r, a) => { if (a <= 0) return; g.strokeStyle = L.look.crest; g.lineWidth = 2; g.globalAlpha = a; g.beginPath(); g.ellipse(x, y, r, r * .2, 0, 0, TAU); g.stroke(); g.globalAlpha = 1 }
  function bobber(g, x, y, r, tilt, wet) { // y: its middle
    g.save(); g.translate(x, y); g.rotate(tilt); g.strokeStyle = '#3a2530'; g.lineCap = 'round'; g.lineWidth = r * .52; g.beginPath(); g.moveTo(0, -r * .8); g.lineTo(0, -r * 1.75); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = r * .3; g.stroke()
    g.fillStyle = '#3a2530'; dot(g, 0, 0, r * 1.14); g.fillStyle = '#fff'; dot(g, 0, 0, r); g.fillStyle = '#ff3b2f'; g.beginPath(); g.arc(0, 0, r, Math.PI, TAU); g.fill(); g.fillStyle = '#3a2530'; g.fillRect(-r, -r * .08, r * 2, r * .17); g.fillStyle = 'rgba(255,255,255,.8)'; dot(g, -r * .38, -r * .5, r * .2)
    if (wet > 0) { g.rotate(-tilt); g.globalAlpha = .5; g.fillStyle = L.look.water[0]; g.beginPath(); g.rect(-r * 1.3, r * (1.14 - wet * 2.3), r * 2.6, r * wet * 2.3); g.save(); g.clip(); dot(g, 0, 0, r * 1.18); g.restore() } g.restore()
  }
  function hook(g, x, y, s, t) { g.strokeStyle = '#e8edf0'; g.lineWidth = max(1.5, s * .18); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s * .7); g.arc(x - s * .35, y + s * .7, s * .35, 0, 2.6); g.stroke(); g.strokeStyle = '#ff9aa8'; g.lineWidth = max(2.4, s * .3); g.beginPath(); g.moveTo(x - s * .1, y + s * .95); g.quadraticCurveTo(x - s * (.8 + .2 * sin(t * 5)), y + s * 1.2, x - s * .7, y + s * (1.7 + .12 * sin(t * 4))); g.stroke() }

  // ---- hen, rod and line
  function rodPoints(x, y, len, ang, bend) { const p = [x, y], n = 11; for (let i = 0; i < n; i++) { const a = ang - bend * ((i + .5) / n) ** 1.6 * 1.45; x += cos(a) * len / n; y -= sin(a) * len / n; p.push(x, y) } return p }
  function rod(g, p, ang, z, hot, spin) {
    const n = p.length / 2 - 1; g.lineCap = 'round'
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { g.strokeStyle = k ? i % 4 == 3 ? '#ffe2a0' : hot > .75 && i > 5 ? '#ff6a4a' : '#d9823a' : '#3a2530'; g.lineWidth = z * (mix(.055, .018, i / n) + (k ? 0 : .026)); g.beginPath(); g.moveTo(p[i * 2], p[i * 2 + 1]); g.lineTo(p[i * 2 + 2], p[i * 2 + 3]); g.stroke() }
    const c = cos(ang), s = -sin(ang), x = p[0], y = p[1]; g.strokeStyle = '#3a2530'; g.lineWidth = z * .1; g.beginPath(); g.moveTo(x - c * z * .16, y - s * z * .16); g.lineTo(x + c * z * .08, y + s * z * .08); g.stroke(); g.strokeStyle = '#e9c08a'; g.lineWidth = z * .068; g.stroke()
    const rx = x + c * z * .1 - s * z * .075, ry = y + s * z * .1 + c * z * .075; g.fillStyle = '#3a2530'; dot(g, rx, ry, z * .078); g.fillStyle = '#7fd3e8'; dot(g, rx, ry, z * .056); g.strokeStyle = '#3a2530'; g.lineWidth = z * .026; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + cos(spin) * z * .1, ry + sin(spin) * z * .1); g.stroke(); g.fillStyle = '#fff'; dot(g, rx + cos(spin) * z * .1, ry + sin(spin) * z * .1, z * .03)
  }
  const heat = f => f < .45 ? '#ffffff' : f < .7 ? `rgb(255,${Math.round(mix(255, 214, (f - .45) / .25))},${Math.round(mix(255, 60, (f - .45) / .25))})` : `rgb(255,${Math.round(mix(214, 45, clamp((f - .7) / .25, 0, 1)))},${Math.round(mix(60, 40, clamp((f - .7) / .25, 0, 1)))})`
  function string(g, x1, y1, cx, cy, x2, y2, color, wide, a = 1) { g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.globalAlpha = a * .4; g.strokeStyle = L.spot == 'deep' ? '#04071c' : '#1d2b3a'; g.lineWidth = wide + 2.4; g.stroke(); g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = wide; g.stroke(); g.globalAlpha = 1 }
  const sizes = {}
  function fishLength(id) { // grows with the logarithm of the weight, so a whale fits the screen and a minnow can still be seen
    const f = FISH[id], z = sizes[id] || (sizes[id] = { l: .5 + .27 * (Math.log10((f.lb[0] + f.lb[1]) / 2) + 1), ...fishBox(id) })
    return min(L.hen * z.l, L.D * .6 / z.h)
  }
  const chickAt = i => { const { end, w, hen, y0, yH } = L, f = [.77, .31, .7, .1, .2, .44][i % 6], d = [.72, .55, .2, .8, .25, .85][i % 6], x = mix(end + hen * .3, w - hen * .2, f); return { x, d, s: max(26, hen * mix(.25, .36, d)), y: mix(yH + 4, y0 - 2, d) } }

  // a chick is redrawn ten times a second into a picture of its own: six of them would cost as much as all the rest
  function chickPicture({ i, s }, t) {
    const all = L.chicks || (L.chicks = []), n = Math.floor(t * 10 + i * .17); let p = all[i]
    if (!p) { const [c, g] = canvas(s * 1.3, s * 1.4, L.s); p = all[i] = { c, g, n: NaN, x: 0, y: 0 } }
    if (p.n != n) { p.n = n; p.g.clearRect(0, 0, s * 2, s * 2); p.g.save(); p.g.translate(s * .5, s * 1.15); const q = drawChick(p.g, s, n / 10 + i * 1.7, {}); p.g.restore(); if (q) { p.x = q.x; p.y = q.y } }
    return p
  }

  function draw(g, w, h, v) {
    layout(g, w, h, v); g.save(); g.lineJoin = 'round'
    const { hen: z, y0, D, deck, end, bobX, look, spot } = L, real = v.t, t = v.still ? 7.3 : real, still = v.still, phase = v.phase, ten = clamp(v.tension || 0, 0, 1), dist = v.dist == null ? 1 : v.dist
    const jump = mem.spot != spot || real < mem.t || real - mem.t > 1.5 || mem.key != L.key, dt = jump ? 0 : real - mem.t, was = mem.phase, r = max(8.5, z * .085)
    if (jump) { mem.splash = []; mem.snap = -9; mem.turn = 0 }
    // the phase changed: water moves
    if (!jump && was != phase) { if (phase == 'wait' && was == 'cast') splash(bobX, .8, real); if (phase == 'bite') splash(bobX, .7, real); if (phase == 'fight') splash(bobX, 1.3, real); if (phase == 'card') splash(end + z * .4, 1.8, real); if (was == 'fight' && phase != 'card') { mem.snap = real; splash(mem.x, 1.2, real) } }
    const tug = phase == 'fight' && ten > .5 && !still ? (ten - .5) * 2 : 0

    g.drawImage(L.back, 0, 0, w, h)
    if (spot != 'sea') glints(g, t)
    ABOVE[spot](g, t, v); if (spot == 'sea') glints(g, t)
    const crew = []; for (let i = 0; i < min(v.chicks || 0, 6); i++) crew.push({ i, ...chickAt(i) })
    crew.sort((a, b) => a.d - b.d)
    for (const c of crew) { const y = c.y + (surf(c.x, t) - y0) * (.4 + c.d * .6); g.fillStyle = rgba(look.water[1], .35); oval(g, c.x, y + 1, c.s * .75, c.s * .13); g.save(); g.translate(c.x, y); g.rotate(sin(t * 1.3 + c.i * 2) * .06); const q = chickPicture(c, t); g.drawImage(q.c, -c.s * .5, -c.s * 1.15, q.c.width / L.s, q.c.height / L.s); if (q.x) { const fx = q.x + c.s * .22; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(q.x, q.y); g.quadraticCurveTo(q.x + c.s * .08, q.y * .4, fx, 0); g.stroke(); g.fillStyle = '#ff5a44'; dot(g, fx, 0, max(1.6, c.s * .05)) } g.restore() }
    g.fillStyle = look.water[0]; g.beginPath(); wavePath(g, t); g.lineTo(w + 20, y0 + L.flat + 1); g.lineTo(-4, y0 + L.flat + 1); g.fill()
    below(g, t, v)

    floats(g, v, t)                                                            // behind the hen, the line and every sign: LET GO! must always be readable

    // where the rod wants to be
    let ang = .82, bend = .1
    if (phase == 'cast') { const p = v.p || 0; ang = p < .32 ? mix(.82, 2.25, ease(p / .32)) : p < .46 ? mix(2.25, .35, ease((p - .32) / .14)) : mix(.35, .78, ease((p - .46) / .5)); bend = p < .32 ? -.25 * ease(p / .32) : p < .46 ? -.5 : mix(.45, .05, ease((p - .46) / .25)) }
    else if (phase == 'wait') { ang = .76; bend = .08 + (v.nibble || 0) * .14 }
    else if (phase == 'bite') { ang = .72; bend = .5 }
    else if (phase == 'fight') { ang = 1 + ten * .2; bend = .22 + ten * .95 }
    else if (phase == 'card') { ang = 1.15; bend = .55 }
    if (jump || phase == 'cast') { mem.ang = ang; mem.bend = bend } else { const f = 1 - Math.exp(-dt * 14); mem.ang += (ang - mem.ang) * f; mem.bend += (bend - mem.bend) * f }
    if (phase == 'fight' && was == 'fight' && dt > 0) { const pull = (mem.dist - dist) / dt; mem.reel = pull > .004 ? 1 : max(0, mem.reel - dt * 6); mem.turn += mem.reel * dt * 15 - (pull < -.004 ? dt * 5 : 0) }
    mem.dist = dist

    // the hen decides where the hand is, so measure first and draw her after the dock
    const lean = -tug * .05 - (phase == 'fight' ? ten * .05 : 0) + (phase == 'cast' ? ((v.p || 0) < .32 ? -.1 * ease(v.p / .32) : .1 * (1 - ease((v.p - .32) / .5))) : 0), hx = z * .6 + (phase == 'fight' ? ten * z * .08 : 0) + tug * sin(t * 47) * 1.2, hy = deck + 1
    const mood = phase == 'card' ? 'happy' : phase == 'bite' ? 'excited' : phase == 'fight' ? ten > .6 || v.surge ? 'strain' : 'excited' : 'calm'
    const paintHen = () => { g.save(); g.translate(hx, hy); g.rotate(lean); const p = drawHen(g, z, t, { mood }); g.restore(); return p }

    // fish and the part of the line under water
    let mx = 0, my = 0, fishX = 0, fishY = 0, len = 0, tall = 0
    const id = v.fish && FISH[v.fish] ? v.fish : null, dark = !v.known
    if (id) { len = fishLength(id); tall = len * sizes[id].h }
    const lip = id && sizes[id].mouth || { x: -.5, y: 0 }
    const L1 = L.dock
    g.drawImage(L1.c, 0, L1.y, L1.w, L1.h)
    if (spot == 'lake' || spot == 'deep') shine(g, '#ffd98a', z * .14, deck - z * .13, z * .55, z * .5, .5 + .06 * sin(t * 5))
    const hand = paintHen(), hc = cos(lean), hs = sin(lean), px = hx + hand.x * hc - hand.y * hs, py = hy + hand.x * hs + hand.y * hc
    const pts = rodPoints(px, py, z * 1.12, mem.ang, mem.bend + tug * sin(t * 53) * .025), tx = pts[pts.length - 2], ty = pts[pts.length - 1]

    // the bright edge of the water
    g.strokeStyle = look.crest; g.globalAlpha = .85; g.lineWidth = 2.2; g.beginPath(); wavePath(g, t); g.stroke(); g.globalAlpha = .25; g.lineWidth = 3; g.beginPath(); wavePath(g, t, 5); g.stroke(); g.globalAlpha = 1

    if (phase == 'idle' || (phase == 'cast' && v.p < .4)) {
      const swing = phase == 'cast' ? -.7 * sin(v.p * 7) : sin(t * 1.4) * .1, l = z * .42, x = tx + sin(swing) * l, y = ty + cos(swing) * l
      if (real - mem.snap < 1.1) { const a = real - mem.snap, q = z * .5 * (1 - a * .3); g.strokeStyle = '#fff'; g.lineWidth = 2; g.globalAlpha = 1 - a / 1.2; g.beginPath(); g.moveTo(tx, ty); g.bezierCurveTo(tx + q, ty - q * .6, tx + q * .4 + sin(t * 20) * 6, ty + q * .9, tx + q * 1.1, ty + q * .3); g.stroke(); g.globalAlpha = 1; if (a < .8) burst(g, clamp(tx + z * .5, 60, w - 70), max(L.top + 34, ty - z * .1), max(17, z * .2) * (still ? 1 : min(1, a * 9)), 'SNAP!', '#ff7043', '#fff', -.1) }
      else { string(g, tx, ty, tx, (ty + y) / 2, x, y - r * 1.6, '#fff', 2); hook(g, x, y + r, r * .9, t); bobber(g, x, y, r, -swing, 0) }
    } else if (phase == 'cast') {
      const f = clamp((v.p - .4) / .6, 0, 1), sx = tx, x = mix(sx, bobX, f), y = mix(ty, y0, f * f) - sin(f * Math.PI) * z * .8
      string(g, tx, ty, mix(tx, x, .5), min(ty, y) - z * .12 * (1 - f) + f * z * .1, x, y, '#fff', 2); bobber(g, x, y, r, f * 9, 0)
    } else if (phase == 'wait' || phase == 'bite') {
      const n = phase == 'bite' ? 1 : v.nibble || 0, bite = phase == 'bite', wig = still ? 0 : sin(t * 17) * n, x = bobX + (bite && !still ? sin(t * 23) * 2.5 : 0), sy = surf(bobX, t), y = bite ? sy + r * (1.35 + (still ? 0 : .5 * sin(t * 15))) : sy - r * .15 + max(0, wig) * r * .7, deep = y0 + D * .27
      // a shadow comes to look
      if (n > .02) { const s = z * .5, u = x + s * .62 + (1 - n) * z * .9, a = bite ? .85 : .25 + .5 * n; g.globalAlpha = a; g.fillStyle = look.shade; oval(g, u, deep + r, s * .55, s * .21); poly(g, u + s * .42, deep + r, u + s * .85, deep + r - s * .24, u + s * .74, deep + r, u + s * .85, deep + r + s * .24); g.globalAlpha = 1 }
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y + r); g.lineTo(x + wig * 2, deep); g.stroke(); hook(g, x + wig * 2, deep, r, t)
      const slack = bite ? 0 : z * .3; string(g, tx, ty, (tx + x) / 2, (ty + y) / 2 + slack, x, y - r * 1.6, '#fff', 2)
      bobber(g, x, y, r, bite ? .35 : sin(t * 1.2) * .1 + wig * .2, bite ? 1 : .42)
      const every = bite ? .45 : 2.4, a = still ? .5 : t / every % 1; rings(g, x, sy + 1, r * (1 + a * (bite ? 4.5 : 2.6)), (1 - a) * (bite ? 1 : .45 + n * .5)); if (bite || n > .3) { const b = (a + .5) % 1; rings(g, x, sy + 1, r * (1 + b * 4), (1 - b) * .8) }
      if (bite) { const q = max(24, z * .27), b = still ? 1 : 1 + .1 * sin(t * 13); burst(g, clamp(x, q + 8, w - q - 8), max(L.top + q + 6, sy - q * 2.1 - r), q * b, '!', '#ffcf2e', '#fff', still ? 0 : sin(t * 11) * .08, '#c22a1e') }
    } else if (phase == 'fight' && id) {
      const f = max(0, dist), far = bobX + z * .1, near = end + z * .16, wild = v.surge && !still
      mx = mix(near, far, f) + (still ? 0 : sin(t * 1.9) * z * .04) + (wild ? sin(t * 21) * z * .05 : 0)
      my = clamp(mix(y0 + tall * .5 + z * .16, y0 + D * .52, min(f, 1.15)), 0, max(y0 + tall * .5 + 8, L.floor - tall * .45)) + (still ? 0 : sin(t * 2.7) * z * .05 + (wild ? sin(t * 26) * z * .07 : 0))
      fishX = mx - lip.x * len; fishY = my - lip.y * len
      shine(g, spot == 'deep' ? '#6fb0ff' : '#eafff4', fishX, fishY, len * .75, max(tall, len * .3) * 1.15, spot == 'deep' ? .4 : .34)
      g.save(); g.translate(mx, my); g.rotate((wild ? sin(t * 17) * .16 : sin(t * 2.3) * .05) + .1 * min(1, f)); g.translate(-lip.x * len, -lip.y * len); drawFish(g, id, len, t * (v.surge ? 2.6 : 1.3), dark ? { dark: true, color: look.shade } : {}); g.restore()
      if (dark) { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `900 ${clamp(tall * .55, 14, 40)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', min(fishX, w - 24), fishY) }
      // the line: slack and white, then tight, yellow, red and trembling
      const sag = (1 - ten) ** 2 * z * .4, cx = (tx + mx) / 2 + tug * sin(t * 71) * 2.6, cy = (ty + my) / 2 + sag + tug * cos(t * 67) * 2.6, color = heat(ten), wide = 2.2 + ten * 1.3
      let q = 0; for (let i = 0; i < 24; i++) { const a = i / 24, y = (1 - a) ** 2 * ty + 2 * a * (1 - a) * cy + a * a * my; if (y > y0) break; q = a } const ex = (1 - q) ** 2 * tx + 2 * q * (1 - q) * cx + q * q * mx, sy = surf(ex, t); mem.x = ex
      if (ten > .7) { g.globalAlpha = (ten - .7) * 1.6; g.strokeStyle = '#ff4a30'; g.lineCap = 'round'; g.lineWidth = wide + 7; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy, mx, my); g.stroke(); g.globalAlpha = 1 }
      string(g, tx, ty, cx, cy, mx, my, color, wide)
      g.fillStyle = color; dot(g, mx, my, wide * 1.2)
      bobber(g, ex, sy + r * (.1 + ten * .5), r, .3 + ten * .5, .5 + ten * .3)
      const a = still ? .5 : t * 1.6 % 1; rings(g, ex, sy + 1, r * (1.2 + a * 3), (1 - a) * .9)
      g.fillStyle = look.drop; for (let i = 0; i < (v.surge ? 12 : 5); i++) { const b = (t * (v.surge ? 1.5 : .7) + i * .31) % 1; g.globalAlpha = (1 - b) * .75; dot(g, mx - z * .07 + sin(i * 9 + t) * z * .08, mix(my, y0 + 4, b), 1.6 + (i % 3) * 1.1) } g.globalAlpha = 1
      if (v.surge) {
        if (!still && (real - (mem.last || -9) > .3 || real < mem.last)) { splash(ex + sin(t * 9) * z * .15, 1.35, real); mem.last = real }
        if (still) for (const k of [2.5, 4, 5.5]) rings(g, ex, sy + 1, r * k, .9)
        const q = max(22, z * .25) * (still ? 1 : 1 + .07 * sin(t * 15)); L.sign = [clamp(ex + z * .3, end + q * 1.7, w - q * 2.3), max(L.top + q * 1.3 + 4, y0 - q * 3.4), q]
      }
    } else if (phase == 'card' && id) {
      if (len < z * 1.05) { const x = tx + sin(t * 2.2) * 3, y = min(ty + z * .3, y0 - len * .55); string(g, tx, ty, tx, (ty + y) / 2, x, y, '#fff', 2.2); g.save(); g.translate(x, y); g.rotate(Math.PI / 2 + sin(t * 5) * .1); g.translate(-lip.x * len, -lip.y * len); drawFish(g, id, len, t * 1.6, {}); g.restore(); g.fillStyle = look.drop; for (let i = 0; i < 4; i++) { const b = (t * 1.1 + i / 4) % 1; g.globalAlpha = 1 - b; oval(g, x + (i - 1.5) * 4, mix(y + len, y0, b * b), 1.8, 3) } g.globalAlpha = 1 }
      else { const x = end + z * .14, y = y0 + tall * .22 + sin(t * 1.8) * 3; g.save(); g.translate(x + len / 2, y); g.rotate(.04 * sin(t * 1.5)); drawFish(g, id, len, t, {}); g.restore(); string(g, tx, ty, (tx + x) / 2, (ty + y) / 2, x + (lip.x + .5) * len, y + lip.y * len, '#fff', 2.2); rings(g, x + len * .4, y0 + 2, len * .55, .7) }
    }
    rod(g, pts, mem.ang, z, phase == 'fight' ? ten : 0, mem.turn)
    splashes(g, real, still)
    if (spot == 'pond') cattails(g, t)
    if (phase == 'fight' && v.surge && id) burst(g, ...L.sign, 'LET GO!', '#f0372a', '#fff', still ? -.05 : -.05 + sin(t * 13) * .05)
    mem.phase = phase; mem.spot = spot; mem.t = real; mem.key = L.key
    g.restore()
  }

  function cattails(g, t) { const { w, y0, hen: z, floor } = L; g.lineCap = 'round'; for (const [x, up, q] of [[-.05, 1.05, 0], [-.13, .7, 2], [.02, .8, 4]]) { const u = w + x * z, a = sin(t * .8 + q) * z * .05, y = y0 - up * z; g.strokeStyle = '#4c8a3c'; g.lineWidth = max(2, z * .03); g.beginPath(); g.moveTo(u, y0); g.quadraticCurveTo(u, y0 - up * z * .5, u + a, y); g.stroke(); g.globalAlpha = .35; g.beginPath(); g.moveTo(u, y0); g.quadraticCurveTo(u + z * .05, mix(y0, floor, .5), u - z * .06, floor + 14); g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#7a4a28'; g.lineWidth = z * .085; g.beginPath(); g.moveTo(u + a * .9, y + z * .06); g.lineTo(u + a * .72, y + z * .26); g.stroke() } }

  // what the chicks' fish say
  function floats(g, v, t) {
    if (!v.floats || !v.floats.length) return
    const { hen: z, w, top } = L, size = clamp(z * .13, 13, 18), put = []; g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const f of v.floats) {
      const a = min(1, f.age * 6, (4.2 - f.age) * 2); if (a <= 0) continue
      const c = chickAt(f.chick), tw = min(w - 16, g.measureText(f.text).width + size * 1.5), th = size * 1.8, x = clamp(c.x, tw / 2 + 6, w - tw / 2 - 6); let y = c.y - c.s * 1.35 - th * .6 - (v.still ? 8 : f.age * z * .11)
      for (let i = 0; i < 6; i++) { const o = put.find(o => Math.abs(o.x - x) < (o.w + tw) / 2 + 4 && Math.abs(o.y - y) < th + 3); if (!o) break; y = o.y - th - 4 } y = max(top + th * .6, y); put.push({ x, y, w: tw })
      g.globalAlpha = a; g.fillStyle = 'rgba(30,40,60,.22)'; box(g, x - tw / 2, y - th / 2 + 2, tw, th, th / 2); g.fill(); g.fillStyle = '#fffdf5'; box(g, x - tw / 2, y - th / 2, tw, th, th / 2); g.fill(); const u = clamp(c.x, x - tw / 2 + th * .6, x + tw / 2 - th * .6); poly(g, u - 5, y + th / 2 - 1, u + 5, y + th / 2 - 1, u, y + th / 2 + 6); g.fillStyle = '#4a3340'; g.fillText(f.text, x, y + 1, tw - size)
    }
    g.globalAlpha = 1
  }
  return { draw }
})()
function drawScene(g, w, h, v) { SCENE.draw(g, w, h, v) }
