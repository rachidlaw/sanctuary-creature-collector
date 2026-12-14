import { BIOMES, SPECIES, TRAITS, elementMul } from '../data/content';
import type { Battle, Combatant, GameState } from './types';
import { calcStats, gainXp, globalMods, masteryRank, treeRank } from './game';

function rngFrom(seed:number){ let a=seed>>>0; return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;}; }
function hooks(c:Combatant,hook:string){ return c.traits.map(tid=>TRAITS.find(t=>t.id===tid)).filter(t=>t&&t.hook===hook); }

export function enemyForFloor(biomeId:string,floor:number,idx:number,isBoss:boolean){
 const b=BIOMES.find(x=>x.id===biomeId)||BIOMES[0];
 const sp=SPECIES[Math.floor(Math.random()*SPECIES.length)];
 const scaleHp=Math.pow(1.14,floor);
 const scaleAtk=Math.pow(1.11,floor);
 const bossMul=isBoss?3.2:1;
 const hp=Math.round(b.baseHp*0.9*scaleHp*bossMul*(0.85+Math.random()*0.3));
 const atk=Math.round(b.baseAtk*scaleAtk*bossMul*(0.85+Math.random()*0.3));
 const row=idx<3?'front':'back';
 return {cid:'enemy_'+idx+'_'+Date.now(),name:isBoss?b.boss:sp.name+' Lv'+Math.max(1,floor),element:isBoss?b.element:(Math.random()<0.6?b.element:sp.element),side:'enemy',row,hp,maxHp:hp,atk,def:Math.round(6*scaleAtk*bossMul),mag:Math.round(atk*0.8),spd:Math.round(9+Math.random()*6+floor*0.15),gauge:Math.floor(Math.random()*40),alive:true,poison:0,shield:isBoss?Math.round(hp*0.18):0,burn:0,traits: elementTraits(b.element,idx),isBoss,gambit:'Balanced',actions:0} as Combatant;
}
function elementTraits(el:string,idx:number){ const pool=TRAITS.filter(t=>t.element===el); return [pool[idx%pool.length]?.id||TRAITS[0].id]; }
export function createBattle(state:GameState,biomeId:string,floor:number,anomaly='none'):Battle|null{
 const party=state.creatures.filter(c=>c.partySlot!=='none').slice(0,6);
 if(!party.length) return null;
 const players:Combatant[]=party.map((c,i)=>{
  const st=calcStats(c,state);
  const row=c.partySlot.startsWith('front')?'front':'back';
  return {cid:'player_'+c.id,name:c.name,element:c.element,side:'player',row,hp:st.hp,maxHp:st.hp,atk:st.atk,def:st.def,mag:st.mag,spd:st.spd,gauge:0,alive:true,poison:0,shield:0,burn:0,traits:[...c.traits],creatureId:c.id,isBoss:false,gambit:c.gambit||'Balanced',actions:0};
 });
 const isBoss=floor%10===0;
 const enemies:Combatant[]=[];
 const count=Math.min(6,3+Math.floor(floor/8));
 for(let i=0;i<count;i++) enemies.push(enemyForFloor(biomeId,floor,i,isBoss&&i===0));
 // boss minions
 return {id:'battle_'+Date.now(),biomeId,biomeName:BIOMES.find(b=>b.id===biomeId)?.name||biomeId,floor,title:(isBoss?'⚔️ BOSS — ':'Realm Floor ')+floor+' · '+(BIOMES.find(b=>b.id===biomeId)?.name||biomeId),players,enemies,rage:20,turn:0,log:[`Floor ${floor} of ${BIOMES.find(b=>b.id===biomeId)?.name} — ${isBoss?'BOSS! ':''}${anomaly!=='none'?anomaly+' anomaly!':''} Your party advances.`],active:0,finished:false,victory:false,gold:0,essence:0,mastery:0,xp:0,anomaly,bossShield:enemies[0]?.shield||0,manualUsed:[]};
}
function pickTarget(battle:Battle,actor:Combatant,foes:Combatant[]):Combatant|null{
 const alive=foes.filter(f=>f.alive); if(!alive.length) return null;
 const g=actor.gambit||'Balanced';
 if(g.includes('Lowest HP')) return alive.sort((a,b)=>a.hp-b.hp)[0];
 if(g.includes('Highest ATK')) return alive.sort((a,b)=>b.atk-a.atk)[0];
 if(g.includes('Front')||actor.side==='player') { const front=alive.filter(f=>f.row==='front'); return front.length?front.sort((a,b)=>a.atk-b.atk)[0]:alive[0]; }
 return alive.sort((a,b)=>a.hp-b.hp)[0];
}
function damageCalc(battle:Battle,actor:Combatant,target:Combatant,kind:string){
 const isMagic = kind==='magic' || actor.mag>actor.atk;
 let base=isMagic? actor.mag*1.15 : actor.atk;
 // traits
 let critChance=0.12; actor.traits.forEach(tid=>{const t=TRAITS.find(x=>x.id===tid); if(t?.hook==='crit')critChance+=0.18; if(t?.hook==='execute'&&target.hp/target.maxHp<0.3)base*=1.4;});
 const isCrit=Math.random()<critChance;
 if(isCrit) base*=1.7;
 const elMul=elementMul(actor.element,target.element);
 let dmg=base*elMul;
 const armor=isMagic? target.def*0.25 : target.def*0.6;
 dmg=Math.max(1,dmg-armor*0.35);
 if(actor.element===target.element && kind==='basic') dmg*=1.05;
 // set / row bonuses
 if(target.row==='front') dmg*=0.85; // front +armor handled
 if(actor.row==='back') dmg*=1.2;
 // execute/detonate
 if(hooks(actor,'detonate').length && (target.poison>0||target.burn>0)){ dmg*=2.2; target.poison=0; target.burn=0; }
 if(battle.anomaly==='glass') dmg*=1.3;
 return {dmg:Math.round(dmg),isCrit,elMul};
}
function applyDamage(battle:Battle,src:Combatant|null,target:Combatant,raw:number,isCrit=false,srcName=''){
 if(!target.alive) return 0;
 let dmg=raw;
 if(target.shield>0){ const absorbed=Math.min(target.shield,dmg); target.shield-=absorbed; dmg-=absorbed; }
 target.hp-=dmg;
 // thorns
 if(src&&src.alive&&hooks(target,'thorns').length){ const th=Math.round(raw*0.2); src.hp-=th; battle.log.push(target.name+' thorns reflect '+th+'!'); checkDeath(battle,src); }
 // reflect anomaly
 if(battle.anomaly==='reflect'&&src&&src.side==='enemy'&&target.side==='player'){ src.hp-=Math.round(raw*0.1); }
 if(target.hp<=0) checkDeath(battle,target);
 return dmg;
}
function checkDeath(battle:Battle,c:Combatant){
 if(c.hp>0||!c.alive) return;
 const rev=hooks(c,'revive');
 if(rev.length&&!c.revived&&c.side==='player'){ c.revived=true; c.alive=true; c.hp=Math.round(c.maxHp*0.35); c.shield=Math.round(c.atk*0.5); battle.log.push('✨ '+c.name+' revives with a Phoenix Shield!'); return; }
 c.alive=false; c.hp=0; battle.log.push('💀 '+c.name+' falls!');
}
function healAlly(battle:Battle,healer:Combatant,target:Combatant,amount:number){
 const healed=Math.min(amount,target.maxHp-target.hp); target.hp+=healed;
 if(healed>0){
  battle.log.push('💚 '+healer.name+' heals '+target.name+' for '+Math.round(healed)+'!');
  // healchain trait party-wide check
  battle.players.concat(battle.enemies).forEach(u=>{ if(u.side!==healer.side)return; hooks(u,'healchain').forEach(()=>{ const foes=(u.side==='player'?battle.enemies:battle.players).filter(f=>f.alive); if(foes.length){ const t=foes[Math.floor(Math.random()*foes.length)]; const d=Math.round(healed*0.35); applyDamage(battle,u,t,d,false); battle.log.push('🌟 Healchain sparks '+d+' to '+t.name+'!'); } }); });
 }
 return healed;
}
export function stepBattle(battle:Battle,state?:GameState):Battle{
 if(battle.finished) return battle;
 // tick gauges
 let guard=0;
 while(guard++<200){
  battle.players.concat(battle.enemies).forEach(c=>{ if(c.alive)c.gauge+=c.spd*(state? (1+masteryRank(state,'m_Battler_2')*0.03):1); });
  const ready=battle.players.concat(battle.enemies).filter(c=>c.alive&&c.gauge>=200).sort((a,b)=>b.gauge-a.gauge)[0];
  if(ready) { act(battle,ready,state); break; }
 }
 // check end
 if(battle.enemies.every(e=>!e.alive)){ battle.finished=true; battle.victory=true; finalizeRewards(battle,state); }
 else if(battle.players.every(p=>!p.alive)){ battle.finished=true; battle.victory=false; finalizeRewards(battle,state); }
 return battle;
}
function act(battle:Battle,actor:Combatant,state?:GameState){
 actor.gauge-=200; actor.actions++; battle.turn++;
 // poison/burn ticks
 if(actor.poison>0){ let crit=false; const hasPC=hooks(actor,'poisoncrit').length>0; let dmg=Math.round(actor.maxHp*0.05); if(hasPC&&Math.random()<0.3){dmg*=2;crit=true;} actor.hp-=dmg; actor.poison--; battle.log.push('☠️ '+actor.name+' takes '+dmg+' poison'+(crit?' CRIT':'')+'!'); checkDeath(battle,actor); if(!actor.alive) return; }
 if(actor.burn>0){ actor.hp-=Math.round(actor.maxHp*0.04); actor.burn--; checkDeath(battle,actor); if(!actor.alive) return; }
 const foes=actor.side==='player'?battle.enemies:battle.players;
 const allies=actor.side==='player'?battle.players:battle.enemies;
 // boss enrage
 const boss=battle.enemies.find(e=>e.isBoss);
 if(boss&&boss.alive&&battle.turn>18&&battle.turn%6===0){ boss.atk=Math.round(boss.atk*1.15); battle.log.push('🔥 Boss enrages! ATK rises!'); }
 if(boss&&boss.alive&&battle.turn===12&&battle.anomaly==='enrage'){ boss.atk=Math.round(boss.atk*1.3); }
 // healer gambit / role: lowest ally <45% and has magic>atk or gambit heal
 const gambit=actor.gambit||'Balanced';
 const hurt=allies.filter(a=>a.alive).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
 if(actor.side==='player'&&(gambit.includes('Heal')||actor.mag>actor.atk*1.25)&&hurt&&hurt.hp/hurt.maxHp<0.5){
   const amt=Math.round(actor.mag*1.2+actor.atk*0.3); healAlly(battle,actor,hurt,amt);
 } else {
   const target=pickTarget(battle,actor,foes); if(!target) return;
   const kind=actor.mag>actor.atk?'magic':'basic';
   const {dmg,isCrit,elMul}=damageCalc(battle,actor,target,kind);
   // lifesteal etc before
   const dealt=applyDamage(battle,actor,target,dmg,isCrit);
   battle.log.push(actor.name+' '+(kind==='magic'?'casts ✦':'strikes')+' '+target.name+' for '+dealt+(isCrit?' CRIT!':'')+(elMul>1?' (elem advantage)':elMul<1?' (resisted)':'')+'!');
   if(actor.alive){
     if(hooks(actor,'poison').length&&Math.random()<0.5){target.poison=2; battle.log.push(target.name+' is poisoned!');}
     if(actor.element==='Ember'&&Math.random()<0.25){target.burn=2;}
     if(hooks(actor,'lifesteal').length){ const h=Math.round(dealt*0.12); actor.hp=Math.min(actor.maxHp,actor.hp+h); }
   }
 }
 // rage gain
 const rageGain=Math.round((4+Math.random()*4)*(state?globalMods(state).rage:1)) + (hooks(actor,'rage').length?6:0);
 if(actor.side==='player') battle.rage=Math.min(100,battle.rage+rageGain);
 if(actor.actions%3===0&&hooks(actor,'rage_engine').length){ battle.rage=Math.min(100,battle.rage+20); battle.log.push('Rage Engine refunds party +20 Rage!'); }
 if(battle.log.length>120) battle.log.splice(0,battle.log.length-120);
}
export function manualAction(battle:Battle,kind:string,state?:GameState):string{
 if(battle.finished) return 'Battle over';
 const cost=kind==='focus'?20:kind==='healwave'?35:25;
 if(battle.rage<cost) return 'Not enough Rage ('+battle.rage+'/'+cost+')';
 battle.rage-=cost; battle.manualUsed.push(kind);
 const allies=battle.players.filter(p=>p.alive); const foes=battle.enemies.filter(e=>e.alive);
 if(kind==='strike'){ const t=pickTarget(battle,battle.players[0]||allies[0],battle.enemies); if(t){ const d=Math.round((allies[0]?.atk||50)*1.6); applyDamage(battle,allies[0],t,d,true); battle.log.push('⚔️ Cursor Strike hits '+t.name+' for '+d+'!'); } }
 if(kind==='healwave'){ allies.forEach(a=>{ const amt=Math.round(a.maxHp*0.22); a.hp=Math.min(a.maxHp,a.hp+amt); }); battle.log.push('🌊 Healing Wave restores the party!'); }
 if(kind==='focus'){ foes.forEach(e=>{ const d=Math.round(e.maxHp*0.08); applyDamage(battle,allies[0],e,d,false); }); battle.log.push('🎯 Target Focus peppers all enemies!'); }
 if(kind==='ult'){ const hero=allies.sort((a,b)=>b.atk-a.atk)[0]; if(hero){ foes.forEach(e=>applyDamage(battle,hero,e,Math.round(hero.atk*1.2),true)); battle.log.push('💥 '+hero.name+' unleashes ULTIMATE!'); } }
 if(battle.enemies.every(e=>!e.alive)){battle.finished=true;battle.victory=true;finalizeRewards(battle,state);}
 return 'Used '+kind;
}
function finalizeRewards(battle:Battle,state?:GameState){
 if(battle.gold>0) return; // already
 const b=BIOMES.find(x=>x.id===battle.biomeId)||BIOMES[0];
 const isBoss=battle.floor%10===0;
 battle.gold=Math.round(b.gold*(1+battle.floor*0.35)*(isBoss?4:1)*(battle.anomaly==='goldrush'?2.5:1));
 battle.essence=Math.round((8+battle.floor*1.5)*(isBoss?5:1)*(battle.anomaly==='reflect'?3:battle.anomaly==='prismatic'?2.5:1));
 battle.mastery=1+Math.floor(battle.floor/5)+(isBoss?3:0)+(battle.wavesClearedBonus||0)+(battle.anomaly==='enrage'?2:0);
 // zero wasted run: mastery even on defeat based on enemies felled
 if(!battle.victory){ const felled=6-battle.enemies.filter(e=>e.alive).length; battle.mastery=Math.max(1,felled); battle.gold=Math.round(battle.gold*0.35); battle.essence=Math.max(2,Math.round(battle.essence*0.4)); }
 battle.xp=Math.round((40+battle.floor*12)*(isBoss?3:1));
 battle.log.push((battle.victory?'🏆 Victory!':'💔 Defeat — but Mastery is still earned (Zero-Wasted Run).')+' +'+battle.gold+' Gold, +'+battle.essence+' Essence, +'+battle.mastery+' Mastery');
}
export function applyBattleRewards(state:GameState,battle:Battle){
 state.gold+=battle.gold; state.essence+=Math.round(battle.essence*globalMods(state).essence); state.masteryUnspent+=battle.mastery;
 state.stats.floorsCleared=(state.stats.floorsCleared||0)+(battle.victory?1:0);
 if(battle.victory){ state.stats.battlesWon=(state.stats.battlesWon||0)+1; const prev=state.biomeFloor[battle.biomeId]||0; if(battle.floor>prev)state.biomeFloor[battle.biomeId]=battle.floor; if(battle.biomeId==='abyssal')state.endlessBest=Math.max(state.endlessBest,battle.floor); }
 // xp to party survivors + all party
 battle.players.forEach(p=>{ if(p.creatureId){ const c=state.creatures.find(x=>x.id===p.creatureId); if(c) gainXp(c,Math.round(battle.xp*(state?globalMods(state).xp:1))); }});
 (battle as any).dropRoll=Math.random();
}
export function instantResolve(state:GameState,biomeId:string,floor:number,anomaly='none'):Battle|null{
 let b=createBattle(state,biomeId,floor,anomaly); if(!b) return null;
 let guard=0; while(!b.finished&&guard++<600) stepBattle(b,state);
 return b;
}
export function partyPower(state:GameState){ return state.creatures.filter(c=>c.partySlot!=='none').reduce((s,c)=>s+calcStats(c,state).power,0); }