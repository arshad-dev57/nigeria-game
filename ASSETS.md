# Assets & Attribution — Sunstone Sprint

## 3D characters

Six rigged and textured GLB models are bundled in `public/assets/`. They were created by vinish.dev and released under Creative Commons Attribution 4.0 (CC BY 4.0). Commercial use is permitted with attribution. Original source and license: https://vinish.dev/free-3d-models/casual-people and https://creativecommons.org/licenses/by/4.0/ . The files are included locally; the game does not hotlink to the source.

| Game character | Bundled file | Required creator credit |
| --- | --- | --- |
| Kaelen | `man-in-hoodie.glb` | “Man in Hoodie” by vinish.dev, CC BY 4.0 |
| Aria | `woman-in-denim-jacket.glb` | “Woman in Denim Jacket” by vinish.dev, CC BY 4.0 |
| Kenji | `man-in-shorts-and-cap.glb` | “Man in Shorts and Cap” by vinish.dev, CC BY 4.0 |
| Lyra Vance | `woman-in-oversized-sweater.glb` | “Woman in Oversized Sweater” by vinish.dev, CC BY 4.0 |
| Zafir | `man-with-backpack.glb` | “Man with Backpack” by vinish.dev, CC BY 4.0 |
| Sora | `woman-in-puffer-jacket.glb` | “Woman in Puffer Jacket” by vinish.dev, CC BY 4.0 |

Each GLB contains a humanoid skeleton, textured mesh and embedded Idle, Walk and Run clips. `src/game/modelExplorer.ts` uses those clips with crossfades, plus skeletal pose adjustments for jump, slide, stumble and selection gestures. The original procedural models remain as a runtime fallback if a GLB cannot load. The six character appearances differ from the reference screenshots; those screenshots are visual targets and are not embedded in the game. The source models have limited facial and outfit detail compared with premium character art.

**In-game credit:** “3D character models by vinish.dev — CC BY 4.0” is shown in How to Play. Changes: models were integrated into the runner and their animation poses adjusted in code. The creators' credit strings are also retained in each GLB's `asset.copyright` metadata.

## Procedural World, Biomes & Effects (`src/game/world.ts`)
- **Five Adventure Biomes** on pooled 16m segments:
  1. *Ancient Stone Temple*: Sandstone flagstones, stepped colonnade pillars, bronze reliefs, overhead temple lintels, flickering torches, and palm trees.
  2. *Dense Jungle*: Mossy stepping stones, multi-canopy tropical trees, liana vine arches, and side torches.
  3. *Broken Bridge*: Weathered timber planking, rope suspension rails, canyon pilings, hanging lanterns, chasm gaps, and cliff spires.
  4. *Underground Ruins*: Damp cavern cobbles, ruined column stumps, vaulted stone arches, and glowing teal crystal clusters.
  5. *Torch-Lit Passage*: Carved bronze-and-stone corridor pilasters, ornate ceiling beams, and flickering sconce torches.
- **Distant Scenery**: Horizon canyon ridges and a multi-tier temple ziggurat silhouette.
- **Pooled Effects**: 160 spinning Sunstone Coins, 96 instanced golden sparkle particles, 48 instanced jump/landing dust puffs, and 24 instanced speed wind streaks.

## Procedural Textures (`src/game/textures.ts`)
Generated at runtime via HTML5 2D `<canvas>` (`THREE.CanvasTexture`) with `SRGBColorSpace` albedo maps, linear bump maps, and anisotropic filtering:
- Sandstone temple flagstones & mortar
- Jungle earth & mossy stepping stones
- Timber bridge planks & iron bolts
- Wet underground cavern cobbles
- Ornate bronze-motif passage tiles
- High-contrast chevron hazard stone trim & radial contact shadow gradient

## Procedural Audio & Music (`src/game/audio.ts`)
Synthesized in real time via the **Web Audio API** (`SoundEngine`) with independent Music & SFX volume buses:
- Original D-minor pentatonic wooden marimba, hand-drum, bass pulse, and shaker adventure loop
- Biome-aware footsteps (stone, earth, hollow wood bridge)
- Lane-shift whoosh, jump sweep, slide swoosh, streak-ascending coin chimes, near-miss chime, milestone & unlock fanfares, and crash/chasm impacts

## Typography
- **Cinzel**, **Plus Jakarta Sans**, and **JetBrains Mono** loaded via Google Fonts (`index.html`), licensed under the SIL Open Font License (OFL).
