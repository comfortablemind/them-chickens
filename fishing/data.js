'use strict'
// Everything there is to catch, buy and visit. The compliments are in words.js.
// tier: how hard it is, 1 to 6, and so how long its compliment is. pull: its strength against your rod.
// time: seconds of reeling with a reel that suits the place. lb: weight, smallest to largest. price: at a middling weight.
// alone: it says only its own lines, because the common ones are for fish.
const FISH = {
  minnow:    { name: 'Minnow',        spot: 'pond',  tier: 1, pull: .6, time: 1.6, lb: [.05, .2],    price: 4 },
  bluegill:  { name: 'Bluegill',      spot: 'pond',  tier: 1, pull: .8, time: 2.0, lb: [.3, 1.5],    price: 7 },
  boot:      { name: 'Old Boot',      spot: 'pond',  tier: 1, pull: .5, time: 2.4, lb: [1, 3],       price: 2, alone: true },
  perch:     { name: 'Perch',         spot: 'pond',  tier: 2, pull: 1.2, time: 3.5, lb: [.5, 3],     price: 15 },
  catfish:   { name: 'Mudcat',        spot: 'pond',  tier: 3, pull: 2.0, time: 6,  lb: [8, 40],      price: 45 },
  dace:      { name: 'Dace',          spot: 'river', tier: 1, pull: 1.4, time: 2.0, lb: [.1, .5],    price: 16 },
  trout:     { name: 'Rainbow Trout', spot: 'river', tier: 2, pull: 2.2, time: 3.5, lb: [1, 9],      price: 38 },
  salmon:    { name: 'Salmon',        spot: 'river', tier: 2, pull: 2.8, time: 4.5, lb: [6, 30],     price: 62 },
  pike:      { name: 'Pike',          spot: 'river', tier: 3, pull: 3.8, time: 7,  lb: [8, 40],      price: 120 },
  sturgeon:  { name: 'Sturgeon',      spot: 'river', tier: 4, pull: 5.4, time: 11, lb: [60, 400],    price: 320 },
  walleye:   { name: 'Walleye',       spot: 'lake',  tier: 2, pull: 4.6, time: 4,  lb: [2, 14],      price: 130 },
  bass:      { name: 'Largemouth Bass', spot: 'lake', tier: 2, pull: 5.6, time: 5, lb: [2, 18],      price: 190 },
  paddlefish:{ name: 'Paddlefish',    spot: 'lake',  tier: 3, pull: 7.5, time: 7.5, lb: [30, 140],   price: 380 },
  muskie:    { name: 'Muskie',        spot: 'lake',  tier: 4, pull: 10, time: 11, lb: [15, 60],      price: 850 },
  monster:   { name: 'Lake Monster',  spot: 'lake',  tier: 5, pull: 14, time: 16, lb: [2000, 9000],  price: 2600 },
  mackerel:  { name: 'Mackerel',      spot: 'sea',   tier: 2, pull: 11, time: 4,  lb: [1, 6],        price: 480 },
  tuna:      { name: 'Bluefin Tuna',  spot: 'sea',   tier: 3, pull: 16, time: 8,  lb: [200, 1200],   price: 1300 },
  swordfish: { name: 'Swordfish',     spot: 'sea',   tier: 4, pull: 21, time: 11, lb: [120, 1000],   price: 2900 },
  shark:     { name: 'Great White',   spot: 'sea',   tier: 4, pull: 27, time: 12, lb: [1500, 4500],  price: 4200 },
  whale:     { name: 'Blue Whale',    spot: 'sea',   tier: 5, pull: 36, time: 17, lb: [180000, 400000], price: 12000 },
  angler:    { name: 'Anglerfish',    spot: 'deep',  tier: 3, pull: 32, time: 8,  lb: [20, 110],     price: 5200 },
  squid:     { name: 'Giant Squid',   spot: 'deep',  tier: 4, pull: 44, time: 12, lb: [300, 1100],   price: 12000 },
  oarfish:   { name: 'Oarfish',       spot: 'deep',  tier: 5, pull: 58, time: 17, lb: [150, 600],    price: 26000 },
  coelacanth:{ name: 'Coelacanth',    spot: 'deep',  tier: 5, pull: 66, time: 18, lb: [90, 210],     price: 34000 },
  rooster:   { name: 'The Great Roosterfish', spot: 'deep', tier: 6, pull: 135, time: 28, lb: [9000, 12000], price: 150000 },
}
// chance: how often each bites, in the order above. Better bait moves the odds towards the end of the list. chick: what a chick earns with each little fish.
const SPOTS = {
  pond:  { name: 'Puddle Pond',  cost: 0,      chance: [34, 28, 8, 20, 6], chick: 1 },
  river: { name: 'Ripple River', cost: 100,    chance: [32, 28, 20, 13, 5], chick: 4 },
  lake:  { name: 'Foggy Lake',   cost: 850,    chance: [34, 28, 20, 12, 4], chick: 22 },
  sea:   { name: 'The Open Sea', cost: 7000,   chance: [36, 26, 16, 12, 4], chick: 80 },
  deep:  { name: 'The Deep',     cost: 42000,  chance: [40, 26, 14, 12, 3], chick: 450 },
}
const GEAR = {
  rod:   { name: 'Rod',    cost: 20,  grow: 1.64, max: 18, what: 'Stronger. The line takes longer to snap.' },
  reel:  { name: 'Reel',   cost: 25,  grow: 1.65, max: 15, what: 'Brings fish in faster.' },
  bait:  { name: 'Bait',   cost: 30,  grow: 1.95, max: 12, what: 'Quicker bites, and better fish.' },
  chick: { name: 'Chicks', cost: 150, grow: 2.6,  max: 6,  what: 'Each chick fishes by itself, even while you are away.' },
}
