import { useEffect, useMemo, useRef, useState } from 'react';
import { BIOMES, DECOR, ELEMENTS, HABITATS, LURING_RIDDLES, MASTERY_NODES, PACKS, RARITY_COLOR, RELICS, SETS, SPECIES, TRAITS, QUEST_TEMPLATES, elementMul, speciesById, traitById } from './data/content';
import type { Battle, Creature, GameState, GearItem } from './engine/types';
import { ANOMALIES, ascendCreature, breedPair, calcStats, canUnlockBiome, claimQuest, codexPercent, codexTier, craftGear, enchantGear, fmt, fusePair, gainXp, generateGear, globalMods, hatchEggNow, habitatIncomePerSec, levelCap, loadFromString, masteryRank, newGame, offlineProgress, openPacks, partyCreatures, reforgeGear, rollVisitor, salvageCreature, saveToString, socketGem, stageFor, syncQuests, tickState, transferAffix, treeRank, xpNext } from './engine/game';
import { applyBattleRewards, createBattle, instantResolve, manualAction, partyPower, stepBattle } from './engine/combat';
import { cozyAudio } from './engine/audio';

const SAVE_KEY='sanctuary-save-v1';
function boot():{s:GameState,off:any}{
 try{ const raw=localStorage.getItem(SAVE_KEY); if(raw){ const loaded=loadFromString(raw); if(loaded){ const off=offlineProgress(loaded,Date.now()); return {s:loaded,off}; } } }catch{}
 const s=newGame(); return {s,off:null};
}
const BOOT=boot();
function clone(s:GameState):GameState{ return JSON.parse(JSON.stringify(s)); }
function timeLeft(ts:number){ const d=Math.max(0,ts-Date.now()); const h=Math.floor(d/3600000), m=Math.floor(d%3600000/60000), sec=Math.floor(d%60000/1000); return h>0? h+'h '+m+'m' : m>0? m+'m '+sec+'s' : sec+'s'; }

export function CreatureSVG({c,size=96}:{c:Creature,size?:number}){
 const p=c.palette; const g=c.genes;
 const bodyColor=p[0]; const dark=p[1]; const accent=p[2];
 const isPrismatic=c.variant==='Prismatic';
 const cls=isPrismatic?'prismatic':c.variant==='Foil'?'foil-sheen':'';
 const scale=c.mutation==='Giant'?1.15:c.mutation==='Miniature'?0.75:1;
 return (
  <div className={cls} style={{width:size*scale,height:size*scale,display:'inline-block',position:'relative'}}>
   {c.mutation==='Bioluminescent'||c.variant==='Bioluminescent'? <div style={{position:'absolute',inset:-6,borderRadius:'50%',background:'radial-gradient(circle,rgba(124,252,152,.45),transparent 70%)',animation:'pulseGlow 2s infinite'}}/>:null}
   <svg viewBox="0 0 100 100" width={size*scale} height={size*scale}>
    <ellipse cx="50" cy="86" rx="26" ry="6" fill="rgba(0,0,0,.25)"/>
    {g.body==='serpent' && <path d="M20 78 Q35 55 50 75 T82 70" stroke={bodyColor} strokeWidth="13" fill="none" strokeLinecap="round"/>}
    {g.body==='plant' && <><path d="M35 88 L65 88 L60 62 L40 62 Z" fill="#8d5a3b"/><path d="M50 62 Q48 38 50 28" stroke="#2e7d32" strokeWidth="5" fill="none"/><ellipse cx="38" cy="34" rx="13" ry="7" fill="#6fbf5a" transform="rotate(-30 38 34)"/><ellipse cx="62" cy="34" rx="13" ry="7" fill="#6fbf5a" transform="rotate(30 62 34)"/></>}
    {(g.body==='quadruped'||g.body==='beast') && <><ellipse cx="52" cy="62" rx="26" ry="17" fill={bodyColor}/><rect x="34" y="72" width="7" height="14" rx="3" fill={dark}/><rect x="62" y="72" width="7" height="14" rx="3" fill={dark}/></>}
    {g.body==='avian' && <><path d="M50 30 Q75 45 68 72 Q50 86 32 72 Q25 45 50 30" fill={bodyColor}/></>}
    {g.body==='aquatic' && <><path d="M28 58 Q50 38 76 58 Q50 78 28 58" fill={bodyColor}/><path d="M74 58 L88 44 L88 72 Z" fill={accent}/></>}
    {g.body==='insect' && <><ellipse cx="42" cy="62" rx="14" ry="18" fill={bodyColor}/><ellipse cx="60" cy="62" rx="14" ry="18" fill={dark}/></>}
    {g.body==='amorphous' && <path d="M30 82 Q28 45 50 32 Q72 45 70 82 Q58 74 50 84 Q42 74 30 82" fill={bodyColor}/>}
    {g.body==='golem' && <><rect x="30" y="48" width="40" height="34" rx="6" fill={bodyColor}/><rect x="24" y="54" width="12" height="24" rx="4" fill={dark}/><rect x="64" y="54" width="12" height="24" rx="4" fill={dark}/></>}
    {g.wings==='feather' && <><path d="M62 52 Q86 38 84 62 Q72 68 62 62" fill={accent} opacity=".9"/><path d="M38 52 Q14 38 16 62 Q28 68 38 62" fill={accent} opacity=".7"/></>}
    {g.wings==='membrane' && <><path d="M60 48 Q88 30 86 58 Q70 60 60 58" fill={accent} opacity=".65"/><path d="M40 48 Q12 30 14 58 Q30 60 40 58" fill={accent} opacity=".65"/></>}
    {g.wings==='crystal' && <><path d="M62 44 L84 28 L80 52 Z" fill="#bde0fe" opacity=".9"/><path d="M38 44 L16 28 L20 52 Z" fill="#bde0fe" opacity=".8"/></>}
    {g.wings==='fin' && <path d="M52 40 Q64 22 72 36 Q60 46 52 40" fill={accent}/>}
    {/* head */}
    <circle cx={g.body==='serpent'?24:38} cy={g.body==='serpent'?62:g.body==='plant'?26:48} r="16" fill={bodyColor}/>
    {g.ears==='antlers' && <><path d="M30 36 L22 20 M26 28 L16 24 M46 36 L54 20 M50 28 L60 24" stroke={accent} strokeWidth="3" strokeLinecap="round"/></>}
    {g.ears==='pointy' && <><path d="M28 36 L24 18 L38 30 Z" fill={dark}/><path d="M48 36 L52 18 L58 30 Z" fill={dark}/></>}
    {g.ears==='floppy' && <><ellipse cx="24" cy="46" rx="6" ry="12" fill={dark}/><ellipse cx="52" cy="46" rx="6" ry="12" fill={dark}/></>}
    {g.ears==='antenna' && <><path d="M34 34 Q28 16 18 18 M42 34 Q48 16 58 18" stroke={accent} strokeWidth="3" fill="none"/><circle cx="18" cy="18" r="4" fill={accent}/><circle cx="58" cy="18" r="4" fill={accent}/></>}
    {g.ears==='fins' && <><path d="M24 42 L10 34 L16 50 Z" fill={accent}/><path d="M52 42 L66 34 L60 50 Z" fill={accent}/></>}
    {g.head==='horned' && <path d="M28 36 Q20 24 28 18 Q36 26 34 36 M50 36 Q58 24 50 18 Q42 26 44 36" fill={accent}/>}
    {g.head==='crest' && <path d="M28 34 Q38 14 48 34 Q38 28 28 34" fill={accent}/>}
    {g.head==='beaked' && <path d="M24 50 L8 56 L24 60 Z" fill={accent}/>}
    {g.head==='snout' && <ellipse cx="24" cy="54" rx="9" ry="6" fill={accent}/>}
    {c.mutation==='Crystalized' && <path d="M38 18 L44 6 L50 18 L44 28 Z" fill="#dff4ff"/>}
    {/* eyes */}
    {Array.from({length:Math.min(4,g.eyes)}).map((_,i)=><circle key={i} cx={(g.body==='serpent'?18:30)+i*7} cy={g.body==='plant'?24:(g.body==='serpent'?60:46)} r="2.6" fill="#141414"/>)}
    <path d="M28 56 Q34 60 40 56" stroke="#141414" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
    {/* pattern */}
    {g.pattern==='spots' && <><circle cx="56" cy="56" r="5" fill={accent} opacity=".85"/><circle cx="66" cy="66" r="4" fill={accent} opacity=".7"/><circle cx="48" cy="68" r="3" fill={dark} opacity=".6"/></>}
    {g.pattern==='stripes' && <><path d="M48 48 L56 74 M60 46 L66 72" stroke={dark} strokeWidth="4" opacity=".55"/></>}
    {g.pattern==='rings' && <><circle cx="58" cy="62" r="9" fill="none" stroke={accent} strokeWidth="3"/><circle cx="58" cy="62" r="4" fill="none" stroke={dark} strokeWidth="2"/></>}
    {g.pattern==='spore' && <><circle cx="50" cy="52" r="3" fill="#e9ff70"/><circle cx="62" cy="62" r="2.5" fill="#e9ff70"/><circle cx="44" cy="66" r="2" fill="#fff"/></>}
    {g.pattern==='scales' && <><path d="M46 58 Q54 50 62 58 Q54 66 46 58" fill={accent} opacity=".6"/><path d="M54 68 Q62 60 70 68 Q62 76 54 68" fill={accent} opacity=".5"/></>}
    {g.pattern==='stars' && <><path d="M58 54 l2 5 5 1 -4 3 1 5 -4-2 -4 2 1-5 -4-3 5-1z" fill={accent}/></>}
    {/* tail */}
    {g.tail==='curled' && <path d="M76 64 Q90 58 86 46" stroke={dark} strokeWidth="5" fill="none" strokeLinecap="round"/>}
    {g.tail==='feather' && <path d="M76 66 Q92 60 90 44" stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round"/>}
    {g.tail==='fin' && <path d="M76 62 L90 50 L90 74 Z" fill={accent}/>}
    {g.tail==='long' && <path d="M76 68 Q94 70 96 84" stroke={bodyColor} strokeWidth="5" fill="none" strokeLinecap="round"/>}
    {g.tail==='spade' && <path d="M76 66 L90 58 L88 72 Z" fill={dark}/>}
   </svg>
  </div>
 );
}
function Bar({v,max,color='#5fc46a'}:{v:number,max:number,color?:string}){ const pct=Math.max(0,Math.min(100,max?v/max*100:0)); return <div style={{height:8,background:'rgba(255,255,255,.12)',borderRadius:99,overflow:'hidden'}}><div style={{width:pct+'%',height:'100%',background:color,transition:'width .3s'}}/></div>; }
function Tip({text,children}:{text:string,children:any}){ return <span className="tooltip" style={{display:'contents'}}>{children}<span className="tip">{text}</span></span>; }

const TABS=['Sanctuary','Creatures','Party & Macros','Packs','Realms','Lab & Forge','Mastery','Codex','Quests & Town','Settings'];
const GAMBITS=['Balanced','Heal Lowest Ally','Focus Highest ATK','Target Lowest HP','Frontline Brawler','IF Ally HP<40% Heal'];

export default function App(){
 const [state,setState]=useState<GameState>(BOOT.s);
 const [offline,setOffline]=useState<any>(BOOT.off);
 const [tab,setTab]=useState('Sanctuary');
 const [toasts,setToasts]=useState<{id:number,text:string}[]>([]);
 const [selectedId,setSelectedId]=useState<string>('');
 const [battle,setBattle]=useState<Battle|null>(null);
 const [packResult,setPackResult]=useState<any>(null);
 const [search,setSearch]=useState(''); const [elemF,setElemF]=useState('All'); const [varF,setVarF]=useState('All'); const [sortBy,setSortBy]=useState('Power');
 const [breedA,setBreedA]=useState(''); const [breedB,setBreedB]=useState(''); const [fuseA,setFuseA]=useState(''); const [fuseB,setFuseB]=useState('');
 const [realmBiome,setRealmBiome]=useState('meadow'); const [realmFloor,setRealmFloor]=useState(1); const [anomaly,setAnomaly]=useState('none');
 const [expeditionPicks,setExpeditionPicks]=useState<string[]>([]);
 const [importText,setImportText]=useState(''); const [exportText,setExportText]=useState('');
 const [decorHab,setDecorHab]=useState('Terrarium');
 const appliedBattleRef=useRef<string>('');
 const saveTickRef=useRef(0);
 const stateRef=useRef(state); stateRef.current=state;

 const gm=useMemo(()=>globalMods(state),[state]);
 const selected=state.creatures.find(c=>c.id===selectedId)||state.creatures[0];
 const party=partyCreatures(state);
 const income=useMemo(()=>habitatIncomePerSec(state),[state]);
 const codex=codexPercent(state);

 function toast(text:string){ const id=Date.now()+Math.random(); setToasts(t=>[...t.slice(-5),{id,text}]); setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),5200); }
 function commit(s:GameState,msgs?:string[]){ setState(s); if(msgs) msgs.forEach(m=>toast(m)); }
 function applyDrops(s:GameState,b:Battle):string[]{
  const msgs:string[]=[]; if(!b.victory) return msgs;
  if(Math.random()<0.45){ const g=generateGear(s,1+Math.floor(b.floor/10), b.floor%10===0?1:0); s.gearBag.push(g); s.stats.gearGot=(s.stats.gearGot||0)+1; msgs.push('🎒 Loot: '+g.name+' ('+g.rarity+')'); }
  if(Math.random()<0.18){ const gem=['Ruby Ember Gem','Sapphire Tide Gem','Topaz Volt Gem','Emerald Flora Gem','Amethyst Mystic Gem','Onyx Umbra Gem','Diamond Astral Gem','Opal Gale Gem'][Math.floor(Math.random()*8)]; s.gemBag.push(gem); msgs.push('💎 Gem: '+gem); }
  if(b.floor%10===0&&Math.random()<0.55){ const unowned=RELICS.filter(r=>!s.relicsOwned.includes(r.id)); if(unowned.length){ const r=unowned[Math.floor(Math.random()*unowned.length)]; s.relicsOwned.push(r.id); if(!s.codexRelics.includes(r.id))s.codexRelics.push(r.id); msgs.push('🏆 Relic Vault: '+r.name+'!'); } }
  syncQuests(s); return msgs;
 }
 function finishBattle(s:GameState,b:Battle){
  applyBattleRewards(s,b); const drops=applyDrops(s,b); if(b.victory&&b.id!==appliedBattleRef.current){} 
  return drops;
 }
 // autosave + tick
 useEffect(()=>{
  const iv=setInterval(()=>{
   saveTickRef.current++;
   if(battle&&!battle.finished){
    setBattle(prev=>{ if(!prev||prev.finished)return prev; const cur=stateRef.current; let b=structuredClone(prev); const steps=cur.settings.speed||1; for(let i=0;i<steps;i++){ stepBattle(b,cur); if(b.finished)break; }
     if(b.finished&&appliedBattleRef.current!==b.id){ appliedBattleRef.current=b.id; const s=clone(cur); const drops=finishBattle(s,b); setState(s); drops.forEach(toast); toast(b.victory?'Victory! Rewards banked.':'Defeat — Mastery earned.'); if(cur.settings.chimes)cozyAudio.chime(); }
     return b; });
    return;
   }
   setState(prev=>{ const s=clone(prev); const events=tickState(s,1); if(events.length){ events.slice(0,3).forEach(toast); if(events.some(e=>e.includes('Hatched')||e.includes('visitor'))&&prev.settings.chimes)cozyAudio.chime(); } return s; });
   if(saveTickRef.current%30===0){ try{ const oldBak2=localStorage.getItem(SAVE_KEY+'-bak2'); const oldMain=localStorage.getItem(SAVE_KEY); if(oldBak2)localStorage.setItem(SAVE_KEY+'-bak1',oldBak2); if(oldMain)localStorage.setItem(SAVE_KEY+'-bak2',oldMain); localStorage.setItem(SAVE_KEY,saveToString(stateRef.current)); }catch{} }
  },1000);
  return ()=>clearInterval(iv);
 },[battle,state.settings.speed,state.settings.chimes]);
 // Note state in interval closure: we use functional setState for tick; battle steps use latest render state via dep.

 useEffect(()=>{ if(state.settings.audioOn){ cozyAudio.start(state.settings); } else { cozyAudio.stop(); } },[state.settings.audioOn,state.settings.lofi,state.settings.rain,state.settings.fire,state.settings.bubbles,state.settings.birds,state.settings.hum,state.settings.volume]);

 function doPacks(packId:string,count:number){
  const s=clone(state); const res=openPacks(s,packId,count);
  if(!res.ok){ toast(res.msg); return; }
  setState(s); setPackResult({created:res.created,essence:res.essence,cost:res.cost,packName:packId,count});
  const newSpecies=res.created.filter((c:Creature,idx:number,arr:Creature[])=>arr.findIndex(x=>x.speciesId===c.speciesId)===idx).length;
  toast('Opened '+count+' packs — '+res.created.length+' creatures! +'+res.essence+' Essence from duplicates.');
  if(res.created.some((c:Creature)=>RARITY_COLOR[c.rarity]==='#ffe14d'||c.rarity==='Mythic'||c.variant==='Prismatic')&&state.settings.chimes)cozyAudio.chime();
 }
 function startBattle(instant=false){
  const s=state;
  if(instant){ const s2=clone(s); const b=instantResolve(s2,realmBiome,realmFloor,anomaly); if(!b){toast('Build a party first (Party & Macros)');return;} appliedBattleRef.current=b.id; const drops=finishBattle(s2,b); setState(s2); setBattle(b); drops.forEach(toast); toast(b.victory?'Instant Victory!':'Instant Defeat — Mastery banked.'); return; }
  const b=createBattle(s,realmBiome,realmFloor,anomaly); if(!b){toast('Build a party first (Party & Macros)');return;}
  appliedBattleRef.current=''; setBattle(b); setTab('Realms');
 }
 function autoFarm(){
  const s=clone(state); let floor=realmFloor; let cleared=0;
  for(let i=0;i<10;i++){ const b=instantResolve(s,realmBiome,floor,anomaly); if(!b)break; appliedBattleRef.current=b.id; finishBattle(s,b); if(!b.victory)break; cleared++; floor++; }
  setRealmFloor(floor); setState(s); toast('Auto-Farm cleared '+cleared+' floors (stopped at '+(cleared<10?'defeat wall':'10 cap')+').');
 }
 function feedFrenzy(){
  const s=clone(state); s.frenzyUntil=Date.now()+30000; let bonus=0;
  s.creatures.forEach(c=>{ c.mood=100; c.hunger=Math.max(0,c.hunger-30); gainXp(c,5*globalMods(s).xp); });
  if(s.relicsEquipped.some(id=>RELICS.find(r=>r.id===id)?.effect==='clicklightning')){ bonus=Math.floor(Math.random()*80); s.gold+=bonus; }
  setState(s); toast('🍓 Feeding Frenzy! 3x Growth for 30s.'+(bonus?' ⚡ Lightning bonus +'+bonus+' Gold':''));
  if(s.settings.chimes)cozyAudio.chime();
 }
 function setParty(c:Creature,slot:string){
  const s=clone(state); const tc=s.creatures.find(x=>x.id===c.id); if(!tc)return;
  // clear slot occupant
  s.creatures.forEach(x=>{ if(x.partySlot===slot){x.partySlot='none'; x.assignment='habitat';} });
  if(slot==='none'){ tc.partySlot='none'; tc.assignment='habitat'; }
  else { tc.partySlot=slot; tc.assignment=slot.startsWith('front')?'partyFront':'partyBack'; }
  setState(s);
 }
 function autoAssignParty(){
  const s=clone(state); s.creatures.forEach(c=>{c.partySlot='none'; if(c.assignment.startsWith('party'))c.assignment='habitat';});
  const sorted=[...s.creatures].sort((a,b)=>calcStats(b,s).power-calcStats(a,s).power);
  const fronts=sorted.slice(0,3), backs=sorted.slice(3,6);
  fronts.forEach((c,i)=>{c.partySlot='front'+i;c.assignment='partyFront';});
  backs.forEach((c,i)=>{c.partySlot='back'+i;c.assignment='partyBack';});
  setState(s); toast('Auto-assigned strongest 6 to your party.');
 }
 function buyDecor(d:any){
  const s=clone(state);
  if(s.decorOwned.includes(d.id)){toast('Already owned');return;}
  if(d.gems>0){ if(s.gems<d.gems){toast('Need '+d.gems+' Astral Gems');return;} s.gems-=d.gems; }
  else { if(s.gold<d.cost){toast('Need '+fmt(d.cost)+' Gold');return;} s.gold-=d.cost; }
  s.decorOwned.push(d.id); if(!s.codexDecor.includes(d.id))s.codexDecor.push(d.id); const arr=s.habitatDecor[d.habitat]||[]; arr.push(d.id); s.habitatDecor[d.habitat]=arr;
  setState(s); toast('Installed '+d.emoji+' '+d.name+' in '+d.habitat+' (+'+d.income+' ticket/s)');
 }
 function buyHabitat(h:any){
  const s=clone(state); if(s.habitatsUnlocked.includes(h.id))return;
  if(s.gold<h.cost){toast('Need '+fmt(h.cost)+' Gold');return;} s.gold-=h.cost; s.habitatsUnlocked.push(h.id); s.selectedHabitat=h.id; setState(s); toast(h.emoji+' '+h.id+' unlocked!');
 }
 function dispatchExpedition(hrs:number){
  if(!expeditionPicks.length){toast('Pick 1-3 creatures below');return;}
  const s=clone(state); const ids=expeditionPicks.slice(0,3);
  ids.forEach(id=>{const c=s.creatures.find(x=>x.id===id); if(c)c.assignment='expedition';});
  s.expeditions.push({id:'exp_'+Date.now(),name:hrs+'h Expedition',creatureIds:ids,endsAt:Date.now()+hrs*3600000,durationHrs:hrs,rewardText:'Relics, gold & biome keys'});
  setExpeditionPicks([]); setState(s); toast('Expedition dispatched for '+hrs+'h — rewards also resolve offline.');
 }
 const filtered=useMemo(()=>{
  let arr=state.creatures.filter(c=>{
   const q=search.toLowerCase(); const main=(c.name+' '+(speciesById(c.speciesId)?.name||'')+' '+c.element).toLowerCase();
   return (!q||main.includes(q)) && (elemF==='All'||c.element===elemF) && (varF==='All'||c.variant===varF||c.mutation===varF);
  });
  const sortF=(a:Creature,b:Creature)=> sortBy==='Power'?calcStats(b,state).power-calcStats(a,state).power: sortBy==='Income'?calcStats(b,state).income-calcStats(a,state).income: sortBy==='Level'?b.level-a.level: a.name.localeCompare(b.name);
  return arr.sort(sortF);
 },[state,search,elemF,varF,sortBy]);

 // ----- Strip mode -----
 if(state.settings.strip){
  return <div style={{minHeight:'100vh',background:'linear-gradient(180deg,transparent 60%,rgba(10,20,14,.4))',position:'relative'}}>
   <div style={{display:'flex',justifyContent:'space-between',padding:12}}>
    <div className="chip">🌿 Sanctuary Tiny Strip — Desktop Companion</div>
    <div style={{display:'flex',gap:8}}>
     <button className="btn" onClick={feedFrenzy}>🍓 Feed Frenzy</button>
     <button className="btn alt" onClick={()=>{const s=clone(state);s.settings.strip=false;setState(s);}}>⛶ Full Sanctuary</button>
    </div>
   </div>
   <div style={{padding:'0 16px',opacity:.85,fontSize:13}}>Your creatures roam, nap and drop tickets while you work. They never die, starve or run away. Gold ticking: <b>{fmt(income)}/s</b></div>
   <div className="strip-mode" style={{position:'fixed',left:0,right:0,bottom:0,height:190,display:'flex',alignItems:'flex-end',gap:6,padding:'10px 14px',overflowX:'auto'}} onClick={feedFrenzy}>
    {state.creatures.filter(c=>c.assignment==='habitat').slice(0,18).map((c,i)=>(
     <div key={c.id} className="wander" style={{animationDelay:(i*0.7)+'s',textAlign:'center',flex:'0 0 auto'}} title={c.name} onClick={(e)=>{e.stopPropagation(); const s=clone(state); const tc=s.creatures.find(x=>x.id===c.id); if(tc){tc.mood=100; gainXp(tc,8);} setState(s); toast(c.name+' loves the snack! +mood');}}>
      <CreatureSVG c={c} size={72}/>
      <div style={{fontSize:10,maxWidth:80,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.name}</div>
     </div>))}
    {!state.creatures.some(c=>c.assignment==='habitat')&&<div style={{padding:20}}>Assign creatures to Habitat in Sanctuary mode.</div>}
   </div>
   <div style={{position:'fixed',right:12,bottom:200,display:'flex',flexDirection:'column',gap:6}}>{toasts.map(t=><div key={t.id} className="card" style={{maxWidth:320,fontSize:13}}>{t.text}</div>)}</div>
  </div>;
 }

 const tutorialSteps=[
  {done:state.stats.packsOpened>0,label:'Open a Booster Pack (Packs tab) — 5 creatures per pack'},
  {done:party.length>=3,label:'Assign 3+ creatures to your Party (Party & Macros)'},
  {done:(state.stats.battlesWon||0)>0,label:'Win a Realm battle (Realms tab) — try Instant Resolve'},
  {done:state.eggs.length>0||state.stats.born>3,label:'Breed two creatures in the Lab (& hatch the egg)'},
  {done:state.decorOwned.length>0,label:'Buy Decor for your Habitat to boost tickets & lure visitors'},
  {done:treeRank(state,'Tamer')+treeRank(state,'Battler')+treeRank(state,'Architect')+treeRank(state,'Alchemist')>0,label:'Spend Mastery Points (Mastery tab) — earned even on defeat'},
 ];

 return <div>
  {/* Header */}
  <header style={{position:'sticky',top:0,zIndex:30,background:'rgba(13,26,19,.95)',backdropFilter:'blur(8px)',borderBottom:'1px solid rgba(255,255,255,.12)',padding:'10px 16px'}}>
   <div style={{display:'flex',flexWrap:'wrap',gap:10,alignItems:'center',justifyContent:'space-between'}}>
    <div>
     <div style={{fontSize:22,fontWeight:900}}>🌿 Sanctuary <span style={{fontSize:13,opacity:.75}}>Creature Collector Idle RPG</span></div>
     <div style={{fontSize:12,opacity:.8}}>Codex {codex.toFixed(1)}% (Bonus Tier {codexTier(state)}) · Played {fmt(state.stats.playSeconds||0)}s · {state.creatures.length} creatures · 💰 {fmt(income)}/s tickets</div>
    </div>
    <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>
     <Tip text="Gold: habitat tickets, drops & dungeons. Spend on packs, food, decor, forge."><span className="chip">🪙 {fmt(state.gold,state.settings.sci)}</span></Tip>
     <Tip text="Essence Shards: salvage duplicates & clears. Spend on Fusion Altar & reforge."><span className="chip">🔮 {fmt(state.essence,state.settings.sci)}</span></Tip>
     <Tip text="Astral Gems: quests, bounties, achievements. Decor, portals & automation."><span className="chip">💎 {fmt(state.gems)}</span></Tip>
     <Tip text="Mastery Points: +1 per Realm floor, even on defeat. Spend in Mastery tab."><span className="chip">⭐ {state.masteryUnspent} Mastery</span></Tip>
     <span className="chip">🌿{fmt(state.resources.herbs||0)} 🪨{fmt(state.resources.ore||0)} 🧪{fmt(state.resources.potions||0)} 🍞{fmt(state.resources.meals||0)} 🍓{fmt(state.resources.food||0)}</span>
     <button className="btn alt" onClick={()=>{const s=clone(state);s.settings.strip=true;setState(s);}}>▬ Tiny Strip</button>
     <button className="btn gold" onClick={feedFrenzy}>🍓 Frenzy {Date.now()<state.frenzyUntil?'ACTIVE':''}</button>
    </div>
   </div>
   <nav style={{display:'flex',gap:6,overflowX:'auto',marginTop:10,paddingBottom:2}}>
    {TABS.map(t=><button key={t} className={'tab-btn'+(tab===t?' active':'')} onClick={()=>setTab(t)}>{t}</button>)}
   </nav>
  </header>

  {state.tutorial<99 && <div className="card" style={{margin:'12px 16px 0',background:'linear-gradient(90deg,rgba(46,125,82,.35),rgba(255,209,102,.15))'}}>
   <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8}}><b>🎓 60-Second Onboarding</b><button className="btn ghost" onClick={()=>{const s=clone(state);s.tutorial=99;setState(s);}}>Dismiss</button></div>
   <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>{tutorialSteps.map((s,i)=><span key={i} className="chip" style={{background:s.done?'#2e7d52':'rgba(255,255,255,.12)',padding:'6px 10px'}}>{s.done?'✓ ':'○ '}{s.label}</span>)}</div>
   <div style={{fontSize:12,opacity:.85,marginTop:6}}>Zero-stress: creatures never die or run away. Hover anything for exact formulas. Your save auto-backs-up every 30s.</div>
  </div>}

  <main style={{padding:16,maxWidth:1500,margin:'0 auto'}}>
  {tab==='Sanctuary' && <div>
   <div style={{display:'flex',flexWrap:'wrap',gap:10,marginBottom:12}}>
    {HABITATS.map(h=>{ const unlocked=state.habitatsUnlocked.includes(h.id); return <button key={h.id} className="card" style={{textAlign:'left',minWidth:170,border:state.selectedHabitat===h.id?'2px solid #ffd166':'',color:'inherit'}} onClick={()=>{ if(unlocked){const s=clone(state);s.selectedHabitat=h.id;setState(s);} }}>
     <div style={{fontSize:22}}>{h.emoji} <b>{h.id}</b></div><div style={{fontSize:12,opacity:.85}}>{h.desc}</div>
     <div style={{fontSize:12,marginTop:6}}>{unlocked? 'Capacity '+(h.cap+masteryRank(state,'m_Architect_0'))+' · Selected' : '🪙 '+fmt(h.cost)+' — Click card in shop below / here to buy'}</div>
     {!unlocked&&<button className="btn" style={{marginTop:8}} onClick={(e)=>{e.stopPropagation();buyHabitat(h);}}>Unlock {fmt(h.cost)}g</button>}
    </button>;})}
   </div>

   <div className="card" style={{padding:0,overflow:'hidden',marginBottom:14}}>
    <div style={{padding:12,display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',justifyContent:'space-between',background:'rgba(0,0,0,.25)'}}>
     <b>{state.selectedHabitat} Diorama</b>
     <div style={{display:'flex',flexWrap:'wrap',gap:6,alignItems:'center'}}>
      <span style={{fontSize:12}}>Weather:</span>
      {['Clear','Rain','Storm'].map(w=><button key={w} className="btn ghost" style={{background:state.weather===w?'#2e7d52':''}} onClick={()=>{const s=clone(state);s.weather=w;setState(s);}}>{w}</button>)}
      <button className="btn ghost" style={{background:state.isNight?'#35566b':''}} onClick={()=>{const s=clone(state);s.isNight=!s.isNight;setState(s);}}>{state.isNight?'🌙 Night':'☀️ Day'}</button>
      <select value={state.ambience} onChange={e=>{const s=clone(state);s.ambience=e.target.value;setState(s);}}>
       {['Forest Birds','Rain','Fireplace','Underwater Bubbles','Synth Hum','Lo-Fi Rain'].map(a=><option key={a}>{a}</option>)}
      </select>
      <button className="btn gold" onClick={feedFrenzy}>🍓 Drop Food — Frenzy</button>
     </div>
    </div>
    <div style={{minHeight:260,background: state.selectedHabitat==='Aquarium'?'linear-gradient(180deg,#0b3d5c,#061e2e)': state.selectedHabitat==='Volcanic Cavern'?'linear-gradient(180deg,#3d1408,#1a0a05)': state.selectedHabitat==='Cyber Vault'?'linear-gradient(180deg,#101736,#0a0d24)': state.selectedHabitat==='Cloud Pasture'?'linear-gradient(180deg,#7ec8e3,#dceefc)':'linear-gradient(180deg,#bfe3a8 0%,#5a9e4b 70%,#3a6b32)',position:'relative',padding:16,cursor:'pointer'}} onClick={feedFrenzy}>
     <div style={{position:'absolute',top:10,right:14,fontSize:12,background:'rgba(0,0,0,.35)',padding:'4px 10px',borderRadius:99}}>{state.weather} · {state.isNight?'Night':'Day'} · {state.ambience} · Tickets {fmt(income)}/s</div>
     <div style={{display:'flex',flexWrap:'wrap',gap:14,paddingTop:34}}>
      {state.creatures.filter(c=>c.assignment==='habitat').slice(0,14).map((c,i)=>(
       <div key={c.id} className="wander bob" style={{animationDelay:(i*0.45)+'s',textAlign:'center',cursor:'pointer'}} onClick={(e)=>{e.stopPropagation(); setSelectedId(c.id); setTab('Creatures');}} title={c.name+' — click to manage'}>
        <CreatureSVG c={c} size={86}/><div style={{fontSize:11,fontWeight:700,textShadow:'0 1px 3px #000'}}>{c.name}</div><div style={{fontSize:10,opacity:.9}}>Lv{c.level} · {c.variant}</div>
       </div>))}
      {!state.creatures.some(c=>c.assignment==='habitat')&&<div style={{background:'rgba(0,0,0,.4)',padding:16,borderRadius:12}}>No habitat residents — assign creatures via Creatures tab (Assignment → Habitat).</div>}
     </div>
     <div style={{marginTop:10,fontSize:18}}>{(state.habitatDecor[state.selectedHabitat]||[]).map(did=>{const d=DECOR.find(x=>x.id===did); return <span key={did} title={d?.name}>{d?.emoji} </span>;})}</div>
    </div>
   </div>

   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:14}}>
    <div className="card">
     <h3 style={{marginTop:0}}>🥚 Eggs ({state.eggs.length}/{gm.eggSlots+2})</h3>
     {state.eggs.length===0&&<div style={{opacity:.8,fontSize:13}}>No eggs. Breed in Lab & Forge.</div>}
     {state.eggs.map(e=><div key={e.id} style={{display:'flex',justifyContent:'space-between',gap:8,marginBottom:8}}><span>{e.name} · {e.variant} {e.mutation!=='None'&&'· '+e.mutation}<br/><small>Hatches in {timeLeft(e.hatchAt)}</small></span><button className="btn" disabled={Date.now()<e.hatchAt} onClick={()=>{const s=clone(state); const egg=s.eggs.find(x=>x.id===e.id); if(egg){s.eggs=s.eggs.filter(x=>x.id!==e.id); const c=hatchEggNow(s,egg); setState(s); toast('🥚 Hatched '+c.name+'!');}}}>Hatch</button></div>)}
     <h4>🤖 Helper Bots (earned QoL)</h4>
     {([['collector','Auto-Collector','Auto-farms cleared realm floors offline'],['feeder','Auto-Feeder','Keeps habitat creatures happy'],['breeder','Auto-Breeder','Eggs hatch promptly; queue breed in Lab'],['salvager','Auto-Salvager','Converts weak Commons to Essence']] as any).map(([k,name,desc]:any)=>(
      <div key={k} style={{display:'flex',justifyContent:'space-between',marginBottom:6}}><span><b>{name}</b><br/><small style={{opacity:.8}}>{desc}</small></span>
      {state.bots[k]?<span className="chip" style={{background:'#2e7d52'}}>Active</span>:<button className="btn gold" onClick={()=>{ if(state.gems<30){toast('Need 30 Astral Gems');return;} const s=clone(state); s.gems-=30; s.bots[k]=true; setState(s); toast(name+' activated!');}}>30💎 Unlock</button>}</div>))}
    </div>
    <div className="card">
     <h3 style={{marginTop:0}}>🦋 Wild Visitor Riddle Book</h3>
     <div style={{fontSize:12,opacity:.85,marginBottom:8}}>Set Weather + Night + Ambience + Decor + Habitat above, then wait — visitors arrive on the tick. Matching all clues dramatically raises Mythic odds.</div>
     {LURING_RIDDLES.map(r=><div key={r.species} style={{marginBottom:8,fontSize:13}}><b>{r.species}</b> — {r.conditions}<br/><span style={{opacity:.8}}>{r.hint}</span></div>)}
     <button className="btn alt" onClick={()=>{const s=clone(state); const v=rollVisitor(s); if(v){s.creatures.push(v); setState(s); toast('A visitor joined: '+v.name);} else toast('Nothing yet — match more clues / wait a tick.');}}>Try Luring Now</button>
    </div>
    <div className="card">
     <h3 style={{marginTop:0}}>💼 Professions</h3>
     <div style={{fontSize:13,opacity:.9,marginBottom:8}}>Assign non-party creatures in Creatures tab. Every 30s: Forage→🌿 herbs · Mine→🪨 ore/gems · Alchemy→🧪 potions · Farm→🍞 meals/food.</div>
     {(['forage','mine','alchemy','farm'] as const).map(p=>{ const list=state.creatures.filter(c=>c.assignment===p); return <div key={p} style={{marginBottom:6}}><b style={{textTransform:'capitalize'}}>{p}</b>: {list.length? list.map(c=>c.name+' Lv'+c.level).join(', '):'— none assigned'}</div>;})}
     <div style={{marginTop:10,fontSize:13}}>Party creatures still slow-grow; everyone gains passive XP over real time (Baby→Juvenile→Adult at Lv15→Elder Lv30).</div>
    </div>
   </div>

   <div className="card" style={{marginTop:14}}>
    <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8}}><h3 style={{margin:0}}>🛋️ Decor Shop — {decorHab}</h3>
     <div style={{display:'flex',gap:6}}>{HABITATS.map(h=><button key={h.id} className="btn ghost" style={{background:decorHab===h.id?'#2e7d52':''}} onClick={()=>setDecorHab(h.id)}>{h.emoji} {h.id}</button>)}</div></div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))',gap:10,marginTop:12}}>
     {DECOR.filter(d=>d.habitat===decorHab).map(d=>{const owned=state.decorOwned.includes(d.id); return <div key={d.id} className="card" style={{textAlign:'center'}}>
      <div style={{fontSize:30}}>{d.emoji}</div><div style={{fontWeight:700,fontSize:13}}>{d.name}</div><div style={{fontSize:11,opacity:.8}}>+{d.income} ticket/s · {d.kind}</div>
      {owned?<span className="chip" style={{background:'#2e7d52',marginTop:6}}>Installed</span>:<button className="btn" style={{marginTop:6}} onClick={()=>buyDecor(d)}>{d.gems? d.gems+' 💎' : '🪙 '+fmt(d.cost)}</button>}
     </div>;})}
    </div>
   </div>
  </div>}

  {tab==='Creatures' && <div>
   <div className="card" style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',marginBottom:12}}>
    <input placeholder="🔍 Search name / species / element…" value={search} onChange={e=>setSearch(e.target.value)} style={{minWidth:220}}/>
    <select value={elemF} onChange={e=>setElemF(e.target.value)}><option>All</option>{ELEMENTS.map(e=><option key={e}>{e}</option>)}</select>
    <select value={varF} onChange={e=>setVarF(e.target.value)}><option>All</option>{['Standard','Foil','Albino','Obsidian','Bioluminescent','Prismatic','Crystalized','Giant','Miniature','Starflecked'].map(e=><option key={e}>{e}</option>)}</select>
    <select value={sortBy} onChange={e=>setSortBy(e.target.value)}>{['Power','Income','Level','Name'].map(e=><option key={e}>{e}</option>)}</select>
    <span className="chip">{filtered.length} shown / {state.creatures.length} stored</span>
    <button className="btn danger" onClick={()=>{ if(!confirm('Bulk-salvage ALL Common, unlocked, non-favorite, non-party creatures? This grants Essence.'))return; const s=clone(state); let gained=0,count=0; [...s.creatures].forEach(c=>{ if(c.rarity==='Common'&&!c.locked&&!c.favorite&&c.partySlot==='none'){ gained+=salvageCreature(s,c.id); count++; }}); setState(s); toast('Salvaged '+count+' Commons → +'+gained+' Essence');}}>Bulk-Release Commons</button>
   </div>

   {selected && (()=>{ const st=calcStats(selected,state); const sp=speciesById(selected.speciesId);
    return <div className="card" style={{marginBottom:14,display:'flex',flexWrap:'wrap',gap:16}}>
     <div style={{textAlign:'center'}}><CreatureSVG c={selected} size={150}/><div style={{fontWeight:900,fontSize:18}}>{selected.name}</div><div style={{fontSize:12}}>{sp?.name} · {selected.element}/{sp?.sub} · {selected.rarity} · {selected.variant} {selected.mutation!=='None'&&'· '+selected.mutation}</div><div style={{fontSize:12,opacity:.85}}>{selected.stage} Lv{selected.level} · ★{selected.stars} · Ascensions {selected.ascensions} · Cap Lv{levelCap(selected)}</div></div>
     <div style={{flex:'1 1 320px',fontSize:13}}>
      <div style={{display:'flex',gap:14,flexWrap:'wrap'}}>
       <Tip text={'HP = base × level × stars × rarity × traits × gear × codex/mastery. Level factor = 1+(Lv-1)×0.20+Asc×0.7'}><span>❤️ HP <b>{fmt(st.hp)}</b></span></Tip>
       <Tip text="ATK = base × level × rarity × variant × (1+trait+gear+set mods). Crit 12% base, 1.7x."><span>⚔️ ATK <b>{fmt(st.atk)}</b></span></Tip>
       <span>🛡️ DEF <b>{fmt(st.def)}</b></span><span>✦ MAG <b>{fmt(st.mag)}</b></span><span>💨 SPD <b>{fmt(st.spd)}</b></span>
       <Tip text="Power = HP×0.4 + ATK×3 + DEF×2.2 + MAG×3 + SPD×2.5"><span>⚡ Power <b>{fmt(st.power)}</b></span></Tip>
       <span>🪙 Income <b>{fmt(st.income)}/tick-unit</b></span>
      </div>
      <div style={{marginTop:8}}><Bar v={selected.xp} max={xpNext(selected.level,selected.ascensions)} color="#ffd166"/><div style={{fontSize:11}}>XP {fmt(selected.xp)}/{fmt(xpNext(selected.level,selected.ascensions))} · Mood {Math.round(selected.mood)} · Growth {Math.round(selected.growth)}%</div></div>
      <div style={{marginTop:8}}><b>Genetics:</b> Head {selected.genes.head} · Body {selected.genes.body} · Ears {selected.genes.ears} · Tail {selected.genes.tail} · Pattern {selected.genes.pattern} · Wings {selected.genes.wings} · Eyes {selected.genes.eyes}</div>
      <div style={{marginTop:6}}><b>3-Trait Build:</b></div>
      {selected.traits.map((tid,i)=>{const t=traitById(tid); return <div key={i} style={{fontSize:12,marginLeft:8}}>• <b>{t?.name}</b> ({['Innate','Inherited','Relic/Gear'][i]}) — {t?.desc}</div>;})}
      <div style={{marginTop:8,display:'flex',flexWrap:'wrap',gap:6}}>
       <button className="btn" onClick={()=>{const s=clone(state); const tc=s.creatures.find(x=>x.id===selected.id); if(tc){tc.mood=100; tc.hunger=Math.max(0,tc.hunger-40); gainXp(tc,25*globalMods(s).xp); tc.growth=Math.min(100,tc.growth+8);} setState(s); toast(selected.name+' fed! +XP +Mood');}}>🍓 Feed</button>
       <button className="btn alt" onClick={()=>{const s=clone(state); const tc=s.creatures.find(x=>x.id===selected.id); if(tc)tc.favorite=!tc.favorite; setState(s);}}>{selected.favorite?'★ Favorited':'☆ Favorite'}</button>
       <button className="btn alt" onClick={()=>{const s=clone(state); const tc=s.creatures.find(x=>x.id===selected.id); if(tc)tc.locked=!tc.locked; setState(s);}}>{selected.locked?'🔒 Locked':'🔓 Lock'}</button>
       {selected.level>=levelCap(selected)?<button className="btn gold" onClick={()=>{const s=clone(state); const tc=s.creatures.find(x=>x.id===selected.id); if(tc&&ascendCreature(s,tc)){setState(s); toast('🌟 '+tc.name+' ASCENDED! Lv1, +Star, higher cap & potency.');} }}>🌟 Ascend (reset Lv, +power)</button>:<span className="chip">Ascend at Lv{levelCap(selected)}</span>}
       <button className="btn danger" disabled={selected.locked} onClick={()=>{ if(!confirm('Salvage '+selected.name+' for Essence?'))return; const s=clone(state); const g=salvageCreature(s,selected.id); setState(s); toast('Salvaged → +'+g+' Essence');}}>Salvage</button>
      </div>
      <div style={{marginTop:10,display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>
       <b>Assignment:</b>
       <select value={selected.assignment} onChange={e=>{const s=clone(state); const tc=s.creatures.find(x=>x.id===selected.id); if(tc){tc.assignment=e.target.value; if(!e.target.value.startsWith('party')){tc.partySlot='none';}} setState(s);}}>
        {[['habitat','Habitat (income)'],['forage','Foraging'],['mine','Mining'],['alchemy','Alchemy'],['farm','Farming'],['bench','Bench']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
       </select>
       <button className="btn" onClick={()=>setParty(selected,'front'+Math.min(2,party.filter(p=>p.partySlot.startsWith('front')).length))}>→ Front Row</button>
       <button className="btn" onClick={()=>setParty(selected,'back'+Math.min(2,party.filter(p=>p.partySlot.startsWith('back')).length))}>→ Back Row</button>
       <button className="btn ghost" onClick={()=>setParty(selected,'none')}>Remove Party</button>
      </div>
      <div style={{marginTop:8,display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}><b>Gambit (IF/THEN):</b>
       <select value={selected.gambit} onChange={e=>{const s=clone(state); const tc=s.creatures.find(x=>x.id===selected.id); if(tc)tc.gambit=e.target.value; setState(s);}}>{GAMBITS.map(g=><option key={g}>{g}</option>)}</select>
      </div>
      <div style={{marginTop:10}}><b>Gear</b> (1 Artifact + 2 Charms):
       {selected.gear.map((g,gi)=><div key={gi} style={{display:'flex',gap:6,alignItems:'center',marginTop:4,flexWrap:'wrap'}}>
        <span className="chip">{['Artifact','Charm','Charm'][gi]}</span>
        {g?<span style={{fontSize:12}}><b>{g.name}</b> T{g.tier} {g.rarity} · {g.setId} · {Object.entries(g.stats).map(([k,v])=>k+'+'+Math.round(v*100)+'%').join(' ')} {g.affixes.join(', ')} {g.traitId&&'· Trait:'+traitById(g.traitId)?.name} {g.gems.length?'· 💎'+g.gems.join(','):''}</span>:<span style={{fontSize:12,opacity:.7}}>empty</span>}
        <select value={g?.id||''} onChange={e=>{ const s=clone(state); const tc=s.creatures.find(x=>x.id===selected.id); if(!tc)return; const old=tc.gear[gi]; if(old)s.gearBag.push(old); tc.gear[gi]=null; const ng=s.gearBag.find(x=>x.id===e.target.value); if(ng){ s.gearBag=s.gearBag.filter(x=>x.id!==ng.id); tc.gear[gi]=ng; } setState(s);}}>
         <option value="">— none —</option>
         {state.gearBag.map(x=><option key={x.id} value={x.id}>{x.name} ({x.slot} {x.rarity})</option>)}
        </select>
       </div>)}
      </div>
     </div>
    </div>;})()}

   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))',gap:12}}>
    {filtered.slice(0,120).map(c=>{const st=calcStats(c,state); return <button key={c.id} className="card" style={{textAlign:'left',color:'inherit',border:selected?.id===c.id?'2px solid #ffd166':''}} onClick={()=>setSelectedId(c.id)}>
     <div style={{textAlign:'center'}}><CreatureSVG c={c} size={92}/></div>
     <div style={{fontWeight:800,fontSize:13}}>{c.favorite?'★ ':''}{c.locked?'🔒 ':''}{c.name}</div>
     <div style={{fontSize:11,opacity:.9}}>{c.element} · {c.rarity} · Lv{c.level} {c.stage}</div>
     <div style={{fontSize:11}}>{c.variant} {c.mutation!=='None'&&'· '+c.mutation}</div>
     <div style={{fontSize:11}}>⚡{fmt(st.power)} · 🪙{fmt(st.income)} · {c.partySlot!=='none'?'⚔️ '+c.partySlot:c.assignment}</div>
    </button>;})}
   </div>
   {filtered.length>120&&<div style={{marginTop:10,opacity:.8}}>Showing first 120 — refine search/filters (storage supports 1,000+).</div>}
  </div>}

  {tab==='Party & Macros' && <div>
   <div className="card" style={{marginBottom:12,display:'flex',flexWrap:'wrap',gap:10,alignItems:'center'}}>
    <b>Party Power: {fmt(partyPower(state))}</b><span style={{opacity:.85,fontSize:13}}>Front Row: +25% Armor & Threat · Back Row: +20% Magic/Ranged, -30% enemy hit focus. 6v6 ATB.</span>
    <button className="btn" onClick={autoAssignParty}>✨ Auto-Assign Strongest 6</button>
   </div>
   {([['front','Front Row (3)'],['back','Back Row (3)']] as any).map(([row,label]:any)=>(
    <div key={row} className="card" style={{marginBottom:12}}><h3 style={{marginTop:0}}>{label}</h3>
     <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10}}>
      {[0,1,2].map(i=>{ const slot=row+i; const c=state.creatures.find(x=>x.partySlot===slot); const st=c?calcStats(c,state):null;
       return <div key={slot} className="card">
        {c?<><div style={{textAlign:'center'}}><CreatureSVG c={c} size={84}/></div><b>{c.name}</b><div style={{fontSize:12}}>Lv{c.level} {c.element} · ⚡{fmt(st!.power)}</div>
        <div style={{fontSize:11}}>❤️{fmt(st!.hp)} ⚔️{fmt(st!.atk)} 🛡️{fmt(st!.def)} ✦{fmt(st!.mag)} 💨{fmt(st!.spd)}</div>
        <div style={{marginTop:6}}><label style={{fontSize:11}}>Gambit </label><select style={{width:'100%'}} value={c.gambit} onChange={e=>{const s=clone(state); const tc=s.creatures.find(x=>x.id===c.id); if(tc)tc.gambit=e.target.value; setState(s);}}>{GAMBITS.map(g=><option key={g}>{g}</option>)}</select></div>
        <button className="btn ghost" style={{marginTop:6}} onClick={()=>setParty(c,'none')}>Remove</button></>
        :<div style={{opacity:.7,minHeight:120,display:'flex',alignItems:'center'}}>Empty slot<br/>Pick below ↓</div>}
        <select style={{width:'100%',marginTop:8}} value={c?.id||''} onChange={e=>{const tc=state.creatures.find(x=>x.id===e.target.value); if(tc)setParty(tc,slot);}}>
         <option value="">— assign —</option>{state.creatures.map(x=><option key={x.id} value={x.id}>{x.name} Lv{x.level} ⚡{fmt(calcStats(x,state).power)}</option>)}
        </select>
       </div>;})}
     </div>
    </div>))}
   <div className="card"><h3 style={{marginTop:0}}>🎛️ Macro Rules (applied in battle)</h3>
    <div style={{fontSize:13,lineHeight:1.7}}>
     <div>• <b>Balanced</b> — hit front row, lowest ATK first; healers auto-heal allies &lt;50%.</div>
     <div>• <b>Heal Lowest Ally / IF Ally HP&lt;40% Heal</b> — prioritize healing the weakest ally.</div>
     <div>• <b>Focus Highest ATK</b> — snipe the enemy carry.</div>
     <div>• <b>Target Lowest HP</b> — finish off wounded enemies.</div>
     <div>• <b>Frontline Brawler</b> — bully the front row.</div>
     <div style={{opacity:.85}}>Trait macros fire automatically: Healchain (heals arc 35%), Detonate (burn/poison consume ×2.2), Lifesteal, Thorns, Phoenix Revive.</div>
    </div>
    <h4>Team Sets across party gear</h4>
    {SETS.map(set=>{ const cnt=state.creatures.filter(c=>c.partySlot!=='none').reduce((s,c)=>s+c.gear.filter(g=>g?.setId===set.id).length,0); return <span key={set.id} className="chip" style={{margin:3,background:cnt>=4?'#2e7d52':cnt>=2?'#35566b':''}}>{set.name}: {cnt}pc {cnt>=2?'✓2pc bonus':''}</span>;})}
   </div>
  </div>}

  {tab==='Packs' && <div>
   <div className="card" style={{marginBottom:12,display:'flex',flexWrap:'wrap',gap:10,alignItems:'center'}}>
    <b>🎴 Booster Packs</b><span style={{fontSize:13,opacity:.9}}>5 creatures/pack · Visible Pity: Rare every 5 · Epic every 15 · Mythic every 50 (global {state.pityMythic}/50) · Duplicates → Essence + reroll toward unseen species.</span>
    <label><input type="checkbox" checked={state.settings.fastOpen} onChange={e=>setState(s=>({...s,settings:{...s.settings,fastOpen:e.target.checked}}))}/> Fast-Open</label>
    {PACKS.map(p=><span key={p.id} className="chip">{p.emoji} {p.name} pity {state.pity[p.id]||0}</span>)}
   </div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(230px,1fr))',gap:12}}>
    {PACKS.map(p=>{const baseCost=p.cost; const disc=1-masteryRank(state,'m_Tamer_4')*0.08; const cost=Math.round(baseCost*disc); return <div key={p.id} className="card" style={{textAlign:'center'}}>
     <div style={{fontSize:44}}>{p.emoji}</div><div style={{fontWeight:900}}>{p.name}</div><div style={{fontSize:12,opacity:.85}}>{p.desc}<br/>Habitat affinity: {p.habitat}</div>
     <div style={{fontSize:12,margin:'6px 0'}}>Pity counter: <b>{state.pity[p.id]||0}</b> packs opened</div>
     <button className="btn gold" style={{width:'100%',marginBottom:6}} disabled={state.gold<cost} onClick={()=>doPacks(p.id,1)}>Open 1 · 🪙{fmt(cost)}</button>
     <div style={{display:'flex',gap:6}}><button className="btn" style={{flex:1}} disabled={state.gold<cost*10} onClick={()=>doPacks(p.id,10)}>x10</button><button className="btn" style={{flex:1}} disabled={state.gold<cost*50} onClick={()=>doPacks(p.id,50)}>x50 Batch</button></div>
    </div>;})}
   </div>
   <div style={{fontSize:12,opacity:.8,marginTop:10}}>Late-game QoL: Batch x10/x50 opens instantly with a summary (duplicates catalogued). Turn Fast-Open off for a staggered reveal.</div>
  </div>}

  {tab==='Realms' && <div>
   {battle && <>
    <div className="card" style={{marginBottom:12}}>
     <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8}}><b style={{fontSize:18}}>{battle.title}</b>
      <div style={{display:'flex',gap:6,alignItems:'center'}}>Speed: {[1,2,4,10].map(s=><button key={s} className="btn ghost" style={{background:state.settings.speed===s?'#2e7d52':''}} onClick={()=>{const ns=clone(state);ns.settings.speed=s;setState(ns);}}>{s}x</button>)}
      {!battle.finished&&<button className="btn gold" onClick={()=>{ const s=clone(state); const b=instantResolve(s,battle.biomeId,battle.floor,battle.anomaly); if(b){appliedBattleRef.current=b.id; const drops=finishBattle(s,b); setState(s); setBattle(b); drops.forEach(toast);} }}>⏩ Instant Resolve</button>}
      <button className="btn danger" onClick={()=>setBattle(null)}>{battle.finished?'Close':'Flee'}</button></div></div>
     <div style={{marginTop:10,display:'flex',alignItems:'center',gap:10}}><span style={{fontWeight:800}}>Rage {battle.rage}/100</span><div style={{flex:1}}><Bar v={battle.rage} max={100} color="#ff9f43"/></div>
      <button className="btn" disabled={battle.finished||battle.rage<25} onClick={()=>{const b=structuredClone(battle); manualAction(b,'strike',state); if(b.finished&&appliedBattleRef.current!==b.id){appliedBattleRef.current=b.id; const s=clone(state); const d=finishBattle(s,b); setState(s); d.forEach(toast);} setBattle(b);}}>⚔️ Cursor Strike (25)</button>
      <button className="btn" disabled={battle.finished||battle.rage<35} onClick={()=>{const b=structuredClone(battle); manualAction(b,'healwave',state); setBattle(b);}}>🌊 Heal Wave (35)</button>
      <button className="btn" disabled={battle.finished||battle.rage<20} onClick={()=>{const b=structuredClone(battle); manualAction(b,'focus',state); setBattle(b);}}>🎯 Focus (20)</button>
      <button className="btn gold" disabled={battle.finished||battle.rage<50} onClick={()=>{const b=structuredClone(battle); manualAction(b,'ult',state); setBattle(b);}}>💥 Ultimate (50)</button>
     </div>
     {battle.finished&&<div style={{marginTop:10,fontSize:15}}>{battle.victory?'🏆 Victory':'💔 Defeat'} · +{fmt(battle.gold)} 🪙 · +{battle.essence} 🔮 · +{battle.mastery} ⭐ Mastery · +{battle.xp} XP</div>}
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:12}}>
     <div className="card"><h4 style={{marginTop:0}}>Your Party</h4>{battle.players.map(p=><div key={p.cid} style={{display:'flex',gap:8,alignItems:'center',marginBottom:6,opacity:p.alive?1:.4}}><span style={{minWidth:130,fontSize:13}}>{p.row==='front'?'🛡️':'🏹'} {p.name}</span><div style={{flex:1}}><Bar v={Math.max(0,p.hp)} max={p.maxHp} color={p.hp/p.maxHp<0.3?'#e74c3c':'#5fc46a'}/></div><small>{Math.max(0,Math.ceil(p.hp))}/{p.maxHp} {p.poison?'☠️':''}{p.shield?'🛡️'+p.shield:''}</small></div>)}</div>
     <div className="card"><h4 style={{marginTop:0}}>Enemies {battle.enemies[0]?.isBoss&&'· 👑 BOSS shield '+Math.max(0,battle.enemies[0].shield)}</h4>{battle.enemies.map(p=><div key={p.cid} style={{display:'flex',gap:8,alignItems:'center',marginBottom:6,opacity:p.alive?1:.4}}><span style={{minWidth:130,fontSize:13}}>{p.isBoss?'👑 ':''}{p.name} ({p.element})</span><div style={{flex:1}}><Bar v={Math.max(0,p.hp)} max={p.maxHp} color="#e74c3c"/></div><small>{Math.max(0,Math.ceil(p.hp))}/{p.maxHp}</small></div>)}</div>
    </div>
    <div className="card" style={{maxHeight:260,overflowY:'auto',fontSize:13,lineHeight:1.6}}>{[...battle.log].reverse().map((l,i)=><div key={i} style={{opacity:i<3?1:.75}}>{l}</div>)}</div>
   </>}
   <div className="card" style={{marginBottom:12}}>
    <div style={{display:'flex',flexWrap:'wrap',gap:10,alignItems:'end'}}>
     <div><label style={{fontSize:12}}>Biome</label><br/><select value={realmBiome} onChange={e=>{setRealmBiome(e.target.value); const b=BIOMES.find(x=>x.id===e.target.value); setRealmFloor(Math.min((state.biomeFloor[e.target.value]||0)+1,b?.id==='abyssal'?9999:(b?.floors||30)));}}>{BIOMES.map(b=><option key={b.id} value={b.id} disabled={!state.biomeUnlocked.includes(b.id)}>{b.name} (best {state.biomeFloor[b.id]||0})</option>)}</select></div>
     <div><label style={{fontSize:12}}>Floor</label><br/><input type="number" min={1} value={realmFloor} style={{width:100}} onChange={e=>setRealmFloor(Math.max(1,parseInt(e.target.value)||1))}/><div style={{fontSize:11,opacity:.8}}>Enemy HP ×1.14^floor · Boss every 10</div></div>
     <div><label style={{fontSize:12}}>Anomaly Trial</label><br/><select value={anomaly} onChange={e=>setAnomaly(e.target.value)}>{ANOMALIES.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
     <button className="btn" onClick={()=>startBattle(false)}>⚔️ Enter Battle (ATB 6v6)</button>
     <button className="btn gold" onClick={()=>startBattle(true)}>⏩ Instant Resolve</button>
     <button className="btn alt" onClick={autoFarm}>🤖 Auto-Farm x10</button>
    </div>
    <div style={{fontSize:12,opacity:.85,marginTop:8}}>{ANOMALIES.find(a=>a.id===anomaly)?.desc} · Party Power {fmt(partyPower(state))} vs suggested ~{fmt(Math.round(800*Math.pow(1.14,realmFloor)))} · Even defeat banks Mastery + Essence.</div>
   </div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(250px,1fr))',gap:12}}>
    {BIOMES.map((b,idx)=>{const unlocked=state.biomeUnlocked.includes(b.id); const chk=canUnlockBiome(state,b.id); return <div key={b.id} className="card" style={{borderTop:'4px solid '+b.color}}>
     <div style={{fontWeight:900,color:b.color}}>{b.name}</div><div style={{fontSize:12}}>{b.element} · {b.habitat} · Boss: {b.boss}</div>
     <div style={{fontSize:12,marginTop:6}}>🏔️ Best floor: <b>{state.biomeFloor[b.id]||0}</b> / {b.floors===9999?'∞':b.floors}</div>
     <Bar v={state.biomeFloor[b.id]||0} max={b.floors===9999?100:b.floors} color={b.color}/>
     <div style={{fontSize:11,opacity:.85,marginTop:6}}>Portal: {b.portalText}</div>
     {unlocked?<span className="chip" style={{background:'#2e7d52',marginTop:8}}>Portal Open</span>:<button className="btn" style={{marginTop:8}} onClick={()=>{ const s=clone(state); s.biomeUnlocked.push(b.id); setState(s); setRealmBiome(b.id); toast('🌀 Portal to '+b.name+' attuned!');}} disabled={!chk.ok} title={chk.msg}>Attune Portal</button>}
     {!unlocked&&<div style={{fontSize:11,color:chk.ok?'#8effa8':'#ffb3ab',marginTop:4}}>{chk.msg}</div>}
    </div>;})}
   </div>
   {state.biomeUnlocked.includes('abyssal')&&<div className="card" style={{marginTop:12,background:'linear-gradient(90deg,rgba(255,112,166,.25),rgba(255,215,0,.2))'}}><b>🌀 The Astral Abyss — Endless</b> Best floor: {state.endlessBest}. Weekly mutations rotate via Anomaly Trials; push floor ∞ with theorycrafted builds.</div>}
  </div>}

  {tab==='Lab & Forge' && <LabForge {...{state,setState,breedA,setBreedA,breedB,setBreedB,fuseA,setFuseA,fuseB,setFuseB,toast,commit}} />}

  {tab==='Mastery' && <div>
   <div className="card" style={{marginBottom:12,display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}><b style={{fontSize:18}}>⭐ {state.masteryUnspent} Mastery Points</b><span style={{fontSize:13,opacity:.9}}>Earn +1 per Realm floor (boss +3), even on wipe. Total spent: {Object.values(state.mastery).reduce((a,b)=>a+b,0)}</span>
   <span className="chip">Offline bank: {gm.offlineDays.toFixed(1)} days</span><span className="chip">Shiny +{(gm.shiny*100).toFixed(1)}%</span><span className="chip">Mutation {(gm.mut*100).toFixed(0)}%</span></div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:12}}>
    {(['Tamer','Battler','Architect','Alchemist'] as const).map(tree=>(
     <div key={tree} className="card"><h3 style={{marginTop:0}}>{tree==='Tamer'?'🧺':tree==='Battler'?'⚔️':tree==='Architect'?'🏛️':'⚗️'} {tree} Tree <small style={{opacity:.7}}>({treeRank(state,tree)} pts)</small></h3>
      {MASTERY_NODES.filter(n=>n.tree===tree).map(n=>{const rank=state.mastery[n.id]||0; const cost=n.cost; return <div key={n.id} style={{display:'flex',justifyContent:'space-between',gap:8,marginBottom:10}}>
       <div><b style={{fontSize:13}}>{n.name}</b><div style={{fontSize:11,opacity:.85}}>{n.desc}</div><div>{'●'.repeat(rank)}{'○'.repeat(n.max-rank)} <small>Lv{rank}/{n.max}</small></div></div>
       <button className="btn" disabled={rank>=n.max||state.masteryUnspent<cost} onClick={()=>{const s=clone(state); if(s.masteryUnspent<cost)return; s.masteryUnspent-=cost; s.mastery[n.id]=(s.mastery[n.id]||0)+1; setState(s); toast(n.name+' → Lv'+(rank+1));}}>{rank>=n.max?'MAX':cost+' ⭐'}</button>
      </div>;})}
     </div>))}
   </div>
  </div>}

  {tab==='Codex' && <div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12,marginBottom:12}}>
    {([['Species',state.codexSpecies.length,156],['Variants',state.codexVariants.length,156*6],['Mutations',state.codexMutations.length,6],['Traits',state.codexTraits.length,164],['Relics',state.codexRelics.length,60],['Decor',state.codexDecor.length,108]] as any).map(([n,v,m]:any)=>(
     <div key={n} className="card"><b>{n}</b><div style={{fontSize:22,fontWeight:900}}>{v}/{m}</div><Bar v={v} max={m} color="#ffd166"/><small>{(v/m*100).toFixed(1)}%</small></div>))}
    <div className="card" style={{background:'linear-gradient(135deg,rgba(255,215,0,.25),rgba(46,125,82,.25))'}}><b>Codex Mastery</b><div style={{fontSize:26,fontWeight:900}}>{codex.toFixed(1)}%</div><div style={{fontSize:12}}>Tier {codexTier(state)} — every 10% grants permanent +Gold/XP/Shiny/Stats account-wide.</div></div>
   </div>
   <div className="card" style={{marginBottom:12}}><h3 style={{marginTop:0}}>Species Bestiary (156) — click owned to inspect</h3>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(125px,1fr))',gap:8}}>
     {SPECIES.map(sp=>{const owned=state.codexSpecies.includes(sp.id); const sample=state.creatures.find(c=>c.speciesId===sp.id); return <button key={sp.id} className="card" style={{textAlign:'center',color:'inherit',opacity:owned?1:.45}} onClick={()=>{ if(sample){setSelectedId(sample.id);setTab('Creatures');} else toast(sp.name+' — not yet discovered. Pack elements: '+sp.element);}}>
      {sample?<CreatureSVG c={sample} size={54}/>:<div style={{fontSize:34}}>❓</div>}
      <div style={{fontSize:11,fontWeight:700}}>{owned?sp.name:'???'}</div><div style={{fontSize:10,opacity:.85}}>{sp.element} · {sp.rarity}</div>
     </button>;})}
    </div>
   </div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:12}}>
    <div className="card"><h3 style={{marginTop:0}}>🏆 Relic Vault ({state.relicsOwned.length}/60)</h3>
     <div style={{fontSize:12,marginBottom:8}}>Equip up to 3 run-changing relics. Equipped:</div>
     {state.relicsEquipped.map(rid=>{const r=RELICS.find(x=>x.id===rid); return <div key={rid} style={{fontSize:13,marginBottom:6}}>★ <b>{r?.name}</b> — {r?.desc} <button className="btn ghost" onClick={()=>{const s=clone(state); s.relicsEquipped=s.relicsEquipped.filter(x=>x!==rid); setState(s);}}>Unequip</button></div>;})}
     <div style={{maxHeight:320,overflowY:'auto'}}>
     {RELICS.map(r=>{const owned=state.relicsOwned.includes(r.id); const eq=state.relicsEquipped.includes(r.id); return <div key={r.id} style={{display:'flex',justifyContent:'space-between',gap:6,marginBottom:6,opacity:owned?1:.45,fontSize:12}}><span><b>{r.name}</b> ({r.rarity})<br/>{owned?r.desc:'Undiscovered — boss/expedition drops'}</span>{owned&&!eq&&<button className="btn" disabled={state.relicsEquipped.length>=3} onClick={()=>{const s=clone(state); s.relicsEquipped.push(r.id); setState(s);}}>Equip</button>}{eq&&<span className="chip">Equipped</span>}</div>;})}
     </div>
    </div>
    <div className="card"><h3 style={{marginTop:0}}>✨ Traits Discovered ({state.codexTraits.length})</h3>
     <div style={{maxHeight:420,overflowY:'auto',fontSize:12}}>{TRAITS.map(t=>{const owned=state.codexTraits.includes(t.id); return <div key={t.id} style={{marginBottom:5,opacity:owned?1:.4}}><b>{owned?t.name:'???'}</b> · {t.rarity}{t.element?' · '+t.element:''} — {owned?t.desc:'Undiscovered'}</div>;})}</div>
    </div>
   </div>
  </div>}

  {tab==='Quests & Town' && <div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:12}}>
    <div className="card"><h3 style={{marginTop:0}}>📜 Guild Bounties (daily)</h3>
     {state.quests.map(q=>{const done=q.progress>=q.target; return <div key={q.id} className="card" style={{marginBottom:8}}>
      <div style={{display:'flex',justifyContent:'space-between'}}><b style={{fontSize:13}}>{q.text}</b><span className="chip">{q.progress}/{q.target}</span></div>
      <div style={{marginTop:6}}><Bar v={q.progress} max={q.target} color="#ffd166"/></div>
      <div style={{fontSize:12,marginTop:6}}>Reward: {q.rewardGold?'🪙'+fmt(q.rewardGold)+' ':''}{q.rewardGems?'💎'+q.rewardGems+' ':''}{q.rewardEssence?'🔮'+q.rewardEssence:''}</div>
      <button className="btn gold" style={{marginTop:6}} disabled={!done||q.claimed} onClick={()=>{const s=clone(state); if(claimQuest(s,q.id)){setState(s); toast('Bounty claimed!');}}}>{q.claimed?'Claimed ✓':done?'Claim Reward':'In Progress'}</button>
     </div>;})}
     <div style={{fontSize:12,opacity:.8}}>Templates rotate daily: packs, births, floors, fusions, gear, visitors.</div>
    </div>
    <div className="card"><h3 style={{marginTop:0}}>🧭 Expeditions</h3>
     <div style={{fontSize:13,marginBottom:8}}>Pick up to 3 non-party creatures, dispatch 1h/4h/12h. Rewards resolve offline too.</div>
     <div style={{maxHeight:220,overflowY:'auto',marginBottom:8}}>
      {state.creatures.filter(c=>c.partySlot==='none'&&c.assignment!=='expedition').slice(0,40).map(c=>(
       <label key={c.id} style={{display:'flex',gap:6,fontSize:13,marginBottom:4}}><input type="checkbox" checked={expeditionPicks.includes(c.id)} onChange={e=>setExpeditionPicks(p=>e.target.checked?[...p.slice(-2),c.id]:p.filter(x=>x!==c.id))}/>{c.name} Lv{c.level} ⚡{fmt(calcStats(c,state).power)}</label>))}
     </div>
     <div style={{display:'flex',gap:6}}>{[1,4,12].map(h=><button key={h} className="btn" onClick={()=>dispatchExpedition(h)}>Send {h}h</button>)}</div>
     <h4>Active ({state.expeditions.length})</h4>
     {state.expeditions.map(ex=><div key={ex.id} style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:13}}><span>{ex.name} · {ex.creatureIds.length} creatures · {timeLeft(ex.endsAt)}</span><button className="btn gold" disabled={state.gems<10} onClick={()=>{const s=clone(state); s.gems-=10; s.expeditions=s.expeditions.filter(x=>x.id!==ex.id); ex.creatureIds.forEach(cid=>{const cc=s.creatures.find(x=>x.id===cid); if(cc)cc.assignment='habitat';}); s.gold+=1200*ex.durationHrs; setState(s); toast('Expedition rushed home!');}}>Rush 10💎</button></div>)}
     {state.expeditions.length===0&&<div style={{opacity:.8,fontSize:13}}>None active.</div>}
    </div>
    <div className="card"><h3 style={{marginTop:0}}>🏘️ Town Residents</h3>
     {([['Breeder','🧬','Better inheritance, cheaper eggs (flavor perk: +born XP)'],['Blacksmith','🔨','Reforge luck scales with level'],['Merchant','🛒','+8% ticket income per level'],['Astrologer','🔭','Visitor lure odds rise with level']] as any).map(([k,emoji,desc]:any)=>{
      const lvl=state.town[k]||1; const cost=Math.round(400*Math.pow(1.6,lvl-1));
      return <div key={k} style={{display:'flex',justifyContent:'space-between',gap:8,marginBottom:10}}><div><b>{emoji} {k} Lv{lvl}</b><div style={{fontSize:12,opacity:.85}}>{desc}</div></div>
      <button className="btn" disabled={state.gold<cost} onClick={()=>{const s=clone(state); s.gold-=cost; s.town[k]=lvl+1; setState(s); toast(k+' leveled to '+(lvl+1)+'!');}}>🪙{fmt(cost)}</button></div>;})}
     <div style={{fontSize:12,opacity:.8}}>Feed specialists resources & gold to level them; perks apply Sanctuary-wide.</div>
     <h4 style={{marginBottom:4}}>Stats</h4>
     <div style={{fontSize:13,lineHeight:1.7}}>{Object.entries(state.stats).map(([k,v])=><div key={k}>{k}: <b>{typeof v==='number'?fmt(v):v}</b></div>)}</div>
    </div>
   </div>
  </div>}

  {tab==='Settings' && <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:12}}>
   <div className="card"><h3 style={{marginTop:0}}>💾 Save System</h3>
    <div style={{fontSize:13,marginBottom:10}}>Autosaves every 30s to browser storage + 2 rotating backup slots. Export a Base64 string to move saves between browsers/machines.</div>
    <button className="btn" onClick={()=>{setExportText(saveToString(state)); toast('Export generated below — copy it.');}}>Export Save (Base64)</button>
    <textarea value={exportText} onChange={e=>setExportText(e.target.value)} placeholder="Export appears here…" style={{width:'100%',height:110,marginTop:10}}/>
    <div style={{display:'flex',gap:6,marginTop:10,flexWrap:'wrap'}}>
     <button className="btn alt" onClick={()=>{navigator.clipboard?.writeText(exportText);}}>Copy Export</button>
     <button className="btn" onClick={()=>{ const loaded=loadFromString(importText||exportText); if(!loaded){toast('Invalid save string');return;} setState(loaded); toast('Save imported!');}}>Import</button>
     <button className="btn ghost" onClick={()=>{const bak=localStorage.getItem(SAVE_KEY+'-bak1')||localStorage.getItem(SAVE_KEY+'-bak2'); if(!bak){toast('No backup slot found');return;} const l=loadFromString(bak); if(l){setState(l); toast('Backup restored');}}}>Restore Backup</button>
    </div>
    <textarea value={importText} onChange={e=>setImportText(e.target.value)} placeholder="Paste Base64 save here to import…" style={{width:'100%',height:90,marginTop:10}}/>
    <button className="btn danger" style={{marginTop:10}} onClick={()=>{ if(!confirm('Hard reset? This deletes your Sanctuary save in this browser.'))return; localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-bak1'); localStorage.removeItem(SAVE_KEY+'-bak2'); setState(newGame()); toast('New Sanctuary started');}}>Hard Reset</button>
   </div>
   <div className="card"><h3 style={{marginTop:0}}>🎵 Cozy Audio Mixer</h3>
    <label><input type="checkbox" checked={state.settings.audioOn} onChange={e=>{const s=clone(state);s.settings.audioOn=e.target.checked;setState(s);}}/> Audio On (generative Lofi + ambience)</label>
    {([['lofi','🎹 Lo-fi Chords'],['rain','🌧️ Rain'],['fire','🔥 Fireplace'],['bubbles','🫧 Underwater Bubbles'],['birds','🐦 Forest Birds'],['hum','🎛️ Synth Hum'],['volume','🔊 Master Volume']] as any).map(([k,label]:any)=>(
     <div key={k} style={{marginTop:12}}><div style={{fontSize:13}}>{label}: {Math.round((state.settings as any)[k]*100)}%</div><input type="range" min={0} max={1} step={0.05} style={{width:'100%'}} value={(state.settings as any)[k]||0} onChange={e=>{const s=clone(state); (s.settings as any)[k]=parseFloat(e.target.value); setState(s);}}/></div>))}
    <div style={{fontSize:12,opacity:.85,marginTop:8}}>Ambience selection in Sanctuary also serves as a luring clue (Bubbles/Fireplace/Hum).</div>
    <label style={{display:'block',marginTop:12}}><input type="checkbox" checked={state.settings.chimes} onChange={e=>{const s=clone(state);s.settings.chimes=e.target.checked;setState(s);}}/> Smart chimes (hatch / visitor / victory)</label>
   </div>
   <div className="card"><h3 style={{marginTop:0}}>🖥️ Display & Window Modes</h3>
    <label><input type="checkbox" checked={state.settings.sci} onChange={e=>setState(s=>({...s,settings:{...s.settings,sci:e.target.checked}}))}/> Scientific notation for huge numbers (current: {fmt(state.gold,true)})</label>
    <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}>
     <button className="btn" onClick={()=>{const s=clone(state);s.settings.strip=true;setState(s);}}>▬ Tiny Strip Mode</button>
     <button className="btn alt" onClick={()=>document.documentElement.requestFullscreen?.()}>⛶ Browser Fullscreen (Sanctuary)</button>
    </div>
    <div style={{fontSize:12,opacity:.85,marginTop:10,lineHeight:1.6}}>Web build runs anywhere offline. For a true borderless always-on-top desktop dock, wrap this build in Electron/Tauri (transparent frameless window, `alwaysOnTop`, height ~190px) and toggle the same Tiny Strip view — the strip is already a separate layout. No server or account needed.</div>
    <h4>Performance</h4><div style={{fontSize:13}}>Battle log capped, creature SVG is lightweight vector art, tick is 1s. Works with 1,000+ stored creatures (grid windows to 120 rendered).</div>
   </div>
  </div>}
  </main>

  <footer style={{padding:'0 16px 90px',textAlign:'center',opacity:.65,fontSize:12}}>Sanctuary — offline single-player · Zero microtransactions · Autosave 30s · Export in Settings</footer>

  {/* Offline modal */}
  {offline && <div className="modal-bg"><div className="card" style={{maxWidth:520,width:'100%',background:'#16251d'}}>
   <h2 style={{marginTop:0}}>🌙 While You Were Away</h2>
   <div style={{lineHeight:1.8,fontSize:14}}>
    <div>⏱️ Simulated <b>{offline.hours}h</b> of Sanctuary life (banked, capped by Mastery).</div>
    <div>🪙 Habitat tickets: <b>+{fmt(offline.gold)}</b></div>
    {offline.eggs>0&&<div>🥚 Eggs hatched: <b>{offline.eggs}</b></div>}
    {offline.levels>0&&<div>⬆️ Creature levels gained: <b>{offline.levels}</b></div>}
    {offline.floors>0&&<div>⚔️ Auto-farm floors: <b>{offline.floors}</b> (+{offline.mastery} Mastery)</div>}
    {offline.expeditions>0&&<div>🧭 Expeditions returned: <b>{offline.expeditions}</b></div>}
    {Object.entries(offline.resources||{}).filter(([_,v]:any)=>v>0).map(([k,v]:any)=><div key={k}>🎒 {k}: +{fmt(v as number)}</div>)}
    {(offline.visitors||[]).map((v:string)=><div key={v}>🦋 Visitor joined: {v}</div>)}
    {offline.hours<0.2&&<div>Short break — your Sanctuary kept ticking gently.</div>}
   </div>
   <button className="btn" style={{marginTop:14,width:'100%'}} onClick={()=>setOffline(null)}>Welcome Back 🌿</button>
  </div></div>}

  {/* Pack result modal */}
  {packResult && <div className="modal-bg"><div className="card" style={{maxWidth:760,width:'100%',maxHeight:'88vh',overflowY:'auto',background:'#16251d'}}>
   <h2 style={{marginTop:0}}>🎴 Pack Summary — {packResult.count} pack(s)</h2>
   <div style={{marginBottom:10,fontSize:13}}>Cost 🪙{fmt(packResult.cost)} · Duplicates converted: <b>+{packResult.essence} 🔮 Essence</b> · {packResult.created.length} creatures added.</div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))',gap:10}}>
    {packResult.created.map((c:Creature,i:number)=>(
     <div key={c.id} className="card" style={{textAlign:'center',animation:state.settings.fastOpen?'none':'pop .4s both',animationDelay:state.settings.fastOpen?'0s':(i*0.06)+'s',border:'2px solid '+RARITY_COLOR[c.rarity]}}>
      <CreatureSVG c={c} size={76}/><div style={{fontWeight:800,fontSize:13}}>{c.name}</div>
      <div style={{fontSize:11}}>{speciesById(c.speciesId)?.name} · {c.element}</div>
      <div style={{fontSize:11,color:RARITY_COLOR[c.rarity],fontWeight:800}}>{c.rarity}</div>
      <div style={{fontSize:11}}>{c.variant}{c.mutation!=='None'?' · '+c.mutation:''}</div>
      {c.variant==='Prismatic'&&<div className="chip" style={{background:'#ffe14d',color:'#111'}}>🌈 PRISMATIC 1/1000!</div>}
     </div>))}
   </div>
   <style>{'@keyframes pop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}'}</style>
   <button className="btn" style={{marginTop:14,width:'100%'}} onClick={()=>setPackResult(null)}>To the Sanctuary 🌿</button>
  </div></div>}

  <div style={{position:'fixed',right:14,bottom:14,zIndex:60,display:'flex',flexDirection:'column',gap:8}}>{toasts.map(t=><div key={t.id} className="card" style={{maxWidth:340,fontSize:13,background:'#16251d',boxShadow:'0 8px 24px rgba(0,0,0,.5)'}}>{t.text}</div>)}</div>
 </div>;
}

function LabForge(props:any){
 const {state,setState,breedA,setBreedA,breedB,setBreedB,fuseA,setFuseA,fuseB,setFuseB,toast}=props;
 const adults=state.creatures.filter((c:Creature)=>c.level>=5);
 const fusables=state.creatures.filter((c:Creature)=>c.level>=10);
 const gm=globalMods(state);
 function doBreed(){
  const s=clone(state); const a=breedA||adults[0]?.id, b=breedB||adults[1]?.id; const r=breedPair(s,a,b);
  if(!r.ok){toast(r.msg);return;} setState(s); toast('🥚 '+r.msg);
 }
 function doFuse(){
  const s=clone(state); const a=fuseA||fusables[0]?.id, b=fuseB||fusables[1]?.id; const r=fusePair(s,a,b);
  if(!r.ok||!r.creature){toast(r.msg);return;} setState(s); toast('🧬 '+r.msg);
 }
 const [transferFrom,setTransferFrom]=useState(''); const [transferTo,setTransferTo]=useState('');
 return <div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:12}}>
   <div className="card"><h3 style={{marginTop:0}}>🧬 Breeding Lab — Genetics</h3>
    <div style={{fontSize:13,marginBottom:10}}>Parents Lv5+. Offspring inherits dominant/recessive genes (head/body/ears/tail/pattern/wings/palette) per-part from either parent. Mutation chance {(gm.mut*100).toFixed(0)}% (Bioluminescent, Crystalized, Miniature, Giant, Starflecked). Hybrid species blend names & palettes. Present bred specimens to attune Biome Portals.</div>
    <label style={{fontSize:12}}>Parent A</label><select style={{width:'100%',marginBottom:8}} value={breedA} onChange={e=>setBreedA(e.target.value)}><option value="">— pick —</option>{adults.map((c:Creature)=><option key={c.id} value={c.id}>{c.name} Lv{c.level} {c.element} {c.genes.pattern} {c.genes.wings}</option>)}</select>
    <label style={{fontSize:12}}>Parent B</label><select style={{width:'100%',marginBottom:10}} value={breedB} onChange={e=>setBreedB(e.target.value)}><option value="">— pick —</option>{adults.map((c:Creature)=><option key={c.id} value={c.id}>{c.name} Lv{c.level} {c.element} {c.genes.pattern} {c.genes.wings}</option>)}</select>
    <button className="btn" style={{width:'100%'}} onClick={doBreed}>🥚 Breed → Egg ({state.eggs.length}/{gm.eggSlots+2} slots)</button>
    <div style={{marginTop:10,fontSize:12,opacity:.85}}>Eggs incubate in Sanctuary (speed scales with rarity & Tamer mastery) and hatch on the tick / offline.</div>
   </div>
   <div className="card"><h3 style={{marginTop:0}}>⚗️ Synthesis Altar — Fusion (3-Trait Rule)</h3>
    <div style={{fontSize:13,marginBottom:10}}>Fuse two Lv10+ adults for 50 🔮 Essence. Child keeps Parent A species silhouette/stats, Parent B palette/traits, blended genes — parents remain (zero-loss fusion). Traits: ① Innate species ② Inherited fusion ③ Gear/Relic.</div>
    <label style={{fontSize:12}}>Parent A (silhouette)</label><select style={{width:'100%',marginBottom:8}} value={fuseA} onChange={e=>setFuseA(e.target.value)}><option value="">— pick —</option>{fusables.map((c:Creature)=><option key={c.id} value={c.id}>{c.name} Lv{c.level} {c.element}</option>)}</select>
    <label style={{fontSize:12}}>Parent B (palette/traits)</label><select style={{width:'100%',marginBottom:10}} value={fuseB} onChange={e=>setFuseB(e.target.value)}><option value="">— pick —</option>{fusables.map((c:Creature)=><option key={c.id} value={c.id}>{c.name} Lv{c.level} {c.element}</option>)}</select>
    <button className="btn gold" style={{width:'100%'}} onClick={doFuse}>🧬 Fuse — 50 🔮 (have {fmt(state.essence)})</button>
   </div>
   <div className="card"><h3 style={{marginTop:0}}>🔨 Forge</h3>
    <div style={{fontSize:13}}>Craft gear (🪙 + 🔮): 1 Artifact + 2 Charms per creature, elemental sets & gems.</div>
    <button className="btn" style={{marginTop:8}} onClick={()=>{const s=clone(state); const g=craftGear(s); if(!g){toast('Need Gold + 40 Essence');return;} setState(s); toast('🔨 Crafted '+g.name+' ('+g.rarity+') — equip in Creatures.');}}>Craft Gear</button>
    <span style={{fontSize:12,marginLeft:8}}>Bag: {state.gearBag.length} · Gems: 🪙 gems in bag {state.gemBag.length}</span>
    {state.gemBag.length>0&&<div style={{fontSize:12,marginTop:8}}>Gem inventory: {state.gemBag.slice(0,8).join(', ')}{state.gemBag.length>8?' …':''}</div>}
    <h4>Effect Transfer (Legendary imprint)</h4>
    <select style={{width:'100%',marginBottom:6}} value={transferFrom} onChange={e=>setTransferFrom(e.target.value)}><option value="">Source gear…</option>{state.gearBag.map((g:GearItem)=><option key={g.id} value={g.id}>{g.name} — {g.affixes.join('/')}</option>)}</select>
    <select style={{width:'100%',marginBottom:8}} value={transferTo} onChange={e=>setTransferTo(e.target.value)}><option value="">Target gear…</option>{state.gearBag.map((g:GearItem)=><option key={g.id} value={g.id}>{g.name} ({g.slot})</option>)}</select>
    <button className="btn alt" onClick={()=>{const s=clone(state); const from=s.gearBag.find(x=>x.id===transferFrom), to=s.gearBag.find(x=>x.id===transferTo); if(!from||!to){toast('Pick source & target');return;} if(transferAffix(s,from,to)){setState(s); toast('Affix imprinted!');} else toast('Need 150 Essence');}}>Transfer Affix — 150🔮</button>
   </div>
  </div>
  <div className="card" style={{marginTop:12}}><h3 style={{marginTop:0}}>🎒 Gear Bag ({state.gearBag.length})</h3>
   {state.gearBag.length===0&&<div style={{opacity:.8}}>Empty — craft above, open packs (6% drop), or clear realms (45% drop).</div>}
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(230px,1fr))',gap:10}}>
    {state.gearBag.map((g:GearItem)=>(
     <div key={g.id} className="card"><div style={{fontWeight:800,color:RARITY_COLOR[g.rarity]}}>{g.name}</div>
      <div style={{fontSize:12}}>{g.slot} · Tier {g.tier} · {g.rarity} · Set: {SETS.find(x=>x.id===g.setId)?.name||g.setId}</div>
      <div style={{fontSize:12}}>{Object.entries(g.stats).map(([k,v])=>k.toUpperCase()+'+'+Math.round(v*100)+'%').join(' · ')}</div>
      <div style={{fontSize:12}}>Affixes: {g.affixes.join(', ')}</div>
      {g.traitId&&<div style={{fontSize:12}}>Trait: <b>{traitById(g.traitId)?.name}</b></div>}
      <div style={{fontSize:12}}>Gems: {g.gems.length?g.gems.join(', '):'none — socket below'}</div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
       <button className="btn" onClick={()=>{const s=clone(state); const gg=s.gearBag.find(x=>x.id===g.id); if(gg&&enchantGear(s,gg)){setState(s); toast(gg.name+' enchanted → Tier '+gg.tier);} else toast('Need Gold (cost doubles per tier)');}}>Enchant</button>
       <button className="btn alt" onClick={()=>{const s=clone(state); const gg=s.gearBag.find(x=>x.id===g.id); if(gg&&reforgeGear(s,gg)){setState(s); toast('Reforged '+gg.name+'!');} else toast('Need 400🪙 + 60🔮');}}>Reforge</button>
       {state.gemBag.length>0&&<button className="btn gold" onClick={()=>{const s=clone(state); const gg=s.gearBag.find(x=>x.id===g.id); if(gg&&socketGem(s,gg,s.gemBag[0])){setState(s); toast('Gem socketed!');} else toast('No gem / sockets full (max 2)');}}>Socket {state.gemBag[0].split(' ')[1]||''} Gem</button>}
      </div>
     </div>))}
   </div>
  </div>
 </div>;
}