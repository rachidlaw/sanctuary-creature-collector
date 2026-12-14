export interface Genes { head:string; body:string; ears:string; tail:string; pattern:string; paletteIdx:number; wings:string; eyes:number; }
export interface GearItem { id:string; name:string; slot:string; rarity:string; tier:number; element:string; setId:string; stats:Record<string,number>; affixes:string[]; gems:string[]; traitId?:string; }
export interface Creature {
 id:string; speciesId:string; name:string; element:string; rarity:string; variant:string; mutation:string;
 level:number; xp:number; stars:number; ascensions:number; stage:string; mood:number; growth:number; hunger:number;
 genes:Genes; palette:[string,string,string]; traits:string[]; gear:(GearItem|null)[];
 assignment:string; habitat:string; partySlot:string; favorite:boolean; locked:boolean;
 gambit:string; bornAt:number; source:string; hybridName?:string; income:number; professionTimer:number;
}
export interface Egg { id:string; speciesId:string; name:string; hatchAt:number; genes:Genes; palette:[string,string,string]; parents:[string,string]; variant:string; mutation:string; traits:string[]; element:string; rarity:string; hybridName?:string; }
export interface Expedition { id:string; name:string; creatureIds:string[]; endsAt:number; durationHrs:number; rewardText:string; }
export interface QuestInst { id:string; tplId:string; text:string; metric:string; target:number; progress:number; claimed:boolean; rewardGold?:number; rewardGems?:number; rewardEssence?:number; }
export interface GameState {
 version:number; createdAt:number; lastSeen:number; uid:number;
 gold:number; essence:number; gems:number; masteryUnspent:number;
 resources:Record<string,number>;
 creatures:Creature[]; eggs:Egg[]; gearBag:GearItem[]; gemBag:string[];
 relicsOwned:string[]; relicsEquipped:string[];
 habitatsUnlocked:string[]; decorOwned:string[]; habitatDecor:Record<string,string[]>;
 weather:string; isNight:boolean; ambience:string;
 pity:Record<string,number>; pityMythic:number;
 mastery:Record<string,number>;
 codexSpecies:string[]; codexVariants:string[]; codexMutations:string[]; codexTraits:string[]; codexRelics:string[]; codexDecor:string[];
 biomeFloor:Record<string,number>; biomeUnlocked:string[]; endlessBest:number;
 stats:Record<string,number>;
 quests:QuestInst[]; questDay:string;
 expeditions:Expedition[];
 town:Record<string,number>;
 bots:Record<string,boolean>;
 tutorial:number; frenzyUntil:number; visitorTimer:number;
 settings:{sci:boolean; fastOpen:boolean; batch:number; speed:number; strip:boolean; audioOn:boolean; chimes:boolean; volume:number; rain:number; fire:number; bubbles:number; birds:number; hum:number; lofi:number};
 selectedHabitat:string; anomaly:string;
}
export interface Combatant {
 cid:string; name:string; element:string; side:string; row:string; hp:number; maxHp:number; atk:number; def:number; mag:number; spd:number;
 gauge:number; alive:boolean; poison:number; shield:number; burn:number; traits:string[]; creatureId?:string; isBoss?:boolean; gambit:string; revived?:boolean; actions:number;
}
export interface Battle {
 id:string; biomeId:string; biomeName:string; floor:number; title:string; players:Combatant[]; enemies:Combatant[];
 rage:number; turn:number; log:string[]; active:number; finished:boolean; victory:boolean;
 gold:number; essence:number; mastery:number; xp:number; anomaly:string; bossShield:number; manualUsed:string[]; wavesClearedBonus?:number;
}