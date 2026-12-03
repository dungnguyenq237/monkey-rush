// World indices are zero based; Map 1 is a tutorial and Map 2 unlocks Amber.
export const WARRIORS = Object.freeze([
  {
    "id": "wanderer",
    "name": "Wanderer",
    "color": "#ca5941",
    "gear": "Red scarf, teal travel clothes, simple staff",
    "unlockStage": null
  },
  {
    "id": "amber-dune-sentinel",
    "name": "Amber Dune Sentinel",
    "color": "#d9a54e",
    "gear": "Sun-disc buckler, ceremonial spear, ivory mantle, royal blue cloth",
    "unlockStage": 1
  },
  {
    "id": "volcanic-raider",
    "name": "Volcanic Raider",
    "color": "#ee602d",
    "gear": "Magma-core rock armor, red scarf, raider staff",
    "unlockStage": 2
  },
  {
    "id": "azure-nomad",
    "name": "Azure Nomad",
    "color": "#4a9dcb",
    "gear": "Decorated straw hat, blue robe, travel pack and staff",
    "unlockStage": 3
  },
  {
    "id": "golden-alchemist",
    "name": "Golden Alchemist",
    "color": "#e3ae39",
    "gear": "Teal goggles, brass alchemy apparatus and glowing flask",
    "unlockStage": 4
  },
  {
    "id": "spirit-warden",
    "name": "Spirit Warden",
    "color": "#e375a9",
    "gear": "Cherry branch, prayer beads, spirit lantern, turquoise warding staff",
    "unlockStage": 5
  },
  {
    "id": "wind-blade",
    "name": "Wind Blade",
    "color": "#30aaa5",
    "gear": "Ivory feather crest and mantle, jade mask, paired curved blades",
    "unlockStage": 6
  },
  {
    "id": "bone-hunter",
    "name": "Bone Hunter",
    "color": "#ac6b9d",
    "gear": "Beast-skull headdress, bone charms, purple scarf and hunter spear",
    "unlockStage": 7
  },
  {
    "id": "mecha-pilgrim",
    "name": "Mecha Pilgrim",
    "color": "#ff8335",
    "gear": "Mechanical halo, cyan cores, orange crest and metal armor",
    "unlockStage": 8
  },
  {
    "id": "lotus-blaze",
    "name": "Lotus Blaze",
    "color": "#ed6299",
    "gear": "Lotus-petal mantle, golden mala beads and floral bracers",
    "unlockStage": 9
  },
  {
    "id": "thunder-apostle",
    "name": "Thunder Apostle",
    "color": "#48a0f5",
    "gear": "White-blue lightning mane, blue-gold plate armor and spear",
    "unlockStage": 10
  }
].map(Object.freeze));
export const WORLDS = Object.freeze([
  {
    "id": "jade-jungle",
    "name": "Jade Jungle",
    "description": "Tutorial · Ancient jungle, moss and layered canopy",
    "hazards": [
      "rock",
      "log",
      "stump"
    ],
    "reward": null
  },
  {
    "id": "emerald-ruins",
    "name": "Emerald Ruins",
    "description": "Moss-covered stone arches and carved ruins",
    "hazards": [
      "rock",
      "pillar",
      "spikes"
    ],
    "reward": "amber-dune-sentinel"
  },
  {
    "id": "blazing-volcano",
    "name": "Blazing Volcano",
    "description": "Basalt cliffs, lava and fiery rock",
    "hazards": [
      "basalt",
      "spikes",
      "rock"
    ],
    "reward": "volcanic-raider"
  },
  {
    "id": "moonlit-lakes",
    "name": "Moonlit Lakes",
    "description": "Moonlit waters, pagodas and blue mist",
    "hazards": [
      "rock",
      "log",
      "pillar"
    ],
    "reward": "azure-nomad"
  },
  {
    "id": "gilded-forge",
    "name": "Gilded Forge",
    "description": "Gold-lit industrial temples and furnaces",
    "hazards": [
      "pillar",
      "metal",
      "spikes"
    ],
    "reward": "golden-alchemist"
  },
  {
    "id": "spirit-grove",
    "name": "Spirit Grove",
    "description": "Cherry blossoms, lanterns and spirit mist",
    "hazards": [
      "stump",
      "log",
      "rock"
    ],
    "reward": "spirit-warden"
  },
  {
    "id": "sky-cliffs",
    "name": "Sky Cliffs",
    "description": "Floating cliffs, clouds and rope bridges",
    "hazards": [
      "rock",
      "pillar",
      "spikes"
    ],
    "reward": "wind-blade"
  },
  {
    "id": "bone-desert",
    "name": "Bone Desert",
    "description": "Sandstone and giant skeletal remains",
    "hazards": [
      "bone",
      "rock",
      "spikes"
    ],
    "reward": "bone-hunter"
  },
  {
    "id": "mecha-canyon",
    "name": "Mecha Canyon",
    "description": "Cyan machinery and ancient mechanical rings",
    "hazards": [
      "metal",
      "pillar",
      "spikes"
    ],
    "reward": "mecha-pilgrim"
  },
  {
    "id": "lotus-sanctum",
    "name": "Lotus Sanctum",
    "description": "Pink lotus blooms and glowing sanctuary",
    "hazards": [
      "pillar",
      "rock",
      "spikes"
    ],
    "reward": "lotus-blaze"
  },
  {
    "id": "thunder-peak",
    "name": "Thunder Peak",
    "description": "Storm clouds, lightning and mountain temples",
    "hazards": [
      "basalt",
      "rock",
      "spikes"
    ],
    "reward": "thunder-apostle"
  }
].map(w=>Object.freeze({...w,hazards:Object.freeze(w.hazards)})));
export const ENDLESS_WORLD=Object.freeze({id:"endless",name:"Endless Challenge",description:"Survive as long as you can.",hazards:Object.freeze(["rock","log","spikes","metal"]),reward:null});
export function worldAt(index){return index===WORLDS.length?ENDLESS_WORLD:WORLDS[index];}
export function warriorAt(index){return WARRIORS[index];}
