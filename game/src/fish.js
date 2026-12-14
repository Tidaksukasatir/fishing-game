// Species table for Skyfall Lake. `sky` species only bite while the anti-gravity
// lure is lifting (or inside a reverse-gravity current), which is the game's hook:
// gravity is a tool the angler can switch off, at the cost of a draining meter.
export const SPECIES = [
  { id:'minnow',  name:'Dawn Minnow',    rarity:'Common',    points:40,  kg:[0.1,0.4], body:'#cfe8f2', belly:'#ffffff', fin:'#7fb6c9', stripe:'#5d93a8', size:0.62, strength:0.55, depth:[500,640], sky:false },
  { id:'perch',   name:'Ember Perch',    rarity:'Common',    points:70,  kg:[0.4,1.1], body:'#f2a65a', belly:'#ffe3b3', fin:'#c96f2e', stripe:'#8a4b1d', size:0.82, strength:0.8,  depth:[480,620], sky:false },
  { id:'trout',   name:'Glass Trout',    rarity:'Uncommon',  points:120, kg:[0.8,2.0], body:'#7fc8bc', belly:'#e6fff6', fin:'#3f8f83', stripe:'#e86a92', size:0.95, strength:1.05, depth:[520,660], sky:false },
  { id:'koi',     name:'Lantern Koi',    rarity:'Uncommon',  points:160, kg:[1.0,2.6], body:'#fff3d6', belly:'#ffffff', fin:'#f2b04a', stripe:'#e2543e', size:1.0,  strength:1.0,  depth:[470,580], sky:false },
  { id:'pike',    name:'Moss Pike',      rarity:'Rare',      points:240, kg:[2.0,4.5], body:'#5f8f5a', belly:'#d8e8b0', fin:'#3c6638', stripe:'#2e4d2a', size:1.25, strength:1.45, depth:[560,680], sky:false },
  { id:'eel',     name:'Aurora Eel',     rarity:'Rare',      points:320, kg:[1.5,3.5], body:'#6a5acd', belly:'#b8f2e0', fin:'#37d0b0', stripe:'#ffd166', size:1.15, strength:1.35, depth:[540,670], sky:true },
  { id:'ray',     name:'Cloud Ray',      rarity:'Epic',      points:520, kg:[3.0,7.0], body:'#a8d8ff', belly:'#ffffff', fin:'#6aa8e8', stripe:'#ffffff', size:1.45, strength:1.7,  depth:[450,560], sky:true },
  { id:'levi',    name:'Sky Leviathan',  rarity:'Legendary', points:1000,kg:[8.0,16.0],body:'#ffd166', belly:'#fff6d8', fin:'#e2543e', stripe:'#7b4bb7', size:1.8,  strength:2.15, depth:[480,620], sky:true },
];
export const RARITY_COLOR = { Common:'#bfe3f2', Uncommon:'#8fe8b0', Rare:'#6ab8ff', Epic:'#c792ff', Legendary:'#ffd166' };

// Weighted pick: distance cast, anti-gravity state and a little luck decide the bite.
// Far casts and a lifting lure shift weight toward the rare end of the table.
export function pickSpecies(rand, castFrac, antiGrav) {
  const weights = SPECIES.map((s, i) => {
    if (s.sky && !antiGrav) return 0;
    let w = Math.pow(0.62, i) * 100;
    w *= 1 + castFrac * i * 0.35;          // long casts reach deeper, rarer water
    if (antiGrav) w *= s.sky ? 2.6 : 0.55; // lifting calls the sky species down
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0), roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
