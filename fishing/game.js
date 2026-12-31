'use strict';
// The rules, the saving and the panels. step(dt) moves time and holds every rule, draw() only shows, act(down) is the one control.
(() => {
  // ---- numbers to balance the game with
  const TUNE = {
    power: 1.28, speed: 1.18, reach: 2.7,           // rod strength per level; reel speed per level; reel levels a place asks for, times its number
    grip: [.35, 3],                               // the least and the most a fish's pull counts against the rod
    tight: [.28, .27], slack: .9,                 // tension per second while holding (fixed + by pull), and what letting go takes away
    soft: [.8, .5],                               // above this tension the line gives: it tightens only this much as fast
    quick: 1.2,                                   // no fish comes in with less than this many seconds of reeling
    drift: .25,                                   // how fast a fish swims out again, as a share of reeling it in
    tire: [26, 120],                              // seconds until a fish has hardly any fight left, so that no fight goes on for ever; the second is for The Great Roosterfish
    tired: .5,                                    // the line tightens only this much as fast on a fish that is worn out: a long fight ends in a long pull
    surge: { sign: .5, tight: 2.2, drift: 2, len: [.7, .13], gap: [3.5, .1] },    // the warning first; then harder, for longer and more often as the tier goes up
    cast: .8, wait: [2.4, 6], bait: .1, bite: 1.6, bait2: .11,   // seconds; bait: how much shorter the wait gets per level; bait2: how much the odds move
    price: [.7, .6],                              // the price at the smallest weight, and what the largest adds
    chick: 12, away: .5, longest: 7200,           // seconds per chick catch (its worth is in SPOTS); away: at this speed, for so long
    shy: 8,                                       // The Great Roosterfish starts out unseen, and gets likelier with every fish from its place, until this many make it as likely as its chance says
    lock: [.9, 4.8, 10],                          // seconds before a card takes any press: most; tiers 5 and 6, whose words take that long to arrive; the first letter from the Roosterfish, unless it is read to its end sooner
  }
  const KEY = 'fishing-save', KEEP = 200, NAME = 20
  const ids = Object.keys(FISH), places = Object.keys(SPOTS), kinds = Object.keys(GEAR)
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v
  const rnd = (a, b) => a + Math.random() * (b - a)
  const pick = a => a[Math.random() * a.length | 0]
  const whole = (v, max = 1e15) => typeof v == 'number' && isFinite(v) ? clamp(Math.floor(v), 0, max) : 0

  // ---- what is saved
  // twenty letters, and no emoji cut in half
  const cleanName = s => [...String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>{}]/g, '').replace(/[\ud800-\udfff]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME).join('').trim()
  const blank = () => ({ v: 1, began: false, cash: 0, spot: 'pond', spots: ['pond'], gear: { rod: 0, reel: 0, bait: 0, chick: 0 }, book: {}, kept: [], n: 0, snaps: 0, name: '', bag: {}, due: 0, last: Date.now() })
  // whatever is in the store, what comes out of here can be played
  function sound(o) {
    const s = blank()
    if (!o || typeof o != 'object') return s
    s.began = !!o.began; s.cash = whole(o.cash); s.n = whole(o.n); s.snaps = whole(o.snaps); s.due = whole(o.due); s.name = cleanName(o.name)
    if (typeof o.last == 'number' && isFinite(o.last)) s.last = o.last
    if (Array.isArray(o.spots)) s.spots = places.filter(k => k == 'pond' || o.spots.includes(k))
    if (s.spots.includes(o.spot)) s.spot = o.spot
    for (const k of kinds) s.gear[k] = whole(o.gear && o.gear[k], GEAR[k].max)
    for (const id of ids) { const b = o.book && o.book[id]; if (b && whole(b.n) > 0) s.book[id] = { n: whole(b.n), best: typeof b.best == 'number' && isFinite(b.best) ? Math.max(0, b.best) : 0 } }
    if (Array.isArray(o.kept)) s.kept = o.kept.filter(k => k && has(FISH, k.fish) && typeof k.text == 'string' && typeof k.lb == 'number' && isFinite(k.lb)).slice(0, KEEP).map(k => ({ fish: k.fish, lb: k.lb, text: k.text.slice(0, 4000) }))
    if (o.bag && typeof o.bag == 'object') for (const k of Object.keys(o.bag)) { const b = o.bag[k]; if (b && whole(b.of) && Array.isArray(b.left)) s.bag[k] = { of: whole(b.of), left: b.left.filter(i => Number.isInteger(i) && i >= 0 && i < b.of), last: Number.isInteger(b.last) ? b.last : -1 } }
    return s
  }
  // The game may be open in two tabs. The one that did something last has the say (mine), and the others follow it.
  // seen: the time of the save this tab knows. A later one in the store means that another tab has been playing.
  let seen, mine = false
  const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }
  function load() { const o = stored(); seen = o ? o.last : undefined; return sound(o) }
  function save() { S.last = seen = Date.now(); mine = true; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch {} }
  const newer = () => { const o = stored(); return !!o && o.last > (seen || 0) }
  const keep = () => { if (S.began && mine && !newer()) save() }              // for saves that nobody asked for
  const settle = () => { S.cash += S.due; S.due = 0 }                         // the fish that was still on its card

  let S = load()
  const R = {
    t: 0, title: !S.began, pause: false, phase: 'idle', p: 0, left: 0, rest: 0, wait: 0, fought: 0, hold: false, down: false,
    nibble: 0, tease: 0, tension: 0, dist: 1, surge: false, rush: null, next: 0, fish: null, card: null, lock: 0, unread: 0, armed: false, heed: 0, lost: 0,
    hooked: 0, floats: [], chicks: [], peep: 0, note: null, saved: 0, still: false, party: 0,
  }

  // ---- words
  const lbs = x => Math.round(x * 16) < 16 ? Math.max(1, Math.round(x * 16)) + ' oz' : (x < 10 ? String(Math.round(x * 10) / 10) : Math.round(x).toLocaleString('en-US')) + ' lb'
  const money = x => '$' + (x < 1e7 ? Math.floor(x).toLocaleString('en-US') : x < 1e9 ? (Math.floor(x / 1e4) / 100).toFixed(2) + ' million' : (Math.floor(x / 1e7) / 100).toFixed(2) + ' billion')
  // a shuffled bag: nothing comes twice before everything has come once
  function refill(bags, key, list) {
    const b = bags[key], last = b && b.of == list.length ? b.last : -1, left = list.map((_, i) => i)
    for (let i = left.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[left[i], left[j]] = [left[j], left[i]] }
    if (left.length > 1 && left[left.length - 1] === last) left.unshift(left.pop())
    return bags[key] = { of: list.length, left, last }
  }
  const bag = (bags, key, list) => bags[key] && bags[key].of == list.length ? bags[key] : refill(bags, key, list)
  function draws(bags, key, list, fits = () => true) {
    let b = bag(bags, key, list); if (!b.left.length) b = refill(bags, key, list)
    let i = b.left.length - 1; while (i > 0 && !fits(list[b.left[i]])) i--
    b.last = b.left.splice(i, 1)[0]
    return list[b.last]
  }
  const fill = (text, a) => text.replace(/\{(name|fish|n|wait|fight|lb)\}/g, (m, k, at) => {
    const s = String(a[k])
    return k == 'name' && /(^|[.!?:\n]["'\u201d\u2019)]*\s*)["'\u201c\u2018(]*$/.test(text.slice(0, at)) ? s.charAt(0).toUpperCase() + s.slice(1) : s
  })
  // typewriter quotes turn into printed ones
  const curl = s => s.replace(/(^|[\s(\[])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/(^|[\s(\[\u201c])'(?!\d|em\b|til\b|cause\b)/g, '$1\u2018').replace(/'/g, '\u2019')
  // nobody brags about two seconds
  const fits = line => !(R.fought < 5 && line.includes('{fight}')) && !(R.wait < 5 && line.includes('{wait}'))
  // A species' own line comes first, then about half the time until all of them have been heard. After that it draws on the lines of its tier,
  // and only when those have run out too does everything start over.
  function compliment(id, first) {
    const tier = FISH[id].tier, all = WORDS[tier], lines = k => (WORDS.only && WORDS.only[k]) || [], own = lines(id)
    const left = (key, list) => list.length && bag(S.bag, key, list).left.some(i => fits(list[i]))
    if (own.length && (first || FISH[id].alone)) return draws(S.bag, id, own, fits)
    const some = left(tier, all)
    if (left(id, own) && (!some || Math.random() < .5)) return draws(S.bag, id, own, fits)
    if (!some) { refill(S.bag, tier, all); for (const k of ids) if (FISH[k].tier == tier && S.bag[k] && !S.bag[k].left.length) refill(S.bag, k, lines(k)) }
    return draws(S.bag, tier, all, fits)
  }
  const tell = (text, secs = 4.5, aloud = '') => { R.note = { text: curl(text), left: secs, aloud } }   // aloud: said first to those who can't see the picture

  // ---- buying and going
  const cost = k => Math.round(GEAR[k].cost * Math.pow(GEAR[k].grow, S.gear[k]))
  const full = k => S.gear[k] >= GEAR[k].max
  const power = () => Math.pow(TUNE.power, S.gear.rod)
  const grip = id => clamp(FISH[id].pull / power(), TUNE.grip[0], TUNE.grip[1])
  const speed = spot => Math.pow(TUNE.speed, S.gear.reel - TUNE.reach * places.indexOf(spot))
  const inSpot = spot => ids.filter(id => FISH[id].spot == spot)
  const best = () => S.spots[S.spots.length - 1]
  const chickPays = () => SPOTS[best()].chick
  function buy(k) {
    if (!has(GEAR, k) || full(k) || S.cash < cost(k)) return false
    S.cash -= cost(k); S.gear[k]++; SOUND.play('buy'); save(); return true
  }
  function unlock(k) {
    if (!has(SPOTS, k) || S.spots.includes(k) || S.cash < SPOTS[k].cost) return false
    S.cash -= SPOTS[k].cost; S.spots = places.filter(p => p == k || S.spots.includes(p)); SOUND.play('unlock'); go(k); save(); return true
  }
  function go(k) {
    if (!S.spots.includes(k) || R.phase == 'fight' || R.phase == 'card') return false
    if (S.spot != k) { S.spot = k; R.phase = 'idle'; R.nibble = 0; R.floats.length = 0; R.rest = .3; save() }
    return true
  }
  // what the chicks brought in while nobody was looking
  function away(now = Date.now()) {
    const secs = clamp((now - S.last) / 1000, 0, TUNE.longest)
    S.last = now
    if (secs < 30 || !S.gear.chick) return 0
    const got = Math.floor(secs * TUNE.away * S.gear.chick * chickPays() / TUNE.chick)
    S.cash += got
    return got
  }

  // ---- the fishing
  function choose() {
    let list = inSpot(S.spot), w = SPOTS[S.spot].chance.map((c, i) => c * Math.pow(1 + TUNE.bait2 * S.gear.bait, i))
    if (S.n == 0) { list = ['minnow', 'bluegill']; w = [1, 1] }              // the first one is there to be caught
    else if (S.n < 3 && S.spot == 'pond') w = w.map((c, i) => FISH[list[i]].tier > 2 ? 0 : c)
    if (S.spot == 'deep' && !S.book.rooster) w = w.map((c, i) => list[i] == 'rooster' ? c * list.reduce((n, id) => n + (S.book[id] ? S.book[id].n : 0), 0) / TUNE.shy : c)
    let r = Math.random() * w.reduce((a, b) => a + b, 0)
    return list[w.findIndex(c => (r -= c) < 0)] || list[0]
  }
  const patience = () => (S.n == 0 ? 2.2 : rnd(TUNE.wait[0], TUNE.wait[1]) / (1 + TUNE.bait * S.gear.bait))
  function act(down) {
    R.down = down
    if (R.phase == 'fight') { R.hold = down; return }
    if (!down || R.title || R.pause) return
    if (R.phase == 'idle' && R.rest <= 0) { R.phase = 'cast'; R.p = 0; R.note = null; SOUND.play('cast') }
    else if (R.phase == 'bite') {
      const id = choose()
      Object.assign(R, { phase: 'fight', fish: id, hold: true, tension: .12, dist: 1, fought: 0, surge: false, rush: null, next: rest(FISH[id].tier) * .7, nibble: 0, note: null })
      for (const f of R.floats) f.age = Math.max(f.age, 3.8)                  // the chicks hush: all eyes on the line
      R.hooked++; SOUND.play('plop')
    }
  }
  const rest = tier => tier < 2 ? Infinity : rnd(.7, 1.3) * (TUNE.surge.gap[0] - TUNE.surge.gap[1] * (tier - 2)) + (tier == 2 ? 1 : 0)
  function snap() {
    R.phase = 'idle'; R.rest = .7; R.hold = R.surge = false; R.tension = 0; R.fish = null; R.heed = 3; R.lost++; S.snaps++; SOUND.play('snap')
    tell(pick(WORDS.snap) + (S.snaps < 3 || R.lost > 1 ? ' Let go when the bar gets red.' : ''), 6, 'The line snapped. ')
  }
  function land() {
    const id = R.fish, f = FISH[id], w = (Math.random() + Math.random()) / 2, lb = f.lb[0] + (f.lb[1] - f.lb[0]) * w, b = S.book[id]
    const isNew = !b, record = !!b && lb > b.best, raw = compliment(id, isNew)
    S.n++; S.book[id] = { n: (b ? b.n : 0) + 1, best: Math.max(lb, b ? b.best : 0) }
    const say = name => fill(curl(raw), { name, fish: f.name.replace(/^The /, '').toLowerCase(), n: S.n.toLocaleString('en-US'), wait: Math.max(2, Math.round(R.wait)), fight: Math.max(2, Math.round(R.fought)), lb: lbs(lb) })
    const text = say(S.name || 'friend'), price = Math.max(1, Math.round(f.price * (TUNE.price[0] + TUNE.price[1] * w)))
    S.kept.unshift({ fish: id, lb, text }); S.kept.length = Math.min(S.kept.length, KEEP)
    S.due = price                                                            // paid at the next visit if the page closes on an open card
    R.card = { fish: id, lb, price, text, share: say('friend'), isNew, record, tier: f.tier }
    R.phase = 'card'; R.lock = TUNE.lock[f.tier > 4 && !R.still ? 1 : 0]; R.unread = f.tier == 6 && isNew ? TUNE.lock[2] : 0; R.armed = false; R.hold = R.surge = false; R.tension = 0
    R.floats.length = R.lost = 0; if (R.heed) R.heed--
    if (f.tier == 6 && isNew) R.party = 1
    SOUND.play('catch' + f.tier); save()
  }
  function sell() {
    if (R.phase != 'card' || !R.armed) return false
    S.cash += R.card.price; S.due = 0
    R.phase = 'idle'; R.card = null; R.fish = null; R.rest = .3; SOUND.play('cash'); save(); return true
  }
  function chicks(dt) {
    while (R.chicks.length < S.gear.chick) R.chicks.push(rnd(.3, 1) * TUNE.chick)
    R.chicks.length = S.gear.chick
    R.peep -= dt
    for (let i = 0; i < R.chicks.length; i++) if ((R.chicks[i] -= dt) <= 0) {
      R.chicks[i] += rnd(.75, 1.25) * TUNE.chick; S.cash += chickPays()
      if (R.title || R.phase == 'card' || R.phase == 'fight') continue
      R.floats.push({ chick: i, text: fill(curl(draws(R.bag = R.bag || {}, 'c', WORDS[1])), { name: S.name || 'friend', fish: 'minnow', n: S.n, wait: 2, fight: 2, lb: '3 oz' }), age: 0 })
      if (R.peep <= 0) { R.peep = 7; SOUND.play('chick') }
    }
    for (const f of R.floats) f.age += dt
    while (R.floats.length && R.floats[0].age > 5) R.floats.shift()
  }
  function step(dt) {
    while (dt > 1 / 30 + 1e-9) { tick(1 / 30); dt -= 1 / 30 }
    if (dt > 0) tick(dt)
  }
  function tick(dt) {
    R.t += dt
    chicks(dt)
    if ((R.saved += dt) > 10) { R.saved = 0; keep() }
    if (R.title || R.pause) return
    if (R.note && (R.note.left -= dt) <= 0) R.note = null
    if (R.rest > 0) R.rest -= dt
    if (R.phase == 'cast') {
      if ((R.p += dt / TUNE.cast) >= 1) { R.p = 1; R.phase = 'wait'; R.wait = 0; R.left = patience(); R.tease = rnd(.8, 2); SOUND.play('plop') }
    } else if (R.phase == 'wait') {
      R.wait += dt; R.tease -= dt
      R.nibble = R.tease < 0 ? .35 * Math.abs(Math.sin(R.tease * 9)) : 0     // something is looking at the hook
      if (R.tease < -.7) R.tease = rnd(1.2, 2.6)
      if ((R.left -= dt) <= 0) { R.phase = 'bite'; R.nibble = 1; R.left = TUNE.bite * (S.n < 2 ? 2 : 1); SOUND.play('bite') }
    } else if (R.phase == 'bite') {
      R.wait += dt
      if ((R.left -= dt) <= 0) { R.phase = 'wait'; R.nibble = 0; R.left = rnd(1.2, 2.6); R.tease = 1; tell(pick(WORDS.miss), 3) }
    } else if (R.phase == 'fight') fight(dt)
    else if (R.phase == 'card') { R.lock -= dt; R.unread -= dt; if (R.lock <= 0 && R.unread <= 0 && !R.down) R.armed = true }
  }
  function fight(dt) {
    const f = FISH[R.fish], r = grip(R.fish), v = Math.min(speed(f.spot), f.time / TUNE.quick), T = TUNE.surge, fresh = Math.max(.1, 1 - R.fought / TUNE.tire[f.tier == 6 ? 1 : 0])
    R.fought += dt
    if (R.rush == null) { if ((R.next -= dt) <= 0) { R.rush = 0; R.surge = true; SOUND.play('surge') } }
    else if ((R.rush += dt) > T.sign + T.len[0] + T.len[1] * f.tier) { R.rush = null; R.surge = false; R.next = rest(f.tier) / fresh }
    const wild = R.surge && R.rush > T.sign
    if (R.hold) {
      R.dist -= dt * v / f.time
      R.tension += dt * (TUNE.tight[0] + TUNE.tight[1] * r) * (TUNE.tired + (1 - TUNE.tired) * fresh) * (wild ? T.tight : 1) * (R.tension > TUNE.soft[0] ? TUNE.soft[1] : 1)
      SOUND.play('reel', R.tension)
    } else {
      R.dist = Math.min(1.25, R.dist + dt * TUNE.drift * Math.min(1, v) * fresh / f.time * (wild ? T.drift : 1))
      R.tension -= dt * TUNE.slack
    }
    R.tension = clamp(R.tension, 0, 1)
    if (R.dist <= 0) { R.dist = 0; land() } else if (R.tension >= 1) snap()
  }

  // ==== the page
  const $ = id => document.getElementById(id)
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
  const cv = $('scene'), g = cv.getContext('2d', { alpha: false })
  const wide = matchMedia('(min-width:900px) and (min-height:481px)'), flat = matchMedia('(max-height:480px) and (orientation:landscape)')
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), finger = matchMedia('(pointer: coarse)')
  const V = {}
  let W = 0, H = 0, D = 1, top = 0, bottom = 0, tab = 'gear', open = false, shown = null

  function size() {
    W = cv.clientWidth; H = cv.clientHeight
    D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / Math.max(1, W * H)))
    const w = Math.max(1, Math.round(W * D)), h = Math.max(1, Math.round(H * D))
    if (cv.width != w || cv.height != h) { cv.width = w; cv.height = h }
    top = Math.round(Math.max($('hud').getBoundingClientRect().bottom, R.title ? $('by').getBoundingClientRect().bottom * .85 : 0))   // under the title the hen stands lower, so that her rod is clear of it
    bottom = wide.matches || flat.matches ? 0 : $('nav').offsetHeight
  }

  function draw() {
    if (!W) size()
    g.setTransform(D, 0, 0, D, 0, 0)
    Object.assign(V, { spot: S.spot, t: R.t, phase: R.phase, p: clamp(R.p, 0, 1), nibble: R.nibble, tension: R.tension, dist: R.dist, surge: R.surge, fish: R.fish, known: !!(R.fish && S.book[R.fish]), chicks: S.gear.chick, floats: R.floats, still: R.still, top, bottom })
    drawScene(g, W, H, V)
    show()
  }

  // ---- everything that follows the running state. It touches the page only where something has changed
  const was = {}
  const put = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v) } }
  let cashSeen = S.cash
  function show() {
    cashSeen = R.still || Math.abs(S.cash - cashSeen) < 1 ? S.cash : cashSeen + (S.cash - cashSeen) * .18
    put('cash', money(Math.round(cashSeen)), v => { $('cash').textContent = v })
    put('place', SPOTS[S.spot].name, v => { $('place').textContent = v })
    put('fight', R.phase == 'fight', v => { $('line').hidden = !v })
    if (R.phase == 'fight') {
      $('pull').style.transform = `translateX(${((R.tension - 1) * 100).toFixed(1)}%)`
      put('mood', R.surge ? 'run' : R.tension > .72 ? 'hot' : R.tension > .45 ? 'warm' : 'easy', v => { $('line').className = v })
    }
    const h = hint()
    put('hint', h.text, v => { $('hint').hidden = !v; $('hint').textContent = v; $('hint').classList.remove('in'); if (v) { void $('hint').offsetWidth; $('hint').classList.add('in') } })
    put('loud', !!h.loud, v => { $('hint').classList.toggle('loud', v) })
    if (R.note) put('told', R.note, n => say(n.aloud + n.text))
    put('aloud', R.phase == 'bite' ? 'Bite!' : R.phase == 'fight' && R.surge ? 'It\u2019s making a run. Let go.' : '', v => { if (v) say(v) })
    put('card', R.card, v => { document.body.classList.toggle('carded', !!v); v ? openCard(v) : closeCard() })
    put('armed', R.armed && !!R.card, v => { $('sell').setAttribute('aria-disabled', !v); $('pass').setAttribute('aria-disabled', !v); $('card').classList.toggle('armed', v); if (v && !$('panel').contains(document.activeElement)) $('sell').focus({ preventScroll: true }) })
    put('title', R.title, v => { $('title').hidden = !v; document.body.classList.toggle('titled', v); size(); fence() })
    const wants = kinds.some(k => !full(k) && S.cash >= cost(k)), far = places.some(k => !S.spots.includes(k) && S.cash >= SPOTS[k].cost)
    put('wants', wants, v => { $('tab-gear').classList.toggle('news', v) })
    put('far', far, v => { $('tab-places').classList.toggle('news', v) })
    put('money', S.cash, afford); put('busy', busy(), afford)
    if (R.party == 1) { R.party = 2; feathers() }
    if (faces.length) for (const f of faces) paint(f)
  }
  const press = () => finger.matches ? 'Tap' : 'Click or press Space'
  function hint() {
    if (R.title || R.phase == 'card') return { text: '' }
    if (R.phase == 'bite') return S.n < 4 || R.hooked < 3 ? { text: finger.matches ? 'Now! Tap!' : 'Now! Click or press Space!', loud: true } : { text: '' }
    if (R.phase == 'fight') {
      if (R.surge && (S.n < 25 || R.heed)) return { text: 'It\u2019s making a run. Let go!', loud: true }
      if (R.tension > .72 && (S.n < 4 || R.heed)) return { text: 'Let go, let go!', loud: true }
      if (S.n < 4) return { text: R.hold ? 'Keep holding. Watch the line.' : 'Hold to reel it in' }
      return { text: '' }
    }
    if (R.note) return { text: R.note.text }
    if (R.phase == 'idle') {
      if (S.n < 2) return { text: S.n ? press() + ' to cast again' : press() + ' to cast' }
      if (!kinds.some(k => S.gear[k]) && kinds.some(k => S.cash >= cost(k))) return { text: wide.matches ? 'You can afford something nice.' : 'You can afford something nice. Open Gear.' }
      if (S.spots.length == 1 && S.cash >= SPOTS.river.cost) return { text: 'You could go to Ripple River now. Open Places.' }
      return { text: '' }
    }
    if (R.phase == 'wait' && S.n < 2) return { text: 'Now you wait. That\u2019s most of fishing.' }
    return { text: '' }
  }
  function say(text) { $('say').textContent = ''; setTimeout(() => { $('say').textContent = text }, 60) }

  // ---- little pictures of fish. Those that swim are painted again with every frame
  let faces = []
  const WIDE = [0, .56, .68, .82, .94, .94, .94]                               // on the card a small fish looks small: how much of the width each tier may take
  function paint(f) {
    const c = f.cv, w = c.clientWidth, h = c.clientHeight, ratio = (devicePixelRatio > 1 ? 2 : 1) * (f.grand ? 1.5 : 1)
    if (!w || !h) return
    if (c.width != Math.round(w * ratio) || c.height != Math.round(h * ratio)) { c.width = Math.round(w * ratio); c.height = Math.round(h * ratio) }
    const x = c.getContext('2d'), len = Math.min(w * (f.wide || .94), h * .9 / Math.max(.05, fishBox(f.id).h))
    x.setTransform(ratio, 0, 0, ratio, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.translate(w / 2, h / 2)
    drawFish(x, f.id, len, f.swim && !R.still ? R.t : .4, f.o || {}); x.restore()
  }

  // ---- the card
  // each word gets a span so that the compliment arrives the way someone says it
  function speak(box, text, tier) {
    box.textContent = ''
    const paras = text.split(/\n\n+/), count = text.split(/\s+/).length, gap = R.still ? 0 : Math.min(.085, 3.2 / count)
    let i = 0
    paras.forEach((p, k) => {
      const e = make('p')
      if (tier == 6 && k == paras.length - 1) e.className = 'signed'
      for (const bit of p.split(/(\s+)/)) {
        if (!bit.trim()) { e.append(bit); continue }
        const s = make('span', '', bit); if (gap) s.style.animationDelay = ((tier > 4 ? 1.4 : .25) + i++ * gap).toFixed(2) + 's'; e.append(s)
      }
      box.append(e)
    })
  }
  function openCard(c) {
    const f = FISH[c.fish]
    $('card').className = 't' + c.tier; $('card').hidden = false
    $('who').textContent = f.name; $('lb').textContent = lbs(c.lb)
    $('mark').hidden = !(c.isNew || c.record); $('mark').textContent = c.isNew ? 'New!' : 'Record!'
    speak($('words'), c.text, c.tier); $('words').scrollTop = 0; more()
    $('sell').textContent = `Sell for ${money(c.price)}`; $('pass').textContent = 'Pass it on'
    $('fine').textContent = c.tier == 6 && c.isNew ? 'You did it. There is no greater fish. The game goes on.' : S.n == 1 ? 'Sell the fish. Keep the compliment.' : 'Off to a very nice aquarium.'
    faces = [{ cv: $('face'), id: c.fish, swim: true, wide: WIDE[c.tier], grand: c.tier > 4 }]
    fence(); $('card').focus({ preventScroll: true })
    say(`${f.name}, ${lbs(c.lb)}${c.isNew ? ', new' : c.record ? ', a record' : ''}. It says: ${c.text}`)
    if (wide.matches && (tab == 'fish' || tab == 'kept')) fillPanel()
  }
  // the text fades out where it goes on. Whoever has reached the end of the first Roosterfish letter may sell him
  const more = () => { const w = $('words'), rest = w.scrollHeight - w.scrollTop - w.clientHeight > 12; w.classList.toggle('more', rest); w.classList.toggle('less', w.scrollTop > 4); if (!rest) R.unread = 0 }
  function closeCard() { if ($('card').hidden) return; $('card').hidden = true; faces = []; $('feathers').textContent = ''; fence(); cv.focus({ preventScroll: true }) }
  async function pass() {
    if (!R.card || !R.armed) return
    const text = `\u201c${R.card.share}\u201d\n\nThis came from a fish: ${FISH[R.card.fish].name}, ${lbs(R.card.lb)}. It seemed like it was meant for you.\n${new URL('./', location.href).href}`
    if (navigator.share && finger.matches) { try { await navigator.share({ text }); $('pass').textContent = 'Passed on'; return } catch (e) { if (e && e.name == 'AbortError') return } }
    let ok = false
    try { await navigator.clipboard.writeText(text); ok = true } catch {
      const a = make('textarea'); a.value = text; a.className = 'off'; document.body.append(a); a.select()
      try { ok = document.execCommand('copy') } catch {}
      a.remove(); $('pass').focus({ preventScroll: true })
    }
    $('pass').textContent = ok ? 'Copied. Go make somebody\u2019s day.' : 'This browser won\u2019t let me copy'
    say($('pass').textContent)
  }
  function feathers() {
    if (R.still) return
    const box = $('feathers'); box.textContent = ''
    for (let i = 0; i < 34; i++) { const f = make('i'); f.style.cssText = `left:${rnd(-4, 100)}%;background:${pick(['#fff', '#fff', '#ffc02e', '#e5432d', '#2b8f8a'])};animation-duration:${rnd(5, 9).toFixed(1)}s;animation-delay:${rnd(0, 3.5).toFixed(1)}s;width:${rnd(9, 17) | 0}px`; box.append(f) }
  }

  // ---- the panels. fillPanel builds one from nothing; afford only changes what the cash decides
  const KIT = {
    rod: ['A stick', 'A nicer stick', 'Bamboo, mostly', 'A real rod', 'A rod with opinions', 'Grandpa\u2019s rod', 'The bendy one', 'A small crane', 'The unreasonable rod', 'The Rod'],
    reel: ['String on a can', 'A spool', 'A reel, squeaky', 'A reel, oiled', 'Sewing machine parts', 'A very fast reel', 'A winch', 'The whirligig'],
    bait: ['Bread', 'Nicer bread', 'A worm', 'A confident worm', 'Cheese, the good one', 'A tiny sandwich', 'A tiny buffet'],
    chick: ['No chicks yet', 'Pip', 'Pip and Dot', 'Pip, Dot and Gus', 'Four chicks, one plan', 'Five chicks, no plan', 'The whole fleet'],
  }
  const kit = k => KIT[k][k == 'chick' ? S.gear[k] : Math.min(KIT[k].length - 1, Math.round(S.gear[k] / GEAR[k].max * (KIT[k].length - 1) + (S.gear[k] ? .35 : 0)))]
  const HEAD = { gear: ['Gear', 'Bigger gear, bigger fish, longer compliments.'], places: ['Places', 'Farther out, the fish have more to say.'], fish: ['Fish book', ''], kept: ['Kept', ''] }
  let pays = []
  function button(price, label, f) {
    const b = make('button', 'pay'); b.type = 'button'; b.append(make('b', '', money(price))); b.setAttribute('aria-label', `${label}, ${money(price)}`)
    b.onclick = () => { if (f()) fillPanel() }
    pays.push({ b, price }); return b
  }
  const busy = () => R.phase == 'fight' || R.phase == 'card'
  function afford() {
    if (tab == 'places') $('sub').textContent = busy() ? 'One fish at a time. Finish with this one first.' : HEAD.places[1]
    for (const { b, price, place } of pays) { const can = S.cash >= price && !(place && busy()); b.setAttribute('aria-disabled', !can); b.style.setProperty('--near', (can ? 100 : price ? Math.min(100, Math.floor(S.cash / price * 100)) : 0) + '%') }
  }
  function verdict(k) {
    const pull = inSpot(k).map(id => FISH[id].pull).sort((a, b) => a - b)[1] / power(), reel = speed(k)
    return pull > 30 ? 'Your rod has asked not to go.' : pull > 8 ? 'Your rod laughed nervously.' : pull > 2.2 ? 'Your rod would not enjoy this.' : reel < .5 ? 'Bring a faster reel.' : pull > 1.3 ? 'A fair fight for your rod.' : 'Your rod can handle this.'
  }
  const BUILD = {
    gear(box) {
      const list = make('ul', 'tags')
      for (const k of kinds) {
        const li = make('li', 'tag'), a = make('div', 'about')
        a.append(make('h3', '', GEAR[k].name), make('p', 'now', kit(k)), make('p', 'what', GEAR[k].what))
        const pips = make('p', 'pips'); pips.setAttribute('aria-label', `Level ${S.gear[k]} of ${GEAR[k].max}`); pips.setAttribute('role', 'img')
        for (let i = 0; i < GEAR[k].max; i++) pips.append(make('i', i < S.gear[k] ? 'on' : ''))
        a.append(pips); li.append(a, full(k) ? make('span', 'done', 'As good as it gets') : button(cost(k), `Buy ${GEAR[k].name.toLowerCase()}, level ${S.gear[k] + 1}`, () => buy(k)))
        li.dataset.k = k; list.append(li)
      }
      box.append(list)
    },
    places(box) {
      const list = make('ul', 'signs')
      for (const k of places) {
        const own = S.spots.includes(k), here = S.spot == k, li = make('li', 'sign ' + k + (here ? ' here' : '')), a = make('div', 'about')
        const seen = inSpot(k).filter(id => S.book[id]).length
        a.append(make('h3', '', SPOTS[k].name), make('p', 'what', own ? `${seen} of ${inSpot(k).length} fish met` : verdict(k)))
        li.append(a)
        if (here) li.append(make('span', 'done', 'You are here'))
        else if (own) { const b = make('button', 'pay go', 'Go'); b.type = 'button'; b.setAttribute('aria-label', 'Go to ' + SPOTS[k].name); b.onclick = () => travel(go(k)); pays.push({ b, price: 0, place: true }); li.append(b) }
        else { li.append(button(SPOTS[k].cost, 'Unlock ' + SPOTS[k].name, () => travel(!busy() && unlock(k)))); pays[pays.length - 1].place = true }
        list.append(li)
      }
      box.append(list)
    },
    fish(box) {
      box.append(make('p', 'lead', `${Object.keys(S.book).length} of ${ids.length} met. ${S.n.toLocaleString('en-US')} caught in all.`))
      for (const k of places) {
        const own = S.spots.includes(k), list = make('ul', 'stamps')
        box.append(make('h3', 'shore', own ? SPOTS[k].name : 'Somewhere farther out'))
        for (const id of inSpot(k)) {
          const b = S.book[id], li = make('li', b ? 'stamp' : 'stamp not'), c = make('canvas'); c.setAttribute('aria-hidden', 'true')
          li.append(c, make('b', '', b ? FISH[id].name : '???'), make('span', '', b ? `${b.n.toLocaleString('en-US')} caught` : 'not met yet'), make('span', '', b ? `best ${lbs(b.best)}` : ''))
          list.append(li); stamps.push({ cv: c, id, o: b ? {} : { dark: true, color: '#2c6670' } })
        }
        box.append(list)
      }
      box.append(make('p', 'small', 'Every fish goes to a very nice aquarium.'))
    },
    kept(box) {
      const l = make('label', 'called', 'The fish call you'), i = make('input'); i.type = 'text'; i.maxLength = NAME; i.value = S.name; i.placeholder = 'friend'; i.autocomplete = 'off'; i.spellcheck = false
      i.oninput = () => { S.name = cleanName(i.value) }; i.onchange = () => { i.value = S.name; save() }; l.append(i); box.append(l)
      if (!S.kept.length) { box.append(make('p', 'lead', 'Nothing here yet. Catch a fish and it will say something nice. You can sell the fish. The compliment stays here.')); return }
      box.append(make('p', 'lead', S.kept.length >= KEEP ? `The newest ${KEEP} compliments. All true.` : S.kept.length == 1 ? 'One compliment. All yours.' : `${S.kept.length} compliments. All yours.`))
      const list = make('ol', 'notes')
      for (const k of S.kept) { const li = make('li', 'n' + FISH[k.fish].tier); for (const p of k.text.split(/\n\n+/)) li.append(make('p', '', p)); li.append(make('cite', '', `${FISH[k.fish].name}, ${lbs(k.lb)}`)); list.append(li) }
      box.append(list)
    },
  }
  let stamps = []
  function travel(ok) {
    if (!ok) { if (busy()) say($('sub').textContent); return false }
    if (!wide.matches) shut(); else fillPanel()
    return false
  }
  function fillPanel() {
    const box = $('inside'), at = box.scrollTop, focus = box.contains(document.activeElement) ? [...box.querySelectorAll('button,input')].indexOf(document.activeElement) : -1
    box.textContent = ''; pays = []; stamps = []
    $('head').textContent = HEAD[tab][0]; $('sub').textContent = HEAD[tab][1]
    BUILD[tab](box); afford()
    for (const s of stamps) paint(s)
    box.scrollTop = at
    if (focus >= 0) { const all = box.querySelectorAll('button,input'); (all[focus] || $('head')).focus({ preventScroll: true }) }
    for (const k of ['gear', 'places', 'fish', 'kept']) { const on = tab == k && (open || wide.matches); $('tab-' + k).setAttribute('aria-expanded', on); $('tab-' + k).classList.toggle('on', on) }
  }
  function choosePanel(k) {
    if (open && tab == k && !wide.matches) return shut()
    const fresh = tab != k || !(open || wide.matches); tab = k; open = !wide.matches   // beside the water it stands open anyway
    if (!wide.matches) { act(false); shown = $('tab-' + k) }
    arrange(); if (fresh) $('inside').scrollTop = 0
    if (!wide.matches) $('head').focus({ preventScroll: true })
  }
  function shut() { if (!open) return; open = false; arrange(); if (shown) { shown.focus({ preventScroll: true }); shown = null } }
  function arrange() {
    const see = open || wide.matches
    $('panel').hidden = !see; $('shade').hidden = !(open && !wide.matches); R.pause = open && !wide.matches; document.body.classList.toggle('shopping', R.pause)
    if (see) fillPanel(); else for (const k of ['gear', 'places', 'fish', 'kept']) { $('tab-' + k).setAttribute('aria-expanded', false); $('tab-' + k).classList.remove('on') }
    fence()
  }
  // what lies under the title or the card can't be reached by Tab or by a screen reader
  function fence() {
    const card = !!R.card, small = !wide.matches
    const sheet = open && small
    cv.inert = $('hud').inert = R.title || card || sheet
    $('panel').inert = R.title || (card && small); $('nav').inert = $('panel').inert || sheet
  }

  // ---- hands
  // Every new finger is a press. A palm that was resting there before the fish was hooked holds nothing; during a fight two thumbs may take turns.
  const downs = new Set()
  let key = null, real = false
  cv.addEventListener('pointerdown', e => { real = true; if (e.button) return; if (R.phase != 'fight') downs.clear(); downs.add(e.pointerId); try { cv.setPointerCapture(e.pointerId) } catch {} act(true) })
  const lift = e => { setTimeout(() => { real = false }, 400); if (downs.delete(e.pointerId) && !downs.size && key == null) act(false) }
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, lift, true)   // on the window: under a card the canvas hears nothing
  // a click without a finger or a mouse comes from a screen reader or a switch: one click reels, the next lets go
  cv.addEventListener('click', () => { if (real) return; if (R.phase == 'fight') R.hold = !R.hold; else { act(true); R.down = false } })
  cv.addEventListener('contextmenu', e => e.preventDefault())
  const release = () => { downs.clear(); key = null; act(false) }
  addEventListener('blur', release)
  addEventListener('keydown', e => {
    if (e.key == 'Escape') { if (open && !wide.matches) shut(); return }
    if (R.card && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key) && $('card').contains(document.activeElement)) { $('words').scrollTop += (e.key.endsWith('Down') ? 1 : -1) * (e.key[0] == 'P' ? 260 : 60); e.preventDefault(); return }
    if ((e.key != ' ' && e.key != 'Enter') || e.ctrlKey || e.metaKey || e.altKey) return
    if (key != null || e.repeat) { e.preventDefault(); return }                // a key held since the fight presses nothing
    if (e.target.closest && e.target.closest('button,a,input')) { if (R.card && !R.armed && $('card').contains(e.target)) e.preventDefault(); return }
    e.preventDefault(); key = e.key; act(true)
  })
  addEventListener('keyup', e => { if (key != null && e.key == key) { key = null; e.preventDefault(); if (!downs.size) act(false) } })
  // after a click with a mouse or finger, Space belongs to the fishing again and not to the button
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && e.detail && !R.title && !R.card && (!open || wide.matches)) cv.focus({ preventScroll: true }) })

  $('words').addEventListener('scroll', more, { passive: true })
  $('sell').onclick = sell; $('pass').onclick = pass; $('close').onclick = $('shade').onclick = shut
  for (const k of ['gear', 'places', 'fish', 'kept']) $('tab-' + k).onclick = () => choosePanel(k)
  const speaker = () => { $('sound').setAttribute('aria-pressed', SOUND.on); $('sound').classList.toggle('mute', !SOUND.on) }
  $('sound').onclick = () => { SOUND.toggle(); speaker() }
  $('form').onsubmit = e => { e.preventDefault(); if (!R.title) return; S.name = cleanName($('name').value); S.began = true; $('name').blur(); R.title = false; R.rest = .4; save(); show(); cv.focus({ preventScroll: true }) }

  const back = got => got > 0 ? `While you were out, the chicks earned ${money(got)}.` : ''
  // another tab has gone on: take over what it saved. A fish on its card here is paid for already (due)
  function follow() {
    S = load(); settle(); release(); mine = false; cashSeen = S.cash; R.floats.length = 0
    Object.assign(R, { title: !S.began, phase: 'idle', card: null, fish: null, armed: false, surge: false, rush: null, tension: 0, nibble: 0, rest: .5 })
    if (!$('panel').hidden) fillPanel()
  }
  function front() {                                                          // phones may put a tab to sleep, and then it hears of nothing: so look
    if (newer()) follow()
    if (!S.began) return
    const b = back(away()); save(); if (b) tell(b, 6)
  }
  addEventListener('pagehide', keep)
  addEventListener('pageshow', e => { if (e.persisted) front() })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); keep() } else front() })
  addEventListener('storage', e => { if (e.key == KEY && e.newValue && newer()) follow() })
  const still = () => { R.still = calm.matches; document.body.classList.toggle('still', R.still) }
  const relay = () => { arrange(); size() }
  const on = (m, f) => m.addEventListener ? m.addEventListener('change', f) : m.addListener(f)
  on(calm, still); on(wide, () => { open = false; shown = null; relay() }); on(flat, relay); addEventListener('resize', () => { size(); if (R.card) more(); if (!$('panel').hidden) for (const s of stamps) paint(s) })

  // ---- begin
  settle()
  if (S.began) {
    const b = back(away()); save()
    tell(b ? `Welcome back${S.name ? ', ' + S.name : ''}. ${b}` : `Welcome back${S.name ? ', ' + S.name : ''}. The fish asked about you.`, 7); cashSeen = S.cash
  }
  Object.assign(window, { R, TUNE, step, draw, act, buy, unlock, go, sell, away, save })
  Object.defineProperty(window, 'S', { configurable: true, get: () => S, set: v => { S = sound(v) } })
  still(); speaker(); arrange(); size()
  let last = 0
  function frame(now) {
    requestAnimationFrame(frame)
    const dt = Math.min(.1, (now - last) / 1000); last = now
    if (!R.halt) { step(dt); draw() }                                          // halt: a test moves time by itself
  }
  requestAnimationFrame(now => { last = now; frame(now) })
  if ('serviceWorker' in navigator && /^http/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {})
    const c = navigator.serviceWorker.controller; if (c) c.postMessage('renew')   // this visit's files are all here: now it may fetch the next ones
  }
})()
