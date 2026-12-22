# Kingdom Lanka: richer maps, armies, towns, menu and ships

**Why.** Bring Kingdom Lanka near the Age of Empires experience: detailed, complex
maps, varied armies and buildings, a good start menu and HUD. Keep the six
tribes, their powers, online play and existing saves. All art is original or
already licensed in the project; nothing is copied from Age of Empires.

**Approaches considered.** (1) Restyle only: quick, but maps would still play the
same. (2) New engine: throws away online play and saves. (3) *Chosen:* extend the
current simulation and renderer in stages, each playable on its own.

## Stages

1. **Maps.** Four new battlefields beside the existing two: Ruhuna Coast (island
   ringed by sea), Hanthana Highlands (plateaus, cliffs, ramps), Rajarata Tanks
   (dry zone, reservoirs, bunds), Lost City (jungle, ruins, moats). Roads join
   cities. New terrain codes: road 7, sand 8, ruin 9, monuments 10-12. Forests are
   dense groves and deposits come in clusters. Tropical trees replace pines.
2. **Armies and towns.** One elite unit per tribe, one landmark building with a
   tribe-specific shape and a healing aura. Towns gain paving and street props.
3. **Menu and HUD.** Match setup screen with a preview of each map. HUD: icon
   command grid with hotkeys, diamond minimap, training queue, unit stats.
4. **Ships.** Dock, fishing boat, transport, war galley and one flagship per
   tribe. Ships use water and fords; land units use land and fords.

## Rules

- Seeds for Ritigala and Mahaweli keep producing the same terrain as before.
- Every land tile on every map is reachable on foot, so computer opponents and
  land-only play always work. Ships are an advantage, never a requirement.
- Each city start keeps the identical opening economy and flat ground.
- Scenery never reveals unexplored land.
- Old saves load. The server validates every new value.

## Checks

Seeded tests for connectivity, equal starts, save round-trips, server validation
and ship movement; real-browser checks on desktop and phone sizes.

## Added while building

- **Landmarks.** Every new map holds some of: a Sigiriya-style lion rock, wrecked
  Mara ships (gold lies beside them, and a night band gathers at the nearest one)
  and circular relic-house ruins. Terrain codes 13 to 15.
- **Mara.** Three bands leave the forest one after another each night. One stalks
  lone villagers. They turn on whoever hurts them, share out targets, and flee to
  heal when badly hurt. Brutes never flee and go for buildings.
- **Rivals.** Human-like limits on how fast computer players act, with rests
  between attacks. See `src/sim/ai-pace.ts`.
- **Look.** Kandyan temple murals: lacquer red, ivory, soot and turmeric painted
  flat, a lotus-petal border, a hand-drawn emblem for each tribe, and Sri Lankan
  typefaces. Menu scenes are pictures taken in the game itself
  (`scripts/bake-home-scenes.mjs`).
- **Speed.** `src/sim/roster.ts` keeps units and buildings apart from thousands of
  trees. The server compresses models and answers repeat visits without resending.
