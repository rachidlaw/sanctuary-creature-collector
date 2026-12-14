# Sanctuary — Creature Collector Idle RPG

Offline-first, single-player creature collector idle RPG. No account, no server, no microtransactions.
Built with TypeScript + React + Vite. The production web build is a single static bundle in `dist/`.

## Run

```bash
npm install
npm run dev      # develop (http://localhost:5173)
npm run build    # type-check + production build -> dist/
npm run preview  # serve the production build
```

## File & Folder Architecture

```
creature-collector/
  index.html
  vite.config.ts            # Vite + React, relative base for file/Electron use
  package.json
  src/
    main.tsx                # React entry
    App.tsx                 # UI shell: Sanctuary & Tiny Strip dual modes,
                            #   tabs (Creatures / Party & Macros / Packs / Realms /
                            #   Lab & Forge / Mastery / Codex / Quests & Town / Settings),
                            #   procedural SVG creature renderer, battle view, modals
    styles.css
    data/
      content.ts            # Registries: 156 species, 164 traits, 60 relics,
                            #   12 biomes, 6 packs, 5 habitats, 108 decor,
                            #   6 luring riddles, 8 gear sets, 8 gems,
                            #   quest templates, 24 mastery nodes (procedural
                            #   generators with fixed seeds = handcrafted-style content)
    engine/
      types.ts              # Creature, Genes, GearItem, Egg, GameState, Battle, Combatant
      game.ts               # GameLoop tick, OfflineSimulator, EconomyScaler,
                            #   GeneticsBreeder/Fusion, packs+pity, habitats,
                            #   professions, expeditions, quests, forge, save I/O
      combat.ts             # CombatATB: 6v6 front/back, Rage/manual tactics,
                            #   gambits, trait hooks, boss shields/enrage,
                            #   anomalies, 1.14^floor scaling, instant resolve
      audio.ts              # CozyAudio: generative lofi chords + filtered-noise
                            #   ambience (rain/fire/bubbles/hum/birds), chimes
    state/  ui/             # (kept as engine/data layering above; App.tsx is the UI
                            #   layer and game.ts holds the serializable store shape)
```

## Data Schemas

```ts
// Creature
interface Creature {
  id, speciesId, name, element, rarity,          // Common..Celestial
  variant,        // Standard|Foil|Albino|Obsidian|Bioluminescent|Prismatic
  mutation,       // None|Bioluminescent|Crystalized|Miniature|Giant|Starflecked
  level, xp, stars, ascensions, stage,           // Baby>Juvenile>Adult>Elder>Ascended
  mood, growth, hunger,
  genes: { head, body, ears, tail, pattern, paletteIdx, wings, eyes },
  palette: [string,string,string],
  traits: [innateTraitId, inheritedTraitId, relicGearTraitId],  // 3-Trait Rule
  gear: [artifact|null, charm|null, charm|null],
  assignment,     // habitat|partyFront|partyBack|forage|mine|alchemy|farm|bench|expedition
  habitat, partySlot, favorite, locked, gambit, bornAt, source, income,
}

// TraitDef { id, name, desc, rarity, element?, mods:{hp,atk,def,mag,spd fractions},
//            hook?: healchain|poison|thorns|rage|crit|revive|detonate|lifesteal|
//                   execute|goldincome|shiny|poisoncrit, hookVal? }
// RelicDef { id, name, desc, rarity, effect, val }   // 60 in the Relic Vault, equip 3
// GearItem { id, name, slot, rarity, tier, element, setId, stats, affixes[], gems[], traitId? }
// Habitat  { id, emoji, cost, cap, desc } + DecorDef stresses ticket income and luring flags
// GameState{ version, gold, essence, gems, masteryUnspent, resources, creatures[], eggs[],
//            gearBag[], gemBag[], relicsOwned/Equipped, habitatsUnlocked, decorOwned,
//            pity{}, mastery{}, codex*[], biomeFloor{}, biomeUnlocked[], stats{},
//            quests[], expeditions[], town{}, bots{}, settings{}, lastSeen, uid }
```

## Core Formulas

- Stats: `base x (1+(Lv-1)*0.20+Asc*0.7) x rarityMul x stars x variant x mutation x (1+traits+gear+set) x mastery/codex`
- Enemy scaling: `HP = base x 1.14^floor`, `ATK = base x 1.11^floor`; bosses every 10 floors (x3.2, shield, enrage)
- Element wheel: strong x1.35 / weak x0.65 across 12 elements
- Offline: `min(delta, bankCap)` where bankCap = 7d + 1.4d per Architect "Deep Bank" rank (max 14d),
  simulated at 100% efficiency for tickets, XP, eggs, professions, expeditions, auto-farm and visitors
- Pity: guaranteed Rare every 5 packs, Epic every 15, Mythic every 50 (per-pack + global counters, visible in UI)

## Systems Checklist

Collect & Hatch (packs/habitats/visitors) -> Care & Breed (real-time growth, genes, fusion) ->
Empower & Automate (gear/gems/sets/forge transfer, professions, helper bots, relics, mastery) ->
Conquer (6v6 semi-idle ATB with Rage tactics & gambits, 12 biomes with portal specimen puzzles,
boss raids & anomaly trials, endless Astral Abyss). Dual window modes: full Sanctuary view and a
bottom-of-screen Tiny Strip companion layout. Procedural cozy audio mixer. Autosave every 30s
with two rotating backup slots plus Base64 export/import. Creatures never die, starve or run away.

## Desktop wrapping (optional)

Serve `dist/` from Electron/Tauri: transparent frameless window, `alwaysOnTop: true`, height ~190px,
and toggle the in-app Tiny Strip view for the docked terrarium. No code changes needed.

## Data counts (verified generators)

156 species (12 elements x 13 archetypes) · 164 traits (8 specials + 12x13) ·
60 relics · 12 biomes · 108 decor · 24 mastery nodes · 6 packs · 5 habitats · 6 luring riddles.