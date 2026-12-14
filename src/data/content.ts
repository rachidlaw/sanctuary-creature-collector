export const ELEMENTS = ['Flora','Ember','Tide','Volt','Stone','Gale','Frost','Toxic','Metal','Mystic','Umbra','Astral'] as const;
export type Element = typeof ELEMENTS[number];
export const STRONG: Record<string,string[]> = {
 Flora:['Tide','Stone'], Ember:['Flora','Frost'], Tide:['Ember','Stone'], Volt:['Tide','Gale'],
 Stone:['Ember','Volt','Frost'], Gale:['Flora','Toxic'], Frost:['Gale','Flora'], Toxic:['Flora','Tide'],
 Metal:['Frost','Stone'], Mystic:['Metal','Umbra'], Umbra:['Mystic','Astral'], Astral:['Umbra','Mystic']
};
export const WEAK_TO: Record<string,string[]> = {};
for (const e of ELEMENTS) WEAK_TO[e]=ELEMENTS.filter(x=>STRONG[x].includes(e));
export function elementMul(att:string, def:string){ if(STRONG[att]?.includes(def)) return 1.35; if(STRONG[def]?.includes(att)) return 0.65; return 1; }

export type Rarity = 'Common'|'Uncommon'|'Rare'|'Epic'|'Mythic'|'Celestial';
export const RARITY_ORDER: Rarity[] = ['Common','Uncommon','Rare','Epic','Mythic','Celestial'];
export const RARITY_MUL: Record<string,number> = {Common:1,Uncommon:1.25,Rare:1.6,Epic:2.1,Mythic:2.9,Celestial:3.8};
export const RARITY_COLOR: Record<string,string> = {Common:'#9aa3ad',Uncommon:'#5fc46a',Rare:'#4aa3ff',Epic:'#b46aff',Mythic:'#ff9f43',Celestial:'#ffe14d'};

export interface SpeciesDef { id:string; name:string; element:Element; sub:Element; rarity:Rarity; body:string; habitat:string; base:{hp:number;atk:number;def:number;mag:number;spd:number}; income:number; desc:string; palette:[string,string,string]; eggSecs:number; }
const PREFIX: Record<string,string[]> = {
 Flora:['Moss','Fern','Bloom','Bramble','Petal','Root','Sage','Thorn'], Ember:['Cinder','Ember','Flame','Ash','Spark','Magma','Blaze','Soot'],
 Tide:['Coral','Ripple','Tide','Foam','Reef','Pearl','Lagoon','Mist'], Volt:['Static','Volt','Arc','Charge','Storm','Neon','Bolt','Humming'],
 Stone:['Pebble','Boulder','Terra','Granite','Shard','Dune','Basalt','Onyx'], Gale:['Zephyr','Gale','Drift','Sky','Cyclone','Feather','Whirl','Breeze'],
 Frost:['Frost','Glacier','Hail','Rime','Aurora','Winter','Sleet','Crystal'], Toxic:['Venom','Mire','Toxic','Spore','Bile','Hex','Sludge','Nox'],
 Metal:['Iron','Copper','Steel','Brass','Chrome','Forgewright','Magnet','Tinker'], Mystic:['Rune','Veil','Oracle','Arcane','Lunar','Sigil','Dream','Ethereal'],
 Umbra:['Shade','Umbra','Night','Eclipse','Void','Phantom','Dusk','Omen'], Astral:['Astral','Star','Comet','Nova','Voidborn','Lumen','Cosmos','Zenith']
};
const ARCH = [
 {suf:'Nibbler',body:'quadruped',hab:'Terrarium',hp:95,atk:12,def:10,mag:6,spd:11},
 {suf:'Flutterby',body:'avian',hab:'Cloud Pasture',hp:72,atk:10,def:7,mag:12,spd:16},
 {suf:'Drifter',body:'aquatic',hab:'Aquarium',hp:88,atk:9,def:9,mag:13,spd:10},
 {suf:'Burrower',body:'insect',hab:'Terrarium',hp:80,atk:13,def:8,mag:5,spd:14},
 {suf:'Wisp',body:'amorphous',hab:'Cyber Vault',hp:68,atk:8,def:6,mag:16,spd:13},
 {suf:'Stalker',body:'quadruped',hab:'Volcanic Cavern',hp:92,atk:15,def:9,mag:7,spd:15},
 {suf:'Sprout',body:'plant',hab:'Terrarium',hp:102,atk:9,def:12,mag:11,spd:7},
 {suf:'Golem',body:'golem',hab:'Volcanic Cavern',hp:125,atk:13,def:16,mag:5,spd:6},
 {suf:'Serpent',body:'serpent',hab:'Aquarium',hp:85,atk:13,def:9,mag:11,spd:12},
 {suf:'Moonmoth',body:'insect',hab:'Cloud Pasture',hp:74,atk:10,def:7,mag:15,spd:14},
 {suf:'Cub',body:'quadruped',hab:'Terrarium',hp:90,atk:14,def:10,mag:8,spd:12},
 {suf:'Terrapin',body:'aquatic',hab:'Aquarium',hp:118,atk:10,def:15,mag:9,spd:7},
 {suf:'Shadecat',body:'beast',hab:'Cyber Vault',hp:84,atk:16,def:8,mag:12,spd:15},
];
const PALETTE: Record<string,[string,string,string]> = {
 Flora:['#6fbf5a','#2e7d32','#ffd166'], Ember:['#ff8a4c','#c0392b','#ffd166'], Tide:['#4cc9f0','#277da1','#fefae0'],
 Volt:['#ffe14d','#f59e0b','#90e0ef'], Stone:['#b8a88a','#6f6255','#e0cda7'], Gale:['#a7e8bd','#52b788','#ffffff'],
 Frost:['#bde0fe','#5e9be6','#ffffff'], Toxic:['#9bc53d','#5e8c31','#e9ff70'], Metal:['#cfd8dc','#78909c','#ffd54f'],
 Mystic:['#c77dff','#7b2cbf','#ffd6ff'], Umbra:['#5a189a','#240046','#9d4edd'], Astral:['#ffd700','#ff70a6','#82cfff']
};
function hashSeed(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967295;}
export const SPECIES: SpeciesDef[] = [];
ELEMENTS.forEach((el,ei)=>{
 ARCH.forEach((a,ai)=>{
  const pre = PREFIX[el][ai % PREFIX[el].length] + (ai>=8 ? PREFIX[el][(ai+ei)%8] : '');
  const name = pre + a.suf;
  const id = 'sp_'+el.toLowerCase()+'_'+a.suf.toLowerCase()+'_'+ai;
  const r = hashSeed(id);
  let rarity:Rarity = 'Common';
  if(ai>=11 && r>0.25) rarity='Mythic'; else if(ai>=9 && r>0.4) rarity='Epic'; else if(ai>=6 && r>0.5) rarity='Rare'; else if(r>0.62) rarity='Uncommon'; else if(r>0.92) rarity='Epic';
  SPECIES.push({ id, name, element:el, sub:ELEMENTS[(ei+3+ai)%12], rarity, body:a.body, habitat:a.hab,
   base:{hp:a.hp*(0.9+r*0.25), atk:a.atk*(0.9+r*0.3), def:a.def*(0.9+r*0.25), mag:a.mag*(0.9+r*0.3), spd:a.spd*(0.92+r*0.16)},
   income: Math.round((2+ai*1.4+r*6)*RARITY_MUL[rarity]), desc:'A '+el+' '+a.suf.toLowerCase()+' from the '+a.hab+'. '+(ai%3===0?'Loves sunny naps and warm pellets.':ai%3===1?'Curious, gentle, and happiest near its habitat decor.':'A calm companion with a surprisingly bold battle spirit.'),
   palette:PALETTE[el], eggSecs: rarity==='Mythic'||(rarity as string)==='Celestial'? 1800 : rarity==='Epic'?900: rarity==='Rare'?600:300 });
 });
});
export const speciesById = (id:string)=>SPECIES.find(s=>s.id===id);

export interface TraitDef { id:string; name:string; desc:string; rarity:Rarity; element?:Element; mods:Partial<Record<string,number>>; hook?:string; hookVal?:number; }
const TRAIT_TEMPLATES: {hook:string; desc:string; mk:(v:number)=>Partial<Record<string,number>>}[] = [
 {hook:'lifesteal', desc:'Heal for 12% of damage dealt', mk:()=>({})},
 {hook:'healchain', desc:'When an ally heals, deal 35% of that heal as bonus damage', mk:()=>({})},
 {hook:'poison', desc:'Hits poison enemies for damage over time', mk:()=>({atk:0.05})},
 {hook:'thorns', desc:'Reflect 20% of damage taken', mk:()=>({def:0.08})},
 {hook:'rage', desc:'Gain extra Rage on every action', mk:()=>({spd:0.06})},
 {hook:'crit', desc:'+18% critical chance', mk:()=>({atk:0.10})},
 {hook:'revive', desc:'Revive once when felled', mk:()=>({})},
 {hook:'burndet', desc:'Burning enemies detonate for bonus damage', mk:()=>({mag:0.12})},
 {hook:'swift', desc:'+15% Speed, acts sooner', mk:()=>({spd:0.15})},
 {hook:'bulwark', desc:'+20% HP and Armor', mk:()=>({hp:0.20,def:0.12})},
 {hook:'goldincome', desc:'+10% Gold and ticket income', mk:()=>({})},
 {hook:'execute', desc:'+25% damage vs enemies below 30% HP', mk:()=>({atk:0.06})},
 {hook:'shiny', desc:'Slightly luckier variant rolls', mk:()=>({})},
];
const TRAIT_NOUNS: Record<string,string[]> = {
 Flora:['Photosynthesis','Thornveil','Pollen','Rootguard','Bloomrage','Sapflow','Canopy','Seedburst','Mossheart','Verdant'],
 Ember:['Kindling','Cinderheart','Wildfire','Ashen','Pyre','Lavaflow','Sparkchain','Emberguard','Scorch','Inferno'],
 Tide:['Ripcurrent','Pearlward','Deepcall','Foamshield','Tidal','Krakensong','Drift','Coralarmor','Maelstrom','Lagoon'],
 Volt:['Static','Overcharge','Arcchain','Capacitor','Thundercall','Neon','Sparkleap','Voltage','Stormward','Surge'],
 Stone:['Bedrock','Seismic','Granite','Aftershock','Quake','Obsidian','Tectonic','Boulder','Stalwart','Erosion'],
 Gale:['Tailwind','Cyclone','Zephyr','Downburst','Skyward','Whirl','Galeforce','Swiftwing','Monsoon','Draft'],
 Frost:['Permafrost','Glacier','Shiver','Aurora','Whiteout','Rime','Deepfreeze','Hailstorm','Chill','Glacial'],
 Toxic:['Venom','Miasma','Spores','Necrosis','Blight','Toxin','Plague','Corrosion','Mire','Antidote'],
 Metal:['Magnetism','Forged','Galvanized','Conduct','Oxidize','Arsenal','Tempered','Refraction','Alloy','Rivet'],
 Mystic:['Runescript','Veilpierce','Dreamwalk','Glyph','Scry','Hexward','Astralecho','Arcane','Ward','Prophecy'],
 Umbra:['Nightfall','Umbral','Eclipse','Shadowmeld','Voidtouch','Phantom','Duskward','Omen','Penumbria','Gloom'],
 Astral:['Starfall','Nova','Comet','Lumen','Zenith','Cosmos','Radiance','Gravity','Nebula','Apotheosis'],
};
export const TRAITS: TraitDef[] = [];
const SPECIALS: [string,string,string,string,Record<string,number>,string,number][] = [
 ['healchain_master','Lumencurrent','Whenever an ally heals, deal 35% of that heal as Astral damage to a random enemy.','Mythic',{},'healchain',0.35],
 ['phoenix_shield','Phoenix Covenant','When this creature dies, revive once with 50% ATK converted to Shield.','Mythic',{hp:0.1},'revive',0.5],
 ['poison_crit','Septic Surge','Poison ticks can Critically Strike for 2x.','Epic',{},'poisoncrit',2],
 ['detonate','Detonate','IF target has Burn/Poison, consume it for +120% damage.','Epic',{mag:0.1},'detonate',1.2],
 ['rage_engine','Rage Engine','Every 3rd action refunds 20 Rage to the whole party.','Rare',{spd:0.05},'rage',20],
 ['golden_aura','Golden Aura','+25% Habitat ticket income for all creatures.','Epic',{},'goldincome',0.25],
 ['shiny_charm','Lucky Gleam','+2% chance for Foil+ variants (packs & hatches).','Mythic',{},'shiny',0.02],
 ['execute','Executioner','Deal +40% vs enemies below 30% HP.','Epic',{atk:0.08},'execute',0.4],
];
SPECIALS.forEach(s=>TRAITS.push({id:s[0],name:s[1],desc:s[2],rarity:s[3] as Rarity,mods:s[4],hook:s[5],hookVal:s[6]}));
ELEMENTS.forEach(el=>{
 TRAIT_TEMPLATES.forEach((t,i)=>{
  const noun = TRAIT_NOUNS[el][i % TRAIT_NOUNS[el].length];
  const tier:Rarity = i<3?'Common':i<7?'Uncommon':i<10?'Rare':i<12?'Epic':'Mythic';
  const v = i<3?0.1:i<7?0.18:i<10?0.28:0.4;
  TRAITS.push({ id:'tr_'+el+'_'+i+'_'+t.hook, name:noun+' '+['Bond','Sigil','Mantle','Aspect','Ward','Bloom','Core','Vow','Hymn','Mark','Echo','Crown','Heart'][i],
   desc:t.desc+' Add '+el+' resonance.', rarity:tier, element:el, mods:t.mk(v), hook:t.hook, hookVal: 0.1+v*0.3 });
 });
});
export const traitById=(id:string)=>TRAITS.find(t=>t.id===id);

export interface RelicDef { id:string; name:string; desc:string; rarity:Rarity; effect:string; val:number; }
const RELIC_NAMES = ['Thunderclick','Prismatic Decade','Gilded Snout','Eternal Lantern','Bottomless Pack','Chrono Cradle','Midas Paw','Aurora Veil','Seeds of Ygg','Clockwork Heart','Star Chart','Dreamcatcher Net','Frenzy Bell','Gravity Feather','Lucky Horseshoe','Moonwater Vial','Obsidian Mirror','Phoenix Feather','Rune Etcher','Sovereign Seal','Tidecaller Conch','Void Compass','Whimside Wand','Zephyr Charm','Bards Lute','Alchemists Alembic','Blacksmiths Thumb','Breeders Ribbon','Cartographers Lens','Dragons Scale','Elemental Prism','Foxfire Lantern','Giants Teacup','Harvest Moon','Iron Bloom','Jade Garden Gate','Kite of Dawn','Lotus Engine','Meteor Key','Nest of Winds','Ocean in a Bottle','Paper Crane Army','Quicksilver Spoon','Rainbow Abacus','Sunken Bell','Terra Totem','Umbrella of Static','Velvet Glove','Warped Hourglass','Xylophone of Echoes','Yarn of Fate','Zealous Candle','Amber Archive','Basilisk Idol','Copper Kettle','Dewdrop Crown','Ember Compass Rose','Frostbound Locket','Golems Heartstone','Honeyed Compass'];
export const RELICS: RelicDef[] = RELIC_NAMES.map((n,i)=>{
 const effects = ['clicklightning','gold','shiny','spawn','rage','xp','income','crit','armor','packpity'];
 const rarity: Rarity = i%17===0?'Celestial': i%7===0?'Mythic': i%5===0?'Epic': i%3===0?'Rare':'Uncommon';
 return { id:'relic_'+i, name:n, desc:'', rarity, effect:effects[i%effects.length], val: 0.05 + (i%10)*0.03 };
});
RELICS.forEach(r=>{
 const d:Record<string,string>={clicklightning:'Clicking to feed drops lightning on a random enemy / grants bonus gold',gold:'+15% Gold from all sources',shiny:'+1.5% Foil+ variant chance',spawn:'Mythic visitors 2x more likely',rage:'Party Rage regenerates 15% faster',xp:'+15% XP everywhere',income:'+20% Habitat ticket income',crit:'+8% Crit chance party-wide',armor:'+10% Armor party-wide',packpity:'Every 10th pack guarantees a Rare+ creature'};
 r.desc = d[r.effect]||'A mysterious relic.';
});

export interface BiomeDef { id:string; name:string; element:Element; habitat:string; floors:number; boss:string; portalText:string; checker:string; baseHp:number; baseAtk:number; gold:number; color:string; }
export const BIOMES: BiomeDef[] = [
 {id:'meadow',name:'Verdant Meadow',element:'Flora',habitat:'Terrarium',floors:30,boss:'Old Bramble King',portalText:'No requirement - your first portal.',checker:'none',baseHp:70,baseAtk:8,gold:18,color:'#6fbf5a'},
 {id:'bog',name:'Whispering Bog',element:'Toxic',habitat:'Terrarium',floors:30,boss:'Mother Mire',portalText:'Clear Meadow floor 10 + own any Toxic creature.',checker:'toxic',baseHp:95,baseAtk:11,gold:30,color:'#9bc53d'},
 {id:'abyss',name:'Coral Abyss',element:'Tide',habitat:'Aquarium',floors:30,boss:'Kraken of Lanterns',portalText:'Clear Bog floor 10 + own a Tide creature.',checker:'tide',baseHp:130,baseAtk:14,gold:48,color:'#4cc9f0'},
 {id:'dunes',name:'Sunscorch Dunes',element:'Ember',habitat:'Volcanic Cavern',floors:30,boss:'Sunscorch Sphinx',portalText:'Clear Abyss floor 10 + own an Ember creature.',checker:'ember',baseHp:170,baseAtk:18,gold:70,color:'#ff8a4c'},
 {id:'frost',name:'Frostpeak Spire',element:'Frost',habitat:'Cloud Pasture',floors:30,boss:'Aurora Warden',portalText:'Clear Dunes floor 10 + a Frost creature.',checker:'frost',baseHp:220,baseAtk:22,gold:95,color:'#bde0fe'},
 {id:'clockwork',name:'Clockwork Ruins',element:'Metal',habitat:'Cyber Vault',floors:30,boss:'The Major-Domo',portalText:'Clear Frostpeak floor 10 + a Metal creature.',checker:'metal',baseHp:290,baseAtk:27,gold:130,color:'#cfd8dc'},
 {id:'mycelium',name:'Mycelium Depths',element:'Flora',habitat:'Terrarium',floors:30,boss:'Sporesovereign',portalText:'Clear Clockwork floor 10 + a creature with Spore pattern.',checker:'pattern_spore',baseHp:380,baseAtk:33,gold:170,color:'#c77dff'},
 {id:'sky',name:'Sky Bastion',element:'Gale',habitat:'Cloud Pasture',floors:30,boss:'Tempest General',portalText:'Clear Mycelium floor 10 + a winged Gale creature.',checker:'gale_wing',baseHp:500,baseAtk:40,gold:220,color:'#a7e8bd'},
 {id:'void',name:'Void Rift',element:'Umbra',habitat:'Cyber Vault',floors:30,boss:'Eclipse Herald',portalText:'Clear Sky floor 10 + an Umbra creature.',checker:'umbra',baseHp:660,baseAtk:48,gold:290,color:'#5a189a'},
 {id:'astral_b',name:'Astral Throne',element:'Astral',habitat:'Cloud Pasture',floors:50,boss:'Zenith Sovereign',portalText:'Clear Void floor 10 + an Astral creature.',checker:'astral',baseHp:880,baseAtk:58,gold:380,color:'#ffd700'},
 {id:'storm',name:'Tempest Crown',element:'Volt',habitat:'Cyber Vault',floors:50,boss:'Living Hurricane',portalText:'Clear Astral floor 15 + a Volt creature with Bioluminescent mutation.',checker:'volt_bio',baseHp:1150,baseAtk:70,gold:500,color:'#ffe14d'},
 {id:'abyssal',name:'The Astral Abyss',element:'Mystic',habitat:'Aquarium',floors:9999,boss:'Infinity Itself',portalText:'Clear all 11 biomes floor 15 to enter the endless Abyss.',checker:'abyss',baseHp:1500,baseAtk:85,gold:650,color:'#ff70a6'},
];

export interface PackDef { id:string; name:string; desc:string; cost:number; habitat:string; elements:Element[]; emoji:string; }
export const PACKS: PackDef[] = [
 {id:'meadow',name:'Meadow Pack',desc:'Flora/Gale species',cost:250,habitat:'Terrarium',elements:['Flora','Gale'],emoji:'🌿'},
 {id:'abyssal_pack',name:'Abyssal Pack',desc:'Tide/Frost aquatic species',cost:900,habitat:'Aquarium',elements:['Tide','Frost'],emoji:'🌊'},
 {id:'astral_pack',name:'Astral Pack',desc:'Astral/Mystic/Umbra species',cost:3500,habitat:'Cyber Vault',elements:['Astral','Mystic','Umbra'],emoji:'✨'},
 {id:'mythic_pack',name:'Mythic Foil Pack',desc:'Any species, shiny-boosted',cost:12000,habitat:'Cloud Pasture',elements:ELEMENTS.slice(),emoji:'👑'},
 {id:'ember_pack',name:'Ember Pack',desc:'Ember/Stone/Toxic species',cost:1200,habitat:'Volcanic Cavern',elements:['Ember','Stone','Toxic'],emoji:'🔥'},
 {id:'volt_pack',name:'Storm Pack',desc:'Volt/Metal/Gale species',cost:2000,habitat:'Cyber Vault',elements:['Volt','Metal','Gale'],emoji:'⚡'},
];

export const HABITATS = [
 {id:'Terrarium', emoji:'🌿', cost:0, cap:8, desc:'Warm glass home for land & plant friends.'},
 {id:'Aquarium', emoji:'🌊', cost:1500, cap:8, desc:'Bubbling tank for aquatic species.'},
 {id:'Cloud Pasture', emoji:'☁️', cost:6000, cap:10, desc:'Sky meadow for fliers. Ticket income +50%.'},
 {id:'Volcanic Cavern', emoji:'🌋', cost:18000, cap:10, desc:'Cozy magma vents. Tickets +100%.'},
 {id:'Cyber Vault', emoji:'💻', cost:50000, cap:12, desc:'Neon sanctuary vault. Tickets +150%.'},
];

export interface DecorDef { id:string; name:string; habitat:string; cost:number; gems:number; kind:string; income:number; flags:string[]; emoji:string; }
const DECOR_KINDS = [['Lantern','🏮','lantern'],['Potted Fern','🪴','plant'],['Rainbow Lamp','🌈','lamp'],['Tiny Fountain','⛲','water'],['Mushroom Cluster','🍄','plant'],['Star Chart','⭐','lamp'],['Cozy Blanket Pile','🧺','nest'],['Bubble Coral','🪸','water'],['Heat Rock','🪨','warm'],['Wind Chime','🎐','wind'],['Crystal Cluster','💎','crystal'],['Rain Machine','🌧️','rain'],['Lo-Fi Speaker','🎵','audio'],['Moon Lamp','🌙','lamp'],['Snow Globe','❄️','frost'],['Thunder Orb','⚡','volt']];
export const DECOR: DecorDef[] = [];
HABITATS.forEach((h,hi)=>{
 DECOR_KINDS.forEach((k,ki)=>{
  DECOR.push({ id:'decor_'+h.id+'_'+ki, name:k[0], habitat:h.id, cost: Math.round(120*(hi+1)*(ki+1)*0.7), gems: ki>11?8:0, kind:k[2], income: 1+ki*0.4+hi*2, flags:[k[2]], emoji:k[1] });
 });
});
for(let i=0;i<28;i++){ const h=HABITATS[i%5]; DECOR.push({id:'decor_extra_'+i,name:'Artisan '+['Lantern','Terrarium','Fountain','Canopy','Grotto','Perch'][i%6]+' #'+(i+1),habitat:h.id,cost:400+i*350,gems:i%4===0?6:0,kind:'lantern',income:2+i*0.3,flags:['lantern','plant'],emoji:'✨'}); }

export const LURING_RIDDLES = [
 {species:'Stormcloud Moth', conditions:'Rainy Weather + Lantern Decor + Cloud Pasture + Night', hint:'It only dances when rain taps the glass and lanterns glow after dusk.', weather:'Rain', night:true, decorFlag:'lantern', habitat:'Cloud Pasture'},
 {species:'Biolum Reef Serpent', conditions:'Underwater Bubbles ambience + Aquarium', hint:'Follow the bubbles. It glows where the reef sleeps.', weather:'Bubbles', night:false, decorFlag:'water', habitat:'Aquarium'},
 {species:'Emberkit Forgeheart', conditions:'Fireplace ambience + Heat Rock + Volcanic Cavern', hint:'Warm stone, warm hearth, warm heart.', weather:'Fireplace', night:false, decorFlag:'warm', habitat:'Volcanic Cavern'},
 {species:'Aurora Terrapin', conditions:'Night + Star Chart decor + Cloud Pasture', hint:'Wait for the sky to put on its ribbons.', weather:'Clear', night:true, decorFlag:'lamp', habitat:'Cloud Pasture'},
 {species:'Static Wisp', conditions:'Synth Hum + Thunder Orb + Cyber Vault', hint:'It hums in neon. Listen for the hum.', weather:'Storm', night:false, decorFlag:'volt', habitat:'Cyber Vault'},
 {species:'Verdant Ancient', conditions:'Rain + Ferns + Terrarium + Day', hint:'Ancient things wake in gentle rain among ferns.', weather:'Rain', night:false, decorFlag:'plant', habitat:'Terrarium'},
];

export const SETS = [
 {id:'set_flora',name:'Verdant Bloom',element:'Flora',bonus:'+25% HP'},
 {id:'set_ember',name:'Cinder Court',element:'Ember',bonus:'+25% ATK'},
 {id:'set_tide',name:'Tidal Ward',element:'Tide',bonus:'+20% Armor'},
 {id:'set_volt',name:'Storm Circuit',element:'Volt',bonus:'+20% Speed & Crit'},
 {id:'set_stone',name:'Bedrock Legion',element:'Stone',bonus:'+30% Defense'},
 {id:'set_gale',name:'Gale Dancers',element:'Gale',bonus:'+25% Speed'},
 {id:'set_frost',name:'Glacier Heart',element:'Frost',bonus:'+25% MAG'},
 {id:'set_astral',name:'Zenith Regalia',element:'Astral',bonus:'+30% all stats (4pc)'},
];
export const GEMS = ['Ruby Ember Gem','Sapphire Tide Gem','Topaz Volt Gem','Emerald Flora Gem','Amethyst Mystic Gem','Onyx Umbra Gem','Diamond Astral Gem','Opal Gale Gem'];
export const QUEST_TEMPLATES = [
 {id:'q_packs',text:'Open Booster Packs',metric:'packsOpened',target:3,rewardGems:15},
 {id:'q_born',text:'Hatch / birth creatures',metric:'born',target:2,rewardGold:800},
 {id:'q_floor',text:'Clear Realm floors',metric:'floorsCleared',target:5,rewardGems:20},
 {id:'q_fuse',text:'Fuse or breed',metric:'fusions',target:1,rewardGold:1500},
 {id:'q_gear',text:'Craft or loot gear',metric:'gearGot',target:3,rewardEssence:120},
 {id:'q_visit',text:'Welcome wild visitors',metric:'visitors',target:2,rewardGems:12},
];

export const MASTERY_NODES: {id:string;tree:string;name:string;desc:string;max:number;cost:number}[] = [];
(['Tamer','Battler','Architect','Alchemist'] as const).forEach(tree=>{
 const nodes = tree==='Tamer' ? [['Pouch Luck','+Shiny & Rare odds'],['Egg Incubator','+Egg slots & hatch speed'],['Patient Hands','+Passive XP'],['Codex Scholar','+Codex bonuses'],['Pack Saver','-10% Pack cost'],['Gentle Tamer','+All yields']]
  : tree==='Battler' ? [['War Drums','+Party Damage'],['Rage Flow','Faster Rage'],['Swift Banner','+Turn Speed'],['Elemental Resonance','+Element damage'],['Bulwark Doctrine','+Party Armor'],['Executioner Discipline','Better scaling']]
  : tree==='Architect' ? [['Bigger Habitats','+Capacity & Tickets'],['Deep Bank','+Offline cap (to 14d)'],['Ticket Booths','+Gold income'],['Helper Frame','Unlock automation sooner'],['Portal Tuning','Cheaper portals'],['Grand Sanctuary','All income x2']]
  : [['Mutagen Lab','+Mutation rate'],['Trait Weaving','3-Trait potency'],['Reforge Luck','Better affixes'],['Essence Siphon','+Essence'],['Gene Splicer','Better inheritance'],['Philosophers Stone','+All stats']];
 nodes.forEach((n,i)=>MASTERY_NODES.push({id:'m_'+tree+'_'+i,tree,name:n[0],desc:n[1],max:5,cost:1+i}));
});