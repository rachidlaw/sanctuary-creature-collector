import { SPECIES, TRAITS, RELICS, BIOMES, PACKS, HABITATS, DECOR, LURING_RIDDLES, SETS, GEMS, QUEST_TEMPLATES, MASTERY_NODES, RARITY_MUL, RARITY_ORDER, elementMul } from '../data/content';
import type { Creature, Egg, Genes, GearItem, GameState } from './types';
export { elementMul };
export const VARIANTS = ['Standard','Foil','Albino','Obsidian','Bioluminescent','Prismatic'];
export const MUTATIONS = ['None','Bioluminescent','Crystalized','Miniature','Giant','Starflecked'];
export const ANOMALIES = [
 {id:'none',name:'Calm Realm',desc:'No anomaly.'},
 {id:'reflect',name:'Mirror Shards',desc:'Enemies reflect 10% damage. +200% Relic/Essence drops.'},
 {id:'glass',name:'Glass Tempest',desc:'Everyone takes +30% damage, battles are faster.'},
 {id:'goldrush',name:'Goldrush',desc:'+150% Gold, enemies +15% HP.'},
 {id:'prismatic',name:'Prismatic Surge',desc:'Enemies drop gems & variants sparkle. +Essence.'},
 {id:'enrage',name:'Wrath Sigil',desc:'Boss enrages sooner. +Mastery on clear.'},
];
export function hashStr(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
export function mulberry(seed:number){let a=seed>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
export function fmt(n:number, sci=false):string{
 if(!isFinite(n)) return '∞';
 if(sci && Math.abs(n)>=1e6){ const e=Math.floor(Math.log10(Math.abs(n))); const m=n/Math.pow(10,e); return m.toFixed(2)+'e'+e; }
 const neg=n<0?'':''; n=Math.abs(n);
 if(n<1000) return (neg)+(Math.floor(n*10)/10 %1===0? Math.floor(n).toString(): (Math.floor(n*10)/10).toString());
 const suf=['K','M','B','T','Qa','Qi','Sx','Sp','Oc']; let v=n; let i=-1; while(v>=1000&&i<suf.length-1){v/=1000;i++;}
 return (neg)+v.toFixed(v>=100?0:v>=10?1:2)+suf[i];
}
export function uid(state:GameState){ return 'id_'+(++state.uid)+'_'+Math.floor(Math.random()*1e6).toString(36); }
export function xpNext(level:number, asc=0){ return Math.round(60*Math.pow(1.22,level-1)*(1+asc*0.5)); }
export function levelCap(c:Creature){ return 30 + c.ascensions*20; }
export function stageFor(c:Creature){ if(c.ascensions>0) return 'Ascended'; if(c.level>=30) return 'Elder'; if(c.level>=15) return 'Adult'; if(c.level>=5) return 'Juvenile'; return 'Baby'; }
export function masteryRank(state:GameState,id:string){ return state.mastery[id]||0; }
export function treeRank(state:GameState,tree:string){ return MASTERY_NODES.filter(n=>n.tree===tree).reduce((s,n)=>s+(state.mastery[n.id]||0),0); }
export function codexPercent(state:GameState){
 const sp = state.codexSpecies.length/156*50;
 const va = state.codexVariants.length/(156*6)*15;
 const mu = state.codexMutations.length/6*8;
 const tr = state.codexTraits.length/164*10;
 const re = state.codexRelics.length/60*10;
 const de = state.codexDecor.length/108*7;
 return Math.min(100, sp+va+mu+tr+re+de);
}
export function codexTier(state:GameState){ return Math.floor(codexPercent(state)/10); }
function relicHas(state:GameState,eff:string){ return state.relicsEquipped.some(id=>{const r=RELICS.find(x=>x.id===id);return r&&r.effect===eff;}) || state.relicsOwned.some(id=>{const r=RELICS.find(x=>x.id===id);return r&&r.effect===eff&&r.rarity==='Celestial';}); }
export function globalMods(state:GameState){
 const tier=codexTier(state);
 return {
  gold: 1 + tier*0.06 + (relicHas(state,'gold')?0.15:0) + treeRank(state,'Architect')*0.03,
  xp: 1 + tier*0.05 + (relicHas(state,'xp')?0.15:0) + masteryRank(state,'m_Tamer_2')*0.08,
  shiny: masteryRank(state,'m_Tamer_0')*0.008 + (relicHas(state,'shiny')?0.015:0) + tier*0.004,
  income: 1 + tier*0.04 + (relicHas(state,'income')?0.20:0) + masteryRank(state,'m_Architect_2')*0.10 + masteryRank(state,'m_Architect_5')*0.12,
  dmg: 1 + masteryRank(state,'m_Battler_0')*0.06 + masteryRank(state,'m_Battler_3')*0.05,
  def: 1 + masteryRank(state,'m_Battler_4')*0.05,
  spd: 1 + masteryRank(state,'m_Battler_2')*0.04,
  rage: 1 + masteryRank(state,'m_Battler_1')*0.12 + (relicHas(state,'rage')?0.15:0),
  mut: 0.05 + masteryRank(state,'m_Alchemist_0')*0.03 + masteryRank(state,'m_Alchemist_4')*0.02,
  essence: 1 + masteryRank(state,'m_Alchemist_3')*0.15,
  offlineDays: Math.min(14, 7 + masteryRank(state,'m_Architect_1')*1.4),
  eggSlots: 3 + masteryRank(state,'m_Tamer_1') + (treeRank(state,'Architect')>10?1:0),
  hatchSpeed: 1 + masteryRank(state,'m_Tamer_1')*0.15,
 };
}
function variantMods(v:string){
 switch(v){case 'Foil':return{all:1.15,income:1.15};case 'Albino':return{all:1,income:1.5};case 'Obsidian':return{atk:1.25,mag:1.15};case 'Bioluminescent':return{mag:1.3,spd:1.1};case 'Prismatic':return{all:1.5,income:1.5};default:return{all:1,income:1};}
}
function mutationMods(m:string){
 switch(m){case 'Bioluminescent':return{mag:1.2};case 'Crystalized':return{def:1.3,hp:1.15};case 'Miniature':return{spd:1.35,hp:0.8};case 'Giant':return{hp:1.45,atk:1.2,spd:0.85};case 'Starflecked':return{all:1.15};default:return{all:1};}
}
export function calcStats(c:Creature, state?:GameState){
 const sp=SPECIES.find(s=>s.id===c.speciesId) || SPECIES[0];
 const lvlFac = 1 + (c.level-1)*0.20 + c.ascensions*0.7;
 const starFac = 1 + c.stars*0.15 + c.ascensions*0.35;
 const rarFac = RARITY_MUL[c.rarity]||1;
 const vm:any=variantMods(c.variant); const mm:any=mutationMods(c.mutation);
 const traitMods:Record<string,number>={hp:0,atk:0,def:0,mag:0,spd:0};
 let traitPotency = state? 1+masteryRank(state,'m_Alchemist_1')*0.04:1;
 c.traits.forEach(tid=>{const t=TRAITS.find(x=>x.id===tid); if(t) for(const k in t.mods) traitMods[k]=(traitMods[k]||0)+(t.mods[k]||0)*traitPotency;});
 const gearMods:Record<string,number>={hp:0,atk:0,def:0,mag:0,spd:0};
 const setCounts:Record<string,number>={};
 c.gear.forEach(g=>{ if(!g) return; setCounts[g.setId]=(setCounts[g.setId]||0)+1; for(const k in g.stats) gearMods[k]=(gearMods[k]||0)+g.stats[k];
   g.gems.forEach(gem=>{ if(gem.includes('Ember'))gearMods.atk=(gearMods.atk||0)+0.06; else if(gem.includes('Flora'))gearMods.hp=(gearMods.hp||0)+0.08; else if(gem.includes('Tide'))gearMods.def=(gearMods.def||0)+0.08; else if(gem.includes('Volt'))gearMods.spd=(gearMods.spd||0)+0.06; else if(gem.includes('Astral')){gearMods.atk=(gearMods.atk||0)+0.04;gearMods.mag=(gearMods.mag||0)+0.04;} else gearMods.mag=(gearMods.mag||0)+0.05; });
   if(g.traitId){const t=TRAITS.find(x=>x.id===g.traitId); if(t) for(const k in t.mods) traitMods[k]=(traitMods[k]||0)+(t.mods[k]||0);}
 });
 const setBonus:Record<string,number>={hp:0,atk:0,def:0,mag:0,spd:0};
 Object.keys(setCounts).forEach(sid=>{ const cnt=setCounts[sid]; const set=SETS.find(x=>x.id===sid); if(!set) return; const b=cnt>=2?0.2:0; if(set.element===c.element){ setBonus.hp+=b; setBonus.atk+=b*0.7; } if(set.id==='set_astral'&&cnt>=2){setBonus.atk+=0.15;setBonus.mag+=0.15;} if(set.id==='set_volt'){setBonus.spd+=b;} });
 const stageFac = c.stage==='Baby'?0.65:c.stage==='Juvenile'?0.85:1;
 const gm = state? globalMods(state): {dmg:1,def:1,spd:1,income:1,xp:1} as any;
 const philosopher = state? 1+masteryRank(state,'m_Alchemist_5')*0.03:1;
 const base=(k:string)=> (sp.base as any)[k];
 const calc=(k:string,glob:number)=> Math.round(base(k)*lvlFac*starFac*rarFac*stageFac*philosopher*(vm.all||vm[k]||1)*((mm.all||mm[k]||1))*(1+(traitMods[k]||0)+(gearMods[k]||0)+(setBonus[k]||0))*glob);
 const hp=calc('hp',1), atk=Math.round(calc('atk',gm.dmg)), def=Math.round(calc('def',gm.def)), mag=Math.round(calc('mag',gm.dmg)), spd=Math.round(calc('spd',gm.spd));
 const income = Math.round(sp.income*(1+c.level*0.03)*starFac*(vm.income||1)*(mm.all||1)*(1+c.ascensions*0.4)*(moodFac(c))*(state?gm.income:1));
 const power = Math.round(hp*0.4+atk*3+def*2.2+mag*3+spd*2.5);
 return {hp,atk,def,mag,spd,power,income,setCounts};
}
export function moodFac(c:Creature){ return 0.7 + (c.mood/100)*0.6; }
export function gainXp(c:Creature,amount:number){ let lv=0; c.xp+=amount; while(c.xp>=xpNext(c.level,c.ascensions)&&c.level<levelCap(c)){c.xp-=xpNext(c.level,c.ascensions);c.level++;lv++;} if(c.level>=levelCap(c))c.xp=Math.min(c.xp,xpNext(c.level,c.ascensions)-1); c.stage=stageFor(c); return lv; }
function pickTraitForSpecies(speciesId:string,excl:string[]):string{
 const sp=SPECIES.find(s=>s.id===speciesId); const pool=TRAITS.filter(t=>!excl.includes(t.id)&&(!t.element||t.element===sp?.element));
 const alt=TRAITS.filter(t=>!excl.includes(t.id));
 const arr=pool.length?pool:alt; return arr[Math.floor(Math.random()*arr.length)].id;
}
export function randomGenes(speciesId:string,parents?:Genes[]):Genes{
 const sp=SPECIES.find(s=>s.id===speciesId);
 const heads=['round','snout','crest','beaked','horned','frilled']; const ears=['pointy','floppy','antlers','antenna','fins','none'];
 const tails=['curled','feather','fin','spade','long','tuft','none']; const pats=['spots','stripes','rings','spore','scales','stars','plain'];
 const wings = sp&&(sp.body==='avian'||sp.body==='insect')? ['feather','membrane','crystal'][Math.floor(Math.random()*3)] : Math.random()<0.25? 'membrane':'none';
 const pick=(a:string[],b?:string)=> parents? (Math.random()<0.5?a[Math.floor(Math.random()*a.length)]:b||a[0]) : a[Math.floor(Math.random()*a.length)];
 const g:Genes={head:heads[Math.floor(Math.random()*heads.length)],body:sp?sp.body:'quadruped',ears:ears[Math.floor(Math.random()*ears.length)],tail:tails[Math.floor(Math.random()*tails.length)],pattern:pats[Math.floor(Math.random()*pats.length)],paletteIdx:Math.floor(Math.random()*4),wings,eyes:1+Math.floor(Math.random()*3)};
 if(parents&&parents.length>=2){ const pa=parents[0]!,pb=parents[1]!; const choose=(ka:keyof Genes)=> Math.random()<0.5? pa[ka] as any: pb[ka] as any; g.head=choose('head');g.ears=choose('ears');g.tail=choose('tail');g.pattern=choose('pattern');g.wings=choose('wings');g.paletteIdx=choose('paletteIdx');g.body=choose('body');g.eyes=choose('eyes'); }
 pick(heads); return g;
}
export function rollVariant(state:GameState,boost=0):string{
 const gm=globalMods(state); const shiny=gm.shiny+boost+(state.settings?0:0);
 const w:[string,number][]=[['Standard',78],['Foil',8+shiny*100],['Albino',5],['Obsidian',5],['Bioluminescent',3.8],['Prismatic',0.1+shiny*20]];
 let total=w.reduce((s,x)=>s+x[1],0); let r=Math.random()*total;
 for(const [n,wt] of w){r-=wt; if(r<=0)return n;} return 'Standard';
}
export function rollMutation(state:GameState,boost=0):string{
 const gm=globalMods(state); if(Math.random()>gm.mut+boost) return 'None';
 return MUTATIONS[1+Math.floor(Math.random()*5)];
}
export function paletteFor(speciesId:string,variant:string,mutation:string,idx=0):[string,string,string]{
 const sp=SPECIES.find(s=>s.id===speciesId); let p:[string,string,string]=sp?[...sp.palette]:['#88cc88','#336633','#ffdd88'];
 if(variant==='Albino') p=['#ffffff','#e8e0d0','#ffd700'];
 if(variant==='Obsidian') p=['#3a3a4a','#111118','#b46aff'];
 if(variant==='Prismatic') p=['#ff70a6','#82cfff','#ffe14d'];
 if(variant==='Foil') p=[p[0],p[1],'#ffd700'];
 if(mutation==='Bioluminescent') p=[p[0],'#0b3d2e','#7CFC98'];
 if(mutation==='Crystalized') p=['#bde0fe',p[1],'#ffffff'];
 if(idx===1) p=[p[1],p[2],p[0]]; if(idx===2) p=[p[2],p[0],p[1]];
 return p;
}
export function makeCreature(state:GameState,speciesId:string,opts:any={}):Creature{
 const sp=SPECIES.find(s=>s.id===speciesId)||SPECIES[0];
 const variant=opts.variant||rollVariant(state,opts.variantBoost||0);
 const mutation=opts.mutation!==undefined?opts.mutation:rollMutation(state,opts.mutBoost||0);
 const genes=opts.genes||randomGenes(speciesId,opts.parentGenes);
 const t1=opts.traits?.[0]||pickTraitForSpecies(speciesId,[]);
 const t2=opts.traits?.[1]||pickTraitForSpecies(speciesId,[t1]);
 const t3=opts.traits?.[2]||pickTraitForSpecies(speciesId,[t1,t2]);
 const c:Creature={id:uid(state),speciesId:sp.id,name:opts.name||sp.name,element:opts.element||sp.element,rarity:opts.rarity||sp.rarity,variant,mutation,
  level:opts.level||1,xp:0,stars:0,ascensions:opts.ascensions||0,stage:'Baby',mood:85,growth:10,hunger:50,genes,palette:opts.palette||paletteFor(sp.id,variant,mutation,genes.paletteIdx),
  traits:[t1,t2,t3],gear:[null,null,null],assignment:opts.assignment||'habitat',habitat:sp.habitat,partySlot:'none',favorite:false,locked:false,
  gambit:opts.gambit||'Balanced',bornAt:Date.now(),source:opts.source||'pack',hybridName:opts.hybridName,income:sp.income,professionTimer:0};
 c.stage=stageFor(c);
 registerCodex(state,c);
 return c;
}
export function registerCodex(state:GameState,c:Creature){
 const add=(arr:string[],v:string)=>{if(v&&!arr.includes(v))arr.push(v);};
 add(state.codexSpecies,c.speciesId); add(state.codexVariants,c.speciesId+':'+c.variant); if(c.mutation&&c.mutation!=='None')add(state.codexMutations,c.mutation);
 c.traits.forEach(t=>add(state.codexTraits,t));
}
const GEAR_NAMES:Record<string,string[]>={Artifact:['Heart of {e}','{e} Brand','{e} Sigil','Crown of {e}'],Charm:['{e} Charm','{e} Ribbon','{e} Bell','{e} Pebble']};
export function generateGear(state:GameState,tier=1,rarityBoost=0):GearItem{
 const el=SPECIES[Math.floor(Math.random()*SPECIES.length)].element;
 const slot=Math.random()<0.4?'Artifact':'Charm';
 const rarPool=RARITY_ORDER.slice(0,Math.min(6,2+Math.floor(Math.random()*3)+rarityBoost));
 const rarity=rarPool[Math.floor(Math.random()*rarPool.length)];
 const set=SETS[Math.floor(Math.random()*SETS.length)];
 const stats:Record<string,number>={};
 const keys=['hp','atk','def','mag','spd']; const n=slot==='Artifact'?3:2;
 for(let i=0;i<n;i++){const k=keys[Math.floor(Math.random()*keys.length)]; stats[k]=(stats[k]||0)+(0.06+Math.random()*0.10)*(1+tier*0.08);}
 const affixes=['Swift','Mighty','Sturdy','Radiant','Venomous','Lucky','Ancient','Frenzied'];
 const affix=affixes[Math.floor(Math.random()*affixes.length)]+' '+keys[Math.floor(Math.random()*keys.length)].toUpperCase();
 const traitPool=TRAITS.filter(t=>t.rarity===rarity||t.rarity==='Rare');
 return {id:uid(state),name:(GEAR_NAMES[slot]?.[Math.floor(Math.random()*4)]||'Charm').replace('{e}',el),slot,rarity,tier,element:set.element,setId:set.id,stats,affixes:[affix],gems:[],traitId: rarity==='Epic'||rarity==='Mythic'||rarity==='Celestial'? traitPool[Math.floor(Math.random()*traitPool.length)]?.id:undefined};
}
export function craftGear(state:GameState):GearItem|null{
 const costGold=300*(1+Object.keys(state.biomeFloor).length), costEss=40;
 if(state.gold<costGold||state.essence<costEss) return null;
 state.gold-=costGold; state.essence-=costEss; const g=generateGear(state,1+Math.floor(Math.random()*3), masteryRank(state,'m_Alchemist_2')>2?1:0);
 state.gearBag.push(g); state.stats.gearGot=(state.stats.gearGot||0)+1; syncQuests(state); return g;
}
export function reforgeGear(state:GameState,g:GearItem):boolean{
 if(state.essence<60||state.gold<400) return false; state.essence-=60; state.gold-=400;
 const luck=masteryRank(state,'m_Alchemist_2'); const ng=generateGear(state,g.tier,luck>=3?1:0);
 g.stats=ng.stats; g.affixes=ng.affixes; g.rarity=ng.rarity; if(luck>=4&&Math.random()<0.3) g.traitId=ng.traitId; return true;
}
export function enchantGear(state:GameState,g:GearItem):boolean{
 const cost=200*Math.pow(2,g.tier); if(state.gold<cost) return false; state.gold-=cost; g.tier++;
 Object.keys(g.stats).forEach(k=>g.stats[k]*=1.15); return true;
}
export function transferAffix(state:GameState,from:GearItem,to:GearItem):boolean{
 if(state.essence<150) return false; const leg=from.affixes.find(a=>a.includes('Mighty')||a.includes('Ancient'))||from.affixes[0]; if(!leg) return false;
 state.essence-=150; to.affixes=[leg,...to.affixes.slice(0,2)]; if(from.traitId&&!to.traitId)to.traitId=from.traitId; return true;
}
export function socketGem(state:GameState,g:GearItem,gem:string):boolean{
 const idx=state.gemBag.indexOf(gem); if(idx<0) return false; if(g.gems.length>=2) return false;
 state.gemBag.splice(idx,1); g.gems.push(gem); return true;
}
export function newGame():GameState{
 const now=Date.now();
 const s:GameState={version:1,createdAt:now,lastSeen:now,uid:100,gold:1800,essence:80,gems:35,masteryUnspent:2,
  resources:{herbs:5,ore:3,potions:1,meals:4,food:20},creatures:[],eggs:[],gearBag:[],gemBag:['Ruby Ember Gem'],
  relicsOwned:[RELICS[0].id,RELICS[6].id,RELICS[10].id,RELICS[24].id],relicsEquipped:[RELICS[0].id,RELICS[6].id,RELICS[10].id],
  habitatsUnlocked:['Terrarium'],decorOwned:[],habitatDecor:{},weather:'Clear',isNight:false,ambience:'Forest Birds',
  pity:{},pityMythic:0,mastery:{},codexSpecies:[],codexVariants:[],codexMutations:[],codexTraits:[],codexRelics:[],codexDecor:[],
  biomeFloor:{meadow:0},biomeUnlocked:['meadow'],endlessBest:0,stats:{packsOpened:0,born:0,floorsCleared:0,fusions:0,gearGot:0,visitors:0,playSeconds:0,battlesWon:0},
  quests:[],questDay:'',expeditions:[],town:{Breeder:1,Blacksmith:1,Merchant:1,Astrologer:1},bots:{collector:false,feeder:false,breeder:false,salvager:false},
  tutorial:0,frenzyUntil:0,visitorTimer:90,settings:{sci:false,fastOpen:true,batch:5,speed:1,strip:false,audioOn:false,chimes:true,volume:0.7,rain:0.3,fire:0,bubbles:0,birds:0.4,hum:0,lofi:0.6},
  selectedHabitat:'Terrarium',anomaly:'none'};
 const starterIds=[SPECIES.find(x=>x.element==='Flora'&&x.body==='quadruped')?.id||SPECIES[0].id, SPECIES.find(x=>x.element==='Tide'&&x.body==='aquatic')?.id||SPECIES[20].id, SPECIES.find(x=>x.element==='Ember'&&x.body==='beast')?.id||SPECIES[40].id];
 starterIds.forEach((sid,i)=>{const names=['Sprout','Bubbles','Ember']; const c=makeCreature(s,i===0?sid:sid,{name:names[i]+' (Starter)',level:[8,7,9][i],assignment:i<2?'habitat':'partyFront',source:'starter'}); c.partySlot=i===2?'front0':'none'; if(i===2)c.assignment='partyFront'; if(i<2)c.assignment='habitat'; s.creatures.push(c);});
 const g1=generateGear(s,1); g1.name='Starter Heart Charm'; s.creatures[0].gear[0]=g1; s.gearBag.push(generateGear(s,1),generateGear(s,1));
 s.stats.gearGot=3; s.stats.born=3;
 s.relicsOwned.forEach(r=>{if(!s.codexRelics.includes(r))s.codexRelics.push(r);});
 refreshQuests(s,true); return s;
}
export function refreshQuests(state:GameState,force=false){
 const day=new Date().toISOString().slice(0,10); if(!force&&state.questDay===day&&state.quests.length) return;
 state.questDay=day; const rng=mulberry(hashStr(day));
 const shuffled=[...QUEST_TEMPLATES].sort(()=>rng()-0.5).slice(0,4);
 state.quests=shuffled.map((t,i)=>{const q:any={id:'quest_'+day+'_'+i+'_'+t.id,tplId:t.id,text:t.text+' ('+(state.stats[t.metric]||0)+' → '+((state.stats[t.metric]||0)+t.target)+')',metric:t.metric,target:t.target,progress:0,claimed:false,baseline:state.stats[t.metric]||0,rewardGold:t.rewardGold,rewardGems:t.rewardGems,rewardEssence:t.rewardEssence}; return q;});
 syncQuests(state);
}
export function syncQuests(state:GameState){
 state.quests.forEach(q=>{const base=(q as any).baseline||0; q.progress=Math.max(0,Math.min(q.target,(state.stats[q.metric]||0)-base));});
}
export function claimQuest(state:GameState,qid:string):boolean{
 const q=state.quests.find(x=>x.id===qid); if(!q||q.claimed||q.progress<q.target) return false;
 q.claimed=true; if(q.rewardGold)state.gold+=q.rewardGold; if(q.rewardGems)state.gems+=q.rewardGems; if(q.rewardEssence)state.essence+=q.rewardEssence; return true;
}
export function openPacks(state:GameState,packId:string,count:number){
 const pack=PACKS.find(p=>p.id===packId)||PACKS[0];
 const discount=1-masteryRank(state,'m_Tamer_4')*0.08;
 const cost=Math.round(pack.cost*count*Math.max(0.5,discount));
 if(state.gold<cost) return {ok:false,msg:'Not enough Gold',created:[] as Creature[],essence:0,cost};
 state.gold-=cost;
 const gm=globalMods(state); let essenceGain=0; const created:Creature[]=[];
 const seenBefore=new Set(state.creatures.map(c=>c.speciesId+':'+c.variant));
 const speciesSeenBefore=new Set(state.codexSpecies);
 for(let p=0;p<count;p++){
  state.pity[packId]=(state.pity[packId]||0)+1; state.pityMythic=(state.pityMythic||0)+1;
  let forceRarityIdx=-1;
  if(state.pityMythic>=50){forceRarityIdx=4; state.pityMythic=0;}
  else if(state.pity[packId]%15===0) forceRarityIdx=3;
  else if(state.pity[packId]%5===0) forceRarityIdx=2;
  if(relicHas(state,'packpity')&&(state.stats.packsOpened||0)%10===9) forceRarityIdx=Math.max(forceRarityIdx,2);
  for(let card=0;card<5;card++){
   let rarityIdx:number;
   if(forceRarityIdx>=0&&card===0) rarityIdx=forceRarityIdx;
   else { const r=Math.random(); const shinyBoost=gm.shiny; rarityIdx = r<0.58?0:r<0.82?1:r<0.94?2:r<0.99?3:r<0.998?4:5; if(Math.random()<shinyBoost) rarityIdx=Math.min(5,rarityIdx+1); }
   const rarity=RARITY_ORDER[rarityIdx];
   let pool=SPECIES.filter(s=>pack.elements.includes(s.element)&&(rarityIdx>=4? true : s.rarity===rarity));
   if(!pool.length) pool=SPECIES.filter(s=>pack.elements.includes(s.element));
   if(!pool.length) pool=SPECIES;
   // duplicate protection: try unseen
   let sp=pool[Math.floor(Math.random()*pool.length)];
   for(let attempt=0;attempt<3;attempt++){ if(!speciesSeenBefore.has(sp.id)) break; const cand=pool[Math.floor(Math.random()*pool.length)]; if(!speciesSeenBefore.has(cand.id)){sp=cand;break;} }
   const variant=rollVariant(state, packId==='mythic_pack'?0.03:0);
   const c=makeCreature(state,sp.id,{variant,rarity:sp.rarity,source:'pack:'+pack.name,level:1+Math.floor(Math.random()*3)});
   // duplicate conversion
   const key=c.speciesId+':'+c.variant;
   if(seenBefore.has(key)){ const ess=Math.round((10+rarityIdx*25)*(gm.essence)); essenceGain+=ess; /* still keep creature if prismatic/mythic else 70% salvage automatically? keep but note */ }
   seenBefore.add(key);
   state.creatures.push(c); created.push(c); registerCodex(state,c);
   if(Math.random()<0.06){ const g=generateGear(state,1+Math.floor(rarityIdx/2)); state.gearBag.push(g); state.stats.gearGot=(state.stats.gearGot||0)+1; }
   if(Math.random()<0.04){ state.gemBag.push(GEMS[Math.floor(Math.random()*GEMS.length)]); }
  }
 }
 state.essence+=essenceGain; state.stats.packsOpened=(state.stats.packsOpened||0)+count;
 if(state.creatures.length>3) state.gold+=0; // no-op keep
 syncQuests(state);
 if(state.settings.fastOpen){/* UI handles */}
 return {ok:true,msg:'Opened '+count+'x '+pack.name,created,essence:essenceGain,cost};
}
export function hatchEggNow(state:GameState,egg:Egg):Creature{
 const c=makeCreature(state,egg.speciesId,{name:egg.name,variant:egg.variant,mutation:egg.mutation,genes:egg.genes,palette:egg.palette,traits:egg.traits,element:egg.element,rarity:egg.rarity,hybridName:egg.hybridName,level:1,source:'egg',assignment:'habitat'});
 state.creatures.push(c); state.stats.born=(state.stats.born||0)+1; syncQuests(state); registerCodex(state,c); return c;
}
export function breedPair(state:GameState,aId:string,bId:string){
 const a=state.creatures.find(c=>c.id===aId), b=state.creatures.find(c=>c.id===bId);
 if(!a||!b||a.id===b.id) return {ok:false,msg:'Pick two different creatures',egg:null as Egg|null};
 if(a.level<5||b.level<5) return {ok:false,msg:'Both parents need level 5+ (Juvenile+)',egg:null as Egg|null};
 const gm=globalMods(state); if(state.eggs.length>=gm.eggSlots+2) return {ok:false,msg:'Egg slots full ('+(gm.eggSlots+2)+'). Hatch some eggs first.',egg:null as Egg|null};
 const spA=SPECIES.find(s=>s.id===a.speciesId)||SPECIES[0];
 const genes=randomGenes(a.speciesId,[a.genes,b.genes]);
 // align body to A mostly
 if(Math.random()<0.7) genes.body=a.genes.body;
 const mutation=Math.random()<gm.mut+masteryRank(state,'m_Alchemist_4')*0.02? MUTATIONS[1+Math.floor(Math.random()*5)]:'None';
 const variant=Math.random()<0.08+gm.shiny*2? rollVariant(state,0.02): a.variant===b.variant? a.variant:'Standard';
 const isHybrid=a.speciesId!==b.speciesId;
 const hybridName=isHybrid? (a.name.split(' ')[0]+'-'+b.name.split(' ')[0]+' Hybrid') : undefined;
 const t3=pickTraitForSpecies(spA.id,[a.traits[0],b.traits[1]||'']);
 const egg:Egg={id:uid(state),speciesId:spA.id,name:hybridName||spA.name, hatchAt:Date.now()+Math.round(spA.eggSecs*1000/gm.hatchSpeed),genes,palette:paletteFor(spA.id,variant,mutation,genes.paletteIdx),parents:[a.id,b.id],variant,mutation,traits:[a.traits[0], b.traits[1]||b.traits[0], t3],element:a.element,rarity:a.rarity,hybridName};
 state.eggs.push(egg); state.stats.fusions=(state.stats.fusions||0); return {ok:true,msg:'Egg laid! Hatch in '+Math.round(spA.eggSecs/gm.hatchSpeed)+'s',egg};
}
export function fusePair(state:GameState,aId:string,bId:string){
 const a=state.creatures.find(c=>c.id===aId), b=state.creatures.find(c=>c.id===bId);
 if(!a||!b||a.id===b.id) return {ok:false,msg:'Pick two different creatures',creature:null as Creature|null};
 if(a.level<10||b.level<10) return {ok:false,msg:'Fusion requires level 10+ parents',creature:null as Creature|null};
 if(state.essence<50) return {ok:false,msg:'Fusion Altar needs 50 Essence Shards',creature:null as Creature|null};
 state.essence-=50;
 const spA=SPECIES.find(s=>s.id===a.speciesId)||SPECIES[0];
 const genes=randomGenes(a.speciesId,[a.genes,b.genes]); if(Math.random()<0.6)genes.body=a.genes.body;
 const mutation=rollMutation(state,0.05);
 const hybridName=(a.name.replace(/\(.*\)/,'').trim()+' × '+b.name.replace(/\(.*\)/,'').trim()).slice(0,42);
 const c=makeCreature(state,a.speciesId,{name:hybridName,genes,mutation,variant:Math.random()<0.1?rollVariant(state):a.variant,palette:paletteFor(a.speciesId,a.variant,mutation,genes.paletteIdx),traits:[a.traits[0],b.traits[Math.floor(Math.random()*3)],pickTraitForSpecies(spA.id,[])],level:Math.max(5,Math.floor((a.level+b.level)/3)),source:'fusion',hybridName,assignment:'habitat'});
 // blend palette toward B
 c.palette=[a.palette[0], b.palette[1], b.palette[2]];
 state.creatures.push(c); state.stats.fusions=(state.stats.fusions||0)+1; syncQuests(state); return {ok:true,msg:'Fused! '+hybridName+' joins the Sanctuary',creature:c};
}
export function ascendCreature(state:GameState,c:Creature){
 if(c.level<levelCap(c)) return false;
 c.ascensions++; c.stars++; c.level=1; c.xp=0; c.stage=stageFor(c); c.mood=100;
 const t=TRAITS.find(x=>x.id===c.traits[0]); if(t){}
 return true;
}
export function salvageCreature(state:GameState,id:string){
 const idx=state.creatures.findIndex(c=>c.id===id); if(idx<0) return 0;
 const c=state.creatures[idx]; if(c.locked) return 0;
 const gain=Math.round((8+RARITY_ORDER.indexOf(c.rarity as any)*30+c.level*2+c.ascensions*100)*globalMods(state).essence);
 state.creatures.splice(idx,1); state.essence+=gain; return gain;
}
export function habitatIncomePerSec(state:GameState):number{
 const gm=globalMods(state);
 let sum=0;
 state.creatures.forEach(c=>{ if(c.assignment==='habitat'||c.assignment==='bench'){ const st=calcStats(c,state); sum+=st.income; }});
 let decorSum=0;
 state.decorOwned.forEach(did=>{const d=DECOR.find(x=>x.id===did); if(d)decorSum+=d.income;});
 let habMul=1; const h=state.selectedHabitat; if(h==='Cloud Pasture')habMul=1.5; if(h==='Volcanic Cavern')habMul=2; if(h==='Cyber Vault')habMul=2.5;
 const traitGold=state.creatures.reduce((s,c)=>s+c.traits.reduce((a,tid)=>{const t=TRAITS.find(x=>x.id===tid);return a+(t?.hook==='goldincome'? (t.hookVal||0.1):0);},0),0);
 const townMul=1+((state.town.Merchant||1)-1)*0.08;
 return (sum*0.12 + decorSum*habMul) * gm.income * (1+traitGold) * townMul + state.creatures.filter(c=>c.assignment==='habitat').length*0.4;
}
export function canUnlockBiome(state:GameState,biomeId:string):{ok:boolean,msg:string}{
 const idx=BIOMES.findIndex(b=>b.id===biomeId); const b=BIOMES[idx]; if(!b) return {ok:false,msg:'Unknown biome'};
 if(state.biomeUnlocked.includes(biomeId)) return {ok:true,msg:'Already unlocked'};
 if(idx===0) return {ok:true,msg:'Unlock'};
 const prev=BIOMES[idx-1]; const needFloor = biomeId==='abyssal'?15:10;
 if((state.biomeFloor[prev.id]||0)<needFloor) return {ok:false,msg:'Clear '+prev.name+' floor '+needFloor+' first (now '+(state.biomeFloor[prev.id]||0)+')'};
 const check=b.checker;
 const has=(fn:(c:Creature)=>boolean)=>state.creatures.some(fn);
 let ok=false;
 if(check==='none') ok=true;
 else if(['toxic','tide','ember','frost','metal','umbra','astral'].includes(check)) ok=has(c=>c.element.toLowerCase()===check);
 else if(check==='pattern_spore') ok=has(c=>c.genes.pattern==='spore');
 else if(check==='gale_wing') ok=has(c=>c.element==='Gale'&&c.genes.wings!=='none');
 else if(check==='volt_bio') ok=has(c=>c.element==='Volt'&&c.mutation==='Bioluminescent');
 else if(check==='abyss'){ ok=BIOMES.slice(0,11).every(x=>(state.biomeFloor[x.id]||0)>=15); if(!ok) return {ok:false,msg:'Clear all 11 biomes to floor 15'}; }
 else ok=has(c=>c.element.toLowerCase()===check);
 if(!ok) return {ok:false,msg:'Portal specimen needed: '+b.portalText};
 return {ok:true,msg:'Portal attuned! '+b.name+' unlocked'};
}
export function tickState(state:GameState,dt:number):string[]{
 const events:string[]=[]; const gm=globalMods(state);
 state.stats.playSeconds=(state.stats.playSeconds||0)+dt;
 const inc=habitatIncomePerSec(state); state.gold+=inc*dt*(Date.now()<state.frenzyUntil?1.6:1);
 // passive xp & growth
 state.creatures.forEach(c=>{
  if(c.assignment==='expedition') return;
  const rate=(c.assignment==='partyFront'||c.assignment==='partyBack'?0.25:0.55)*gm.xp*(Date.now()<state.frenzyUntil?3:1);
  const lv=gainXp(c,rate*dt);
  c.growth=Math.min(100,c.growth+dt*0.25*(Date.now()<state.frenzyUntil?3:1));
  c.mood=Math.max(35,c.mood-dt*0.15); c.hunger=Math.min(100,c.hunger+dt*0.1);
  if(lv>0) events.push(c.name+' grew to Lv '+c.level+'!');
 });
 if(state.bots.feeder){ state.creatures.forEach(c=>{if(c.mood<70)c.mood=85;}); }
 // professions
 state.creatures.forEach(c=>{
  if(!['forage','mine','alchemy','farm'].includes(c.assignment)) return;
  c.professionTimer+=dt;
  if(c.professionTimer>=30){ c.professionTimer=0;
   if(c.assignment==='forage'){state.resources.herbs=(state.resources.herbs||0)+2; }
   if(c.assignment==='mine'){state.resources.ore=(state.resources.ore||0)+2; if(Math.random()<0.2)state.gemBag.push(GEMS[Math.floor(Math.random()*GEMS.length)]); }
   if(c.assignment==='alchemy'){state.resources.potions=(state.resources.potions||0)+1; if(Math.random()<0.3)state.resources.herbs=(state.resources.herbs||0)+1; }
   if(c.assignment==='farm'){state.resources.meals=(state.resources.meals||0)+2; state.resources.food=(state.resources.food||0)+5; }
  }
 });
 // eggs
 for(let i=state.eggs.length-1;i>=0;i--){ if(state.eggs[i].hatchAt<=Date.now()){ const egg=state.eggs[i]; state.eggs.splice(i,1); const c=hatchEggNow(state,egg); events.push('🥚 Hatched: '+c.name+' ('+c.variant+')!'); } }
 // expeditions
 for(let i=state.expeditions.length-1;i>=0;i--){ const ex=state.expeditions[i]; if(ex.endsAt<=Date.now()){ state.expeditions.splice(i,1); ex.creatureIds.forEach(cid=>{const cc=state.creatures.find(x=>x.id===cid); if(cc)cc.assignment='habitat';});
   const gold=800+ex.durationHrs*600; state.gold+=gold; if(Math.random()<0.5)state.gems+=5; if(Math.random()<0.35){const r=RELICS[Math.floor(Math.random()*RELICS.length)]; if(!state.relicsOwned.includes(r.id)){state.relicsOwned.push(r.id); state.codexRelics.push(r.id); events.push('Relic found: '+r.name);} }
   events.push('Expedition returned: +'+fmt(gold)+' Gold '+ex.rewardText); } }
 // visitors
 state.visitorTimer-=dt;
 if(state.visitorTimer<=0){ state.visitorTimer=75+Math.random()*90;
  const visitor=rollVisitor(state);
  if(visitor){ state.creatures.push(visitor); state.stats.visitors=(state.stats.visitors||0)+1; syncQuests(state); events.push('🦋 Wild visitor joined: '+visitor.name+'!'); }
 }
 // auto salvager
 if(state.bots.salvager && state.creatures.length>45){
  const cand=state.creatures.filter(c=>c.rarity==='Common'&&!c.locked&&!c.favorite&&c.partySlot==='none').sort((a,b)=>calcStats(a,state).power-calcStats(b,state).power)[0];
  if(cand){ const g=salvageCreature(state,cand.id); if(g>0) events.push('Auto-Salvager converted '+cand.name+' → +'+g+' Essence'); }
 }
 refreshQuests(state); syncQuests(state);
 return events;
}
export function rollVisitor(state:GameState):Creature|null{
 // luring check
 const decorFlags=new Set<string>(); state.decorOwned.forEach(did=>{const d=DECOR.find(x=>x.id===did); d?.flags.forEach(f=>decorFlags.add(f));});
 const hour=new Date().getHours(); const nightNow=state.isNight;
 for(const r of LURING_RIDDLES){
  const weatherOk = r.weather===state.weather || r.weather==='Bubbles'&&state.ambience.includes('Bubble') || r.weather==='Fireplace'&&state.ambience.includes('Fire') || r.weather==='Storm'&&state.weather==='Storm' || r.weather==='Clear'&&state.weather==='Clear';
  const nightOk = r.night? nightNow : true;
  const decorOk = decorFlags.has(r.decorFlag);
  const habOk = state.selectedHabitat===r.habitat;
  const luck = relicHas(state,'spawn')?2:1;
  if(weatherOk&&nightOk&&decorOk&&habOk&&Math.random()<0.45*luck){
   const pool=SPECIES.filter(s=>s.rarity==='Mythic'||s.rarity==='Epic'); const sp=pool[Math.floor(Math.random()*pool.length)];
   return makeCreature(state,sp.id,{name:r.species+' (Lured!)',variant:'Bioluminescent',mutation:'Bioluminescent',level:12,rarity:'Mythic',source:'lured',assignment:'habitat'});
  }
 }
 if(Math.random()<0.55){ const sp=SPECIES[Math.floor(Math.random()*SPECIES.length)]; return makeCreature(state,sp.id,{level:3,source:'visitor',assignment:'habitat'}); }
 return null;
}
export interface OfflineSummary {hours:number;gold:number;eggs:number;levels:number;floors:number;mastery:number;resources:Record<string,number>;expeditions:number;visitors:string[]}
export function offlineProgress(state:GameState,now:number):OfflineSummary|null{
 const deltaSec=(now-(state.lastSeen||now))/1000;
 if(deltaSec<60) {state.lastSeen=now; return null;}
 const gm=globalMods(state); const capped=Math.min(deltaSec, gm.offlineDays*86400);
 const inc=habitatIncomePerSec(state); const gold=Math.floor(inc*capped);
 state.gold+=gold;
 let levels=0;
 state.creatures.forEach(c=>{ if(c.assignment!=='expedition'){ levels+=gainXp(c, capped*0.45*gm.xp); }});
 let eggs=0;
 for(let i=state.eggs.length-1;i>=0;i--){ if(state.eggs[i].hatchAt<=now){ hatchEggNow(state,state.eggs.splice(i,1)[0]); eggs++; } }
 const res:Record<string,number>={herbs:0,ore:0,potions:0,meals:0,food:0};
 state.creatures.forEach(c=>{ const cycles=Math.floor(capped/30); if(c.assignment==='forage'){res.herbs+=cycles*2;} if(c.assignment==='mine'){res.ore+=cycles*2;} if(c.assignment==='alchemy'){res.potions+=cycles;} if(c.assignment==='farm'){res.meals+=cycles*2;res.food+=cycles*5;} });
 Object.keys(res).forEach(k=>state.resources[k]=(state.resources[k]||0)+res[k]);
 let expDone=0;
 for(let i=state.expeditions.length-1;i>=0;i--){ if(state.expeditions[i].endsAt<=now){ const ex=state.expeditions.splice(i,1)[0]; ex.creatureIds.forEach(cid=>{const cc=state.creatures.find(x=>x.id===cid); if(cc)cc.assignment='habitat';}); state.gold+=1000*ex.durationHrs; expDone++; } }
 let floors=0, mastery=0;
 if(state.bots.collector || treeRank(state,'Architect')>=8){
  floors=Math.min(40,Math.floor(capped/600));
  if(floors>0){ const party=state.creatures.filter(c=>c.partySlot!=='none'); const pow=party.reduce((s,c)=>s+calcStats(c,state).power,0);
   const biomeId=state.biomeUnlocked[state.biomeUnlocked.length-1]||'meadow'; const cur=state.biomeFloor[biomeId]||0;
   // only farm if party power beats next floor roughly
   const enemyPow=EnemyPowEstimate(biomeId,cur+1);
   if(pow>enemyPow){ state.biomeFloor[biomeId]=cur+floors; state.stats.floorsCleared=(state.stats.floorsCleared||0)+floors; mastery=floors; state.masteryUnspent+=floors; state.gold+=floors*220; }
   else floors=0;
  }
 }
 const visitors:string[]=[];
 const visitorChances=Math.floor(capped/3600);
 for(let i=0;i<visitorChances;i++){ const v=rollVisitor(state); if(v){state.creatures.push(v); visitors.push(v.name); state.stats.visitors=(state.stats.visitors||0)+1;} }
 state.lastSeen=now; syncQuests(state);
 return {hours:Math.round(capped/360)/10,gold,eggs,levels,floors,mastery,resources:res,expeditions:expDone,visitors};
}
function EnemyPowEstimate(biomeId:string,floor:number){ const b=BIOMES.find(x=>x.id===biomeId)||BIOMES[0]; return Math.round((b.baseHp*Math.pow(1.14,floor)*0.4 + b.baseAtk*Math.pow(1.11,floor)*18)*3); }
export function saveToString(state:GameState):string{
 const json=JSON.stringify(state); return btoa(unescape(encodeURIComponent(json)));
}
export function loadFromString(b64:string):GameState|null{
 try{ const json=decodeURIComponent(escape(atob(b64.trim()))); const obj=JSON.parse(json); if(!obj||!obj.creatures) return null;
  const fresh=newGame(); const merged={...fresh,...obj}; merged.settings={...fresh.settings,...(obj.settings||{})}; merged.resources={...fresh.resources,...(obj.resources||{})}; merged.stats={...fresh.stats,...(obj.stats||{})};
  return merged as GameState;
 }catch{return null;}
}
export function partyCreatures(state:GameState){ return state.creatures.filter(c=>c.partySlot!=='none'); }