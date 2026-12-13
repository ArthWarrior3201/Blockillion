#!/usr/bin/env python3
"""Builds js/mcdict.js: every name in Minecraft (Java), used to check answers.

Source: PrismarineJS minecraft-data (pc/26.1), plus the 26.2-26.4 drop additions
listed by hand below. Run:  python3 tools/build_mcdict.py <dir with the json files>
"""
import json, sys, os, re

src = sys.argv[1]
load = lambda f: json.load(open(os.path.join(src, f + '.json')))
items, blocks, ents, biomes = load('items'), load('blocks'), load('entities'), load('biomes')
enchs, effects, foods = load('enchantments'), load('effects'), load('foods')

kinds = {}  # display name -> kind (first one wins, most specific first)
def add(name, kind):
    name = name.strip()
    if name and name.lower() not in {k.lower() for k in ()} and name not in kinds:
        kinds[name] = kind

SKIP_ENT = {'Area Effect Cloud', 'Block Display', 'Experience Orb', 'Falling Block', 'Interaction', 'Item', 'Item Display',
            'Marker', 'Ominous Item Spawner', 'Text Display', 'Player', 'Lightning Bolt', 'Leash Knot'}
NEW_MOBS = ['Sulfur Cube', 'Frostbite']
mob_names = [e['displayName'] for e in ents if e['category'] in ('Hostile mobs', 'Passive mobs') or e['displayName'] in ('Villager', 'Wandering Trader', 'Bat')]
for n in mob_names + NEW_MOBS: add(n, 'mob')
NEW_BIOMES = ['Sulfur Caves', 'Dappled Forest', 'Ice Caves']
for b in biomes: add(b['displayName'], 'biome')
for n in NEW_BIOMES: add(n, 'biome')
for e in enchs: add(e['displayName'], 'enchantment')
for e in effects: add(e['displayName'], 'status effect')
add('Freezing', 'status effect')

STRUCTURES = ['Village', 'Stronghold', 'Nether Fortress', 'Desert Pyramid', 'Jungle Pyramid', 'Woodland Mansion', 'Ocean Monument',
              'Mineshaft', 'Shipwreck', 'End City', 'Ancient City', 'Bastion Remnant', 'Pillager Outpost', 'Igloo', 'Swamp Hut',
              'Dungeon', 'Ruined Portal', 'Ocean Ruins', 'Trial Chambers', 'Buried Treasure', 'Desert Well', 'Trail Ruins', 'Fossil',
              'Amethyst Geode', 'End Ship', 'Nether Fossil', 'Abandoned Camp', 'Trail Ruins', 'Witch Hut', 'Jungle Temple', 'Desert Temple']
for n in STRUCTURES: add(n, 'structure')
for n in ['Overworld', 'Nether', 'The Nether', 'The End', 'End']: add(n, 'dimension')

NEW_BLOCKS = ['Potent Sulfur', 'Sulfur', 'Polished Sulfur', 'Sulfur Bricks', 'Chiseled Sulfur', 'Cinnabar', 'Polished Cinnabar',
              'Cinnabar Bricks', 'Chiseled Cinnabar', 'Sulfur Spike', 'Poplar Log', 'Stripped Poplar Log', 'Poplar Wood',
              'Stripped Poplar Wood', 'Poplar Planks', 'Poplar Stairs', 'Poplar Slab', 'Poplar Sign', 'Poplar Hanging Sign',
              'Poplar Button', 'Poplar Pressure Plate', 'Poplar Door', 'Poplar Fence', 'Poplar Fence Gate', 'Poplar Trapdoor',
              'Poplar Shelf', 'Red Poplar Leaves', 'Orange Poplar Leaves', 'Yellow Poplar Leaves', 'Poplar Sapling', 'Red Shrub',
              'Shelf Mushroom', 'Straw Bed', 'Cushion', 'Brittle Ice', 'Icicle', 'Ice Crystal', 'Packed Ice Bricks',
              'Chiseled Packed Ice', 'Calcite Pillar', 'Polished Calcite', 'Polished Calcite Bricks', 'Snow Bricks', 'Chiseled Soulshale']
NEW_ITEMS = ['Ice Ball', 'Potion of Freezing', 'Arrow of Freezing', 'Music Disc Bounce', 'Music Disc Flurry', 'Bucket of Sulfur Cube',
             'Sulfur Cube Spawn Egg', 'Frostbite Spawn Egg', 'Poplar Boat', 'Poplar Boat with Chest']

SKIP_BLOCK = re.compile(r'^(Air|Cave Air|Void Air|Moving Piston|Piston Head|Bubble Column|Potted |Wall |.* Wall (Sign|Hanging Sign|Torch|Fan|Banner|Head|Skull)$|Attached |Tall Seagrass|Frosted Ice|Kelp Plant|Cave Vines Plant|Weeping Vines Plant|Twisting Vines Plant)')
for b in blocks:
    n = b['displayName']
    if not SKIP_BLOCK.match(n): add(n, 'block')
for n in NEW_BLOCKS: add(n, 'block')
DISCS = []
for it in items:
    n = it['displayName']
    if n == 'Air': continue
    if it['name'].startswith('music_disc_'):
        disc = it['name'][11:].replace('_', ' ').title().replace('Music Box', '(Music Box)')
        add('Music Disc ' + disc, 'music disc'); add(disc, 'music disc'); DISCS.append(disc)
        continue
    if it['name'].endswith('_armor_trim_smithing_template'):
        add(n.replace(' Armor Trim', '') + ' Armor Trim', 'armor trim')
    add(n, 'item')
for n in NEW_ITEMS: add(n, 'item')
for n in ['Bounce', 'Flurry']: add(n, 'music disc')

# Potions: "Potion of X" for every brewable effect.
POTIONS = ['Healing', 'Harming', 'Swiftness', 'Strength', 'Regeneration', 'Poison', 'Invisibility', 'Night Vision', 'Fire Resistance',
           'Slowness', 'Leaping', 'Water Breathing', 'Weakness', 'Slow Falling', 'Turtle Master', 'Luck', 'Wind Charging', 'Weaving',
           'Oozing', 'Infestation', 'Freezing']
for p in POTIONS:
    add('Potion of ' + p, 'potion'); add('Splash Potion of ' + p, 'potion'); add('Lingering Potion of ' + p, 'potion')
for p in ['Awkward Potion', 'Mundane Potion', 'Thick Potion', 'Water Bottle']: add(p, 'potion')
for n in ['Farmer', 'Librarian', 'Butcher', 'Fisherman', 'Cleric', 'Armorer', 'Weaponsmith', 'Toolsmith', 'Nitwit', 'Fletcher',
          'Shepherd', 'Cartographer', 'Mason', 'Leatherworker']: add(n, 'villager profession')
for n in ['Oak', 'Birch', 'Spruce', 'Dark Oak', 'Jungle', 'Acacia', 'Cherry', 'Mangrove', 'Crimson', 'Warped', 'Bamboo', 'Pale Oak', 'Poplar']:
    add(n, 'wood type')
for n in ['White', 'Orange', 'Magenta', 'Light Blue', 'Yellow', 'Lime', 'Pink', 'Gray', 'Light Gray', 'Cyan', 'Purple', 'Blue',
          'Brown', 'Green', 'Red', 'Black']: add(n, 'dye color')
for n in ['Steve', 'Alex', 'Herobrine', 'Notch']: add(n, 'character')
for n in ['Chicken Jockey', 'Spider Jockey', 'Skeleton Horseman', 'Baby Zombie']: add(n, 'mob')

groups = {
    'hostile': [e['displayName'] for e in ents if e['category'] == 'Hostile mobs' and e['displayName'] not in ('End Crystal', 'Strider')] + ['Frostbite'],
    'passive': [e['displayName'] for e in ents if e['category'] == 'Passive mobs'] + ['Villager', 'Wandering Trader', 'Bat', 'Strider', 'Sulfur Cube'],
    'biomes': [b['displayName'] for b in biomes] + NEW_BIOMES,
    'enchants': [e['displayName'] for e in enchs],
    'effects': [e['displayName'] for e in effects] + ['Freezing'],
    'foods': [f['displayName'] for f in foods if not f['displayName'].startswith('Bucket of')],
    'ores': [b['displayName'] for b in blocks if b['displayName'].endswith(' Ore')] + ['Ancient Debris'],
    'light': sorted({b['displayName'] for b in blocks if b['emitLight'] > 0 and not SKIP_BLOCK.match(b['displayName'])}),
    'discs': DISCS + ['Bounce', 'Flurry'],
    'trims': [k.replace(' Armor Trim', '') for k, v in kinds.items() if v == 'armor trim'],
    'sherds': [i['displayName'].replace(' Pottery Sherd', '') for i in items if i['name'].endswith('_pottery_sherd')],
}

out = ['// Generated by tools/build_mcdict.py from minecraft-data (Java 26.1) plus the 26.2-26.4 drops. Do not edit by hand.']
out.append('export const MC_KINDS = ' + json.dumps(kinds, separators=(',', ':'), ensure_ascii=False) + ';')
out.append('export const MC = ' + json.dumps(groups, separators=(',', ':'), ensure_ascii=False) + ';')
open(os.path.join(os.path.dirname(__file__), '..', 'js', 'mcdict.js'), 'w').write('\n'.join(out) + '\n')
print(len(kinds), 'names;', {k: len(v) for k, v in groups.items()})
