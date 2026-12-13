// Blockillion question data.
// Each category lists valid answers ordered from MOST obvious to LEAST obvious.
// Rarity (and therefore points) is estimated from that ordering, so the deeper
// you dig into your Minecraft knowledge, the more you score.
// Format: "Display Name|alias|alias"
// Hand-ordered lists come first (they set the popularity order); every other valid
// name from the full Minecraft dictionary (js/mcdict.js) is appended at the end.
import { MC } from './mcdict.js';

const MOBS_HOSTILE = [
  'Zombie', 'Creeper', 'Skeleton', 'Spider', 'Enderman|ender man', 'Witch', 'Slime', 'Phantom',
  'Drowned', 'Blaze', 'Ghast', 'Wither Skeleton', 'Pillager', 'Husk', 'Cave Spider', 'Magma Cube|magma slime',
  'Warden', 'Silverfish', 'Guardian', 'Vindicator', 'Evoker', 'Stray', 'Zombie Villager', 'Ravager',
  'Piglin Brute', 'Hoglin', 'Shulker', 'Vex', 'Endermite', 'Elder Guardian', 'Breeze', 'Zoglin',
  'Bogged', 'Creaking', 'Illusioner', 'Chicken Jockey', 'Spider Jockey', 'Ender Dragon|dragon',
  'Wither|the wither', 'Parched', 'Frostbite|frostbite zombie', 'Giant|giant zombie',
];

const MOBS_PASSIVE = [
  'Cow', 'Pig', 'Sheep', 'Chicken', 'Villager', 'Horse', 'Rabbit|bunny', 'Cat', 'Squid', 'Bat',
  'Parrot', 'Fox', 'Turtle', 'Axolotl', 'Donkey', 'Mooshroom|mushroom cow', 'Frog', 'Ocelot', 'Cod',
  'Salmon', 'Allay', 'Mule', 'Camel', 'Glow Squid', 'Tropical Fish', 'Sniffer', 'Strider', 'Snow Golem|snowman',
  'Wandering Trader', 'Tadpole', 'Skeleton Horse', 'Armadillo', 'Happy Ghast', 'Copper Golem', 'Pufferfish|puffer fish',
  'Zombie Horse', 'Trader Llama', 'Nautilus', 'Sulfur Cube', 'Camel Husk', 'Wolf|dog', 'Bee', 'Turtle', 'Dolphin', 'Goat',
  'Panda', 'Llama', 'Polar Bear', 'Iron Golem|golem',
];

const MOBS_UNDEAD = [
  'Zombie', 'Skeleton', 'Wither Skeleton', 'Drowned', 'Husk', 'Phantom', 'Zombie Villager', 'Stray',
  'Wither|the wither', 'Zombified Piglin|zombie pigman|pigman|zombie piglin', 'Skeleton Horse', 'Zoglin', 'Zombie Horse', 'Bogged',
  'Parched', 'Frostbite|frostbite zombie', 'Camel Husk', 'Zombie Nautilus', 'Giant|giant zombie',
];

const MOBS_NETHER = [
  'Ghast', 'Blaze', 'Piglin', 'Zombified Piglin|zombie pigman|pigman|zombie piglin', 'Wither Skeleton', 'Magma Cube|magma slime',
  'Hoglin', 'Strider', 'Enderman|ender man', 'Piglin Brute', 'Skeleton', 'Zoglin',
];

const MOBS_WATER = [
  'Squid', 'Dolphin', 'Fish', 'Drowned', 'Guardian', 'Turtle', 'Axolotl', 'Pufferfish|puffer fish', 'Salmon', 'Cod',
  'Tropical Fish', 'Glow Squid', 'Elder Guardian', 'Frog', 'Tadpole', 'Nautilus', 'Zombie Nautilus',
];

const MOBS_FLYING = [
  'Phantom', 'Ghast', 'Bat', 'Ender Dragon|dragon', 'Parrot', 'Bee', 'Blaze', 'Allay', 'Wither|the wither',
  'Vex', 'Happy Ghast',
];

const MOBS_TAME = [
  'Wolf|dog', 'Cat', 'Horse', 'Parrot', 'Donkey', 'Llama', 'Mule', 'Fox', 'Ocelot', 'Trader Llama', 'Skeleton Horse',
  'Camel', 'Nautilus', 'Zombie Horse', 'Axolotl', 'Allay', 'Happy Ghast',
];

const MOBS_RIDE = [
  'Horse', 'Pig', 'Donkey', 'Strider', 'Camel', 'Mule', 'Llama', 'Happy Ghast', 'Skeleton Horse', 'Trader Llama',
  'Zombie Horse', 'Minecart', 'Boat', 'Nautilus', 'Zombie Nautilus', 'Camel Husk', 'Ravager', 'Spider', 'Chicken',
];

const MOBS_NEUTRAL = [
  'Enderman|ender man', 'Wolf|dog', 'Iron Golem|golem', 'Bee', 'Zombified Piglin|zombie pigman|pigman|zombie piglin', 'Spider',
  'Piglin', 'Polar Bear', 'Llama', 'Panda', 'Dolphin', 'Goat', 'Cave Spider', 'Trader Llama', 'Pufferfish|puffer fish',
];

const MOBS_DROP_LEATHER = ['Cow', 'Horse', 'Mooshroom|mushroom cow', 'Llama', 'Donkey', 'Hoglin', 'Mule', 'Trader Llama', 'Rabbit|bunny', 'Camel'];
const MOBS_DROP_FLESH = ['Zombie', 'Zombie Villager', 'Husk', 'Drowned', 'Zombified Piglin|zombie pigman|pigman|zombie piglin', 'Zombie Horse', 'Zoglin'];
const MOBS_DROP_BONE = ['Skeleton', 'Wither Skeleton', 'Stray', 'Skeleton Horse', 'Bogged', 'Parched', 'Fish|cod|salmon', 'Pufferfish|puffer fish', 'Tropical Fish'];
const ZOMBIES = ['Zombie', 'Husk', 'Drowned', 'Zombie Villager', 'Zombified Piglin|zombie pigman|pigman|zombie piglin', 'Baby Zombie', 'Zombie Horse',
  'Zoglin', 'Frostbite|frostbite zombie', 'Zombie Nautilus', 'Chicken Jockey', 'Giant|giant zombie'];
const SKELETONS = ['Skeleton', 'Stray', 'Wither Skeleton', 'Bogged', 'Skeleton Horse', 'Parched', 'Skeleton Horseman', 'Wither|the wither'];
const NEW_MOBS = ['Breeze', 'Bogged', 'Creaking', 'Happy Ghast', 'Armadillo', 'Copper Golem', 'Nautilus', 'Sulfur Cube', 'Frostbite|frostbite zombie',
  'Zombie Nautilus', 'Parched', 'Camel Husk', 'Sniffer', 'Camel', 'Allay', 'Warden', 'Frog', 'Tadpole'];
const CAVE_BIOMES = ['Lush Caves', 'Deep Dark', 'Dripstone Caves', 'Ice Caves', 'Sulfur Caves'];
const POTIONS = ['Healing|instant health', 'Strength', 'Swiftness|speed', 'Invisibility', 'Night Vision', 'Fire Resistance', 'Regeneration', 'Poison',
  'Harming|instant damage', 'Leaping|jump boost', 'Water Breathing', 'Slow Falling', 'Weakness', 'Slowness', 'Turtle Master', 'Luck',
  'Awkward Potion|awkward', 'Wind Charging', 'Weaving', 'Oozing', 'Infestation', 'Freezing', 'Mundane Potion|mundane', 'Thick Potion|thick'];

const MOBS_ALL_EXTRA = ['Wolf|dog', 'Iron Golem|golem', 'Bee', 'Polar Bear', 'Llama', 'Panda', 'Dolphin', 'Goat', 'Piglin', ];

const ORES = [
  'Diamond Ore|diamond', 'Iron Ore|iron', 'Coal Ore|coal', 'Gold Ore|gold', 'Redstone Ore|redstone', 'Emerald Ore|emerald',
  'Lapis Lazuli Ore|lapis ore|lapis|lapis lazuli', 'Copper Ore|copper', 'Ancient Debris|netherite ore|netherite', 'Nether Quartz Ore|quartz ore|quartz|nether quartz',
  'Nether Gold Ore', 'Deepslate Diamond Ore', 'Deepslate Iron Ore', 'Deepslate Gold Ore', 'Deepslate Redstone Ore', 'Deepslate Emerald Ore',
  'Deepslate Coal Ore', 'Deepslate Lapis Lazuli Ore|deepslate lapis ore', 'Deepslate Copper Ore', 'Gilded Blackstone',
];

const LIGHT_BLOCKS = [
  'Torch', 'Glowstone', 'Lava', 'Lantern', 'Sea Lantern', 'Jack o\'Lantern|jack o lantern|jackolantern', 'Redstone Lamp', 'Fire', 'Campfire',
  'Beacon', 'Shroomlight', 'Redstone Torch', 'End Rod', 'Soul Torch', 'Magma Block', 'Soul Lantern', 'Glow Lichen', 'Sea Pickle',
  'Furnace', 'Candle', 'Froglight|ochre froglight|verdant froglight|pearlescent froglight', 'Crying Obsidian', 'Soul Campfire', 'Glow Berries|cave vines',
  'Respawn Anchor', 'Conduit', 'Amethyst Cluster', 'Copper Bulb', 'Nether Portal', 'End Portal', 'Brewing Stand', 'Enchanting Table|enchantment table',
  'Ender Chest', 'Dragon Egg', 'Sculk Catalyst', 'Light Block|light', 'Blast Furnace', 'Smoker', 'Soul Fire', 'End Gateway', 'Creaking Heart',
];

const GRAVITY_BLOCKS = [
  'Sand', 'Gravel', 'Anvil', 'Red Sand', 'Concrete Powder', 'Dragon Egg', 'Pointed Dripstone|dripstone', 'Scaffolding',
  'Suspicious Sand', 'Suspicious Gravel', 'Chipped Anvil', 'Damaged Anvil',
];

const WOOD = [
  'Oak', 'Birch', 'Spruce', 'Dark Oak', 'Jungle', 'Acacia', 'Cherry', 'Mangrove', 'Crimson', 'Warped', 'Bamboo', 'Pale Oak', 'Poplar',
];

const DYES = [
  'Red', 'Blue', 'Green', 'Black', 'White', 'Yellow', 'Purple', 'Pink', 'Orange', 'Lime', 'Light Blue', 'Cyan', 'Magenta',
  'Gray|grey', 'Brown', 'Light Gray|light grey|silver',
];

const BIOMES = [
  'Plains', 'Desert', 'Forest', 'Jungle', 'Taiga', 'Ocean', 'Swamp', 'Savanna', 'Badlands|mesa', 'Mushroom Fields|mushroom island|mushroom',
  'Birch Forest', 'Dark Forest|roofed forest', 'Snowy Plains|snowy tundra|tundra', 'Ice Spikes', 'Cherry Grove', 'River', 'Beach', 'Deep Dark',
  'Lush Caves', 'Snowy Taiga', 'Flower Forest', 'Mangrove Swamp', 'Meadow', 'Dripstone Caves', 'Deep Ocean', 'Warm Ocean', 'Frozen Ocean',
  'Bamboo Jungle', 'Sunflower Plains', 'Windswept Hills|extreme hills', 'Nether Wastes', 'Pale Garden', 'Soul Sand Valley', 'Crimson Forest',
  'Warped Forest', 'Basalt Deltas', 'The End|end', 'Frozen River', 'Snowy Beach', 'Cold Ocean', 'Lukewarm Ocean', 'Eroded Badlands',
  'Wooded Badlands', 'Savanna Plateau', 'Grove', 'Snowy Slopes', 'Jagged Peaks', 'Frozen Peaks', 'Stony Peaks', 'Stony Shore',
  'Old Growth Pine Taiga', 'Old Growth Spruce Taiga', 'Old Growth Birch Forest', 'Windswept Forest', 'Windswept Gravelly Hills',
  'Windswept Savanna', 'Sparse Jungle', 'Deep Cold Ocean', 'Deep Frozen Ocean', 'Deep Lukewarm Ocean', 'End Highlands', 'End Midlands',
  'Small End Islands', 'End Barrens', 'The Void|void', 'Dappled Forest', 'Sulfur Caves', 'Ice Caves',
];

const BIOMES_NETHER = ['Nether Wastes', 'Crimson Forest', 'Warped Forest', 'Soul Sand Valley', 'Basalt Deltas'];
const BIOMES_COLD = [
  'Snowy Plains|snowy tundra|tundra', 'Ice Spikes', 'Snowy Taiga', 'Frozen Ocean', 'Frozen River', 'Snowy Slopes', 'Frozen Peaks', 'Snowy Beach',
  'Grove', 'Jagged Peaks', 'Deep Frozen Ocean', 'Cold Ocean', 'Deep Cold Ocean', 'Ice Caves',
];
const BIOMES_OCEAN = [
  'Ocean', 'Deep Ocean', 'Warm Ocean', 'Frozen Ocean', 'Cold Ocean', 'Lukewarm Ocean', 'Deep Cold Ocean', 'Deep Frozen Ocean', 'Deep Lukewarm Ocean',
];

const ENCHANTS = [
  'Sharpness', 'Mending', 'Unbreaking', 'Efficiency', 'Fortune', 'Protection', 'Silk Touch', 'Looting', 'Fire Aspect', 'Infinity',
  'Power', 'Feather Falling', 'Knockback', 'Flame', 'Smite', 'Thorns', 'Punch', 'Depth Strider', 'Respiration', 'Bane of Arthropods',
  'Frost Walker', 'Riptide', 'Loyalty', 'Channeling', 'Sweeping Edge|sweeping', 'Aqua Affinity', 'Fire Protection', 'Blast Protection',
  'Projectile Protection', 'Multishot', 'Quick Charge', 'Piercing', 'Soul Speed', 'Swift Sneak', 'Lure', 'Luck of the Sea', 'Impaling',
  'Curse of Vanishing|vanishing', 'Curse of Binding|binding', 'Density', 'Breach', 'Wind Burst',
];
const ENCHANTS_SWORD = [
  'Sharpness', 'Fire Aspect', 'Looting', 'Knockback', 'Unbreaking', 'Mending', 'Smite', 'Sweeping Edge|sweeping', 'Bane of Arthropods', 'Curse of Vanishing|vanishing',
];
const ENCHANTS_BOW = ['Power', 'Infinity', 'Flame', 'Punch', 'Unbreaking', 'Mending', 'Curse of Vanishing|vanishing'];
const ENCHANTS_ARMOR = [
  'Protection', 'Feather Falling', 'Thorns', 'Unbreaking', 'Mending', 'Fire Protection', 'Blast Protection', 'Respiration', 'Depth Strider',
  'Projectile Protection', 'Aqua Affinity', 'Frost Walker', 'Soul Speed', 'Swift Sneak', 'Curse of Binding|binding', 'Curse of Vanishing|vanishing',
];

const EFFECTS = [
  'Speed|swiftness', 'Strength', 'Regeneration', 'Poison', 'Invisibility', 'Night Vision', 'Fire Resistance', 'Slowness', 'Jump Boost|leaping',
  'Water Breathing', 'Instant Health|healing', 'Weakness', 'Wither', 'Haste', 'Resistance', 'Blindness', 'Nausea', 'Hunger', 'Instant Damage|harming',
  'Absorption', 'Levitation', 'Slow Falling', 'Mining Fatigue', 'Glowing', 'Saturation', 'Health Boost', 'Luck', 'Darkness', 'Bad Omen',
  'Hero of the Village', 'Conduit Power', 'Dolphin\'s Grace|dolphins grace', 'Bad Luck|unluck', 'Trial Omen', 'Raid Omen', 'Wind Charged',
  'Weaving', 'Oozing', 'Infested',
];

const BREW_INGREDIENTS = [
  'Nether Wart', 'Blaze Powder', 'Redstone Dust|redstone', 'Glowstone Dust|glowstone', 'Gunpowder', 'Sugar', 'Spider Eye', 'Fermented Spider Eye',
  'Ghast Tear', 'Magma Cream', 'Glistering Melon Slice|glistering melon', 'Golden Carrot', 'Rabbit\'s Foot|rabbit foot', 'Pufferfish|puffer fish',
  'Phantom Membrane', 'Dragon\'s Breath|dragon breath', 'Turtle Shell|turtle helmet|scute|turtle scute', 'Breeze Rod', 'Slime Block', 'Cobweb', 'Stone', 'Water Bottle',
];

const FOODS = [
  'Steak|cooked beef', 'Bread', 'Apple', 'Golden Apple', 'Carrot', 'Cooked Porkchop|porkchop', 'Potato', 'Baked Potato', 'Cooked Chicken',
  'Cookie', 'Cake', 'Golden Carrot', 'Melon Slice|melon', 'Pumpkin Pie', 'Rotten Flesh', 'Enchanted Golden Apple|notch apple|god apple',
  'Mushroom Stew|mushroom soup', 'Raw Beef|beef', 'Cooked Mutton|mutton', 'Raw Chicken|chicken', 'Cooked Salmon', 'Cooked Cod|cooked fish',
  'Sweet Berries', 'Beetroot', 'Rabbit Stew', 'Raw Porkchop', 'Dried Kelp', 'Honey Bottle|honey', 'Spider Eye', 'Raw Cod|cod|fish',
  'Raw Salmon|salmon', 'Beetroot Soup', 'Glow Berries', 'Chorus Fruit', 'Poisonous Potato', 'Pufferfish|puffer fish', 'Cooked Rabbit',
  'Raw Mutton', 'Raw Rabbit', 'Tropical Fish', 'Suspicious Stew',
];

const FOODS_BAD = [
  'Rotten Flesh', 'Spider Eye', 'Poisonous Potato', 'Pufferfish|puffer fish', 'Raw Chicken|chicken', 'Suspicious Stew', 'Chorus Fruit',
];

const FURNACE_COOK = [
  'Raw Beef|beef', 'Raw Porkchop|porkchop', 'Raw Chicken|chicken', 'Iron Ore', 'Potato', 'Sand', 'Raw Iron', 'Gold Ore', 'Cobblestone', 'Raw Mutton|mutton',
  'Raw Cod|cod', 'Raw Salmon|salmon', 'Raw Gold', 'Clay Ball|clay', 'Log|wood|oak log', 'Raw Rabbit|rabbit', 'Raw Copper', 'Kelp', 'Cactus', 'Netherrack',
  'Stone', 'Clay Block', 'Ancient Debris', 'Wet Sponge', 'Stone Bricks', 'Sea Pickle', 'Chorus Fruit', 'Copper Ore', 'Nether Quartz Ore|quartz ore',
  'Terracotta', 'Sandstone', 'Cobbled Deepslate', 'Basalt', 'Iron Sword', 'Iron Pickaxe', 'Golden Sword', 'Chainmail Chestplate',
];

const ARMOR_MATERIALS = ['Diamond', 'Iron', 'Netherite', 'Gold|golden', 'Leather', 'Chainmail|chain', 'Turtle Shell|turtle|scute', 'Copper'];

const TOOLS = [
  'Pickaxe', 'Sword', 'Axe', 'Shovel', 'Bow', 'Hoe', 'Fishing Rod', 'Shears', 'Flint and Steel', 'Crossbow', 'Trident', 'Shield',
  'Bucket', 'Compass', 'Clock', 'Lead|leash', 'Mace', 'Spyglass', 'Brush', 'Carrot on a Stick', 'Recovery Compass', 'Warped Fungus on a Stick',
  'Spear', 'Wind Charge', 'Map', 'Elytra', 'Fishing Rod', 'Snowball', 'Ice Ball', 'Trident', 'Arrow',
];

const IRON_CRAFTS = [
  'Iron Sword', 'Iron Pickaxe', 'Iron Armor|iron chestplate', 'Bucket', 'Iron Axe', 'Iron Block|block of iron', 'Shears', 'Iron Helmet',
  'Iron Boots', 'Iron Leggings', 'Iron Shovel', 'Compass', 'Minecart', 'Anvil', 'Iron Hoe', 'Iron Door', 'Rail|rails|minecart rail', 'Flint and Steel',
  'Hopper', 'Iron Bars', 'Shield', 'Cauldron', 'Piston', 'Iron Trapdoor', 'Iron Nugget', 'Tripwire Hook', 'Blast Furnace', 'Smithing Table',
  'Crossbow', 'Heavy Weighted Pressure Plate', 'Stonecutter', 'Chain', 'Detector Rail', 'Activator Rail', 'Lantern',
];

const REDSTONE = [
  'Redstone Dust|redstone', 'Redstone Torch', 'Lever', 'Piston', 'Repeater|redstone repeater', 'Button', 'Comparator|redstone comparator',
  'Sticky Piston', 'Observer', 'Pressure Plate', 'Redstone Lamp', 'Hopper', 'Dispenser', 'Dropper', 'Redstone Block|block of redstone',
  'Daylight Detector|daylight sensor', 'Tripwire Hook|tripwire', 'Note Block', 'TNT', 'Trapped Chest', 'Target|target block', 'Powered Rail',
  'Sculk Sensor', 'Crafter', 'Lectern', 'Lightning Rod', 'Detector Rail', 'Activator Rail', 'Copper Bulb', 'Calibrated Sculk Sensor', 'Jukebox', 'Bell',
];

const PROFESSIONS = [
  'Farmer', 'Librarian', 'Blacksmith|smith', 'Butcher', 'Fisherman|fisher', 'Cleric|priest', 'Armorer', 'Weaponsmith', 'Toolsmith', 'Nitwit',
  'Fletcher', 'Shepherd', 'Cartographer', 'Mason|stone mason', 'Leatherworker', 'Unemployed',
];

const JOB_BLOCKS = [
  'Composter', 'Lectern', 'Brewing Stand', 'Smoker', 'Blast Furnace', 'Smithing Table', 'Barrel', 'Grindstone', 'Loom',
  'Cartography Table', 'Fletching Table', 'Stonecutter', 'Cauldron',
];

const STATIONS = [
  'Crafting Table|workbench', 'Furnace', 'Enchanting Table|enchantment table', 'Anvil', 'Brewing Stand', 'Smithing Table', 'Blast Furnace',
  'Smoker', 'Grindstone', 'Stonecutter', 'Loom', 'Cartography Table', 'Campfire', 'Beacon', 'Crafter', 'Fletching Table', 'Cauldron', 'Composter',
];

const STRUCTURES = [
  'Village', 'Stronghold', 'Nether Fortress|fortress', 'Desert Temple|desert pyramid', 'Jungle Temple|jungle pyramid', 'Woodland Mansion|mansion',
  'Ocean Monument|monument', 'Mineshaft|abandoned mineshaft', 'Shipwreck', 'End City', 'Ancient City', 'Bastion Remnant|bastion', 'Pillager Outpost|outpost',
  'Igloo', 'Witch Hut|swamp hut', 'Dungeon|monster room|spawner room', 'Ruined Portal', 'Ocean Ruins|underwater ruins', 'Trial Chambers|trial chamber',
  'Buried Treasure', 'Desert Well|well', 'Trail Ruins', 'Fossil', 'Amethyst Geode|geode', 'End Ship', 'Nether Fossil',
];

const MUSIC_DISCS = [
  'Pigstep', 'Cat', '13|thirteen', 'Otherside', 'Blocks', 'Chirp', 'Mall', 'Mellohi', 'Far', 'Stal', 'Strad', 'Ward', 'Wait', '11|eleven',
  'Relic', '5|five', 'Creator', 'Precipice', 'Creator (Music Box)|creator music box', 'Tears', 'Lava Chicken', 'Bounce', 'Flurry',
];

const FLOWERS = [
  'Poppy|rose', 'Dandelion', 'Tulip|red tulip', 'Sunflower', 'Blue Orchid', 'Allium', 'Cornflower', 'Lily of the Valley', 'Oxeye Daisy|daisy',
  'Wither Rose', 'Peony', 'Lilac', 'Rose Bush', 'Azure Bluet|bluet', 'Orange Tulip', 'White Tulip', 'Pink Tulip', 'Torchflower', 'Pink Petals',
  'Spore Blossom', 'Pitcher Plant', 'Chorus Flower', 'Open Eyeblossom|eyeblossom|closed eyeblossom', 'Wildflowers', 'Cactus Flower', 'Flowering Azalea', 'Golden Dandelion', 'Closed Eyeblossom',
];

const CROPS = [
  'Wheat', 'Carrot', 'Potato', 'Sugar Cane', 'Pumpkin', 'Melon', 'Beetroot', 'Cactus', 'Bamboo', 'Nether Wart', 'Cocoa Beans|cocoa',
  'Sweet Berries', 'Kelp', 'Mushroom|red mushroom|brown mushroom', 'Glow Berries', 'Chorus Fruit|chorus plant', 'Torchflower', 'Pitcher Plant', 'Saplings|tree|trees',
];

const NETHER_BLOCKS = [
  'Netherrack', 'Glowstone', 'Soul Sand', 'Nether Quartz Ore|quartz ore', 'Magma Block', 'Nether Bricks|nether brick', 'Ancient Debris', 'Lava',
  'Basalt', 'Blackstone', 'Nether Gold Ore', 'Soul Soil', 'Crimson Nylium', 'Warped Nylium', 'Shroomlight', 'Nether Wart Block',
  'Warped Wart Block', 'Crimson Stem', 'Warped Stem', 'Crying Obsidian', 'Gilded Blackstone', 'Weeping Vines', 'Twisting Vines', 'Crimson Fungus',
  'Warped Fungus', 'Crimson Roots', 'Warped Roots', 'Nether Sprouts', 'Bone Block', 'Gravel', 'Fire', 'Soul Fire', 'Polished Blackstone',
  'Red Nether Bricks', 'Obsidian',
];

const END_THINGS = [
  'End Stone', 'Enderman|ender man', 'Ender Dragon|dragon', 'Obsidian', 'Shulker', 'Elytra', 'Purpur Block|purpur', 'Chorus Fruit',
  'Dragon Egg', 'End Crystal', 'End City', 'End Rod', 'Chorus Plant', 'Shulker Box', 'End Portal', 'Endermite', 'Dragon Head',
  'End Gateway', 'Bedrock', 'Chorus Flower', 'Shulker Shell', 'Dragon\'s Breath|dragon breath', 'End Ship', 'End Stone Bricks', 'Purpur Pillar',
];

const STONES = [
  'Stone', 'Cobblestone', 'Granite', 'Diorite', 'Andesite', 'Deepslate', 'Obsidian', 'Sandstone', 'Mossy Cobblestone', 'Stone Bricks',
  'Bedrock', 'Netherrack', 'End Stone', 'Basalt', 'Blackstone', 'Tuff', 'Calcite', 'Smooth Stone', 'Red Sandstone', 'Cobbled Deepslate',
  'Dripstone Block', 'Prismarine', 'Terracotta', 'Polished Granite', 'Polished Diorite', 'Polished Andesite', 'Chiseled Stone Bricks',
  'Cracked Stone Bricks', 'Mossy Stone Bricks', 'Smooth Basalt', 'Mud Bricks', 'Resin Bricks', 'Cinnabar', 'Sulfur', 'Potent Sulfur',
  'Polished Tuff', 'Tuff Bricks', 'Polished Calcite', 'Chiseled Soulshale', 'Gilded Blackstone', 'Polished Blackstone', 'Packed Mud',
];

const GEMS = [
  'Diamond', 'Emerald', 'Gold Ingot|gold', 'Iron Ingot|iron', 'Netherite Ingot|netherite', 'Redstone Dust|redstone', 'Lapis Lazuli|lapis',
  'Coal', 'Copper Ingot|copper', 'Nether Quartz|quartz', 'Amethyst Shard|amethyst', 'Charcoal', 'Netherite Scrap', 'Raw Iron', 'Raw Gold',
  'Raw Copper', 'Gold Nugget', 'Iron Nugget', 'Flint', 'Echo Shard', 'Prismarine Shard', 'Prismarine Crystals', 'Glowstone Dust', 'Resin Clump',
];

const BOSS_DROPS = [
  'Dragon Egg', 'Nether Star', 'Elytra', 'Wet Sponge|sponge', 'Totem of Undying|totem', 'Breeze Rod', 'Trident', 'Shulker Shell',
  'Wither Skeleton Skull|wither skull', 'Saddle', 'Music Disc|disc', 'Dragon\'s Breath|dragon breath', 'Ominous Bottle',
];

const ALL_MOBS = [...MOBS_HOSTILE, ...MOBS_PASSIVE, ...MOBS_UNDEAD, ...MOBS_NETHER, ...MOBS_WATER, ...MOBS_NEUTRAL, ...MOBS_ALL_EXTRA,
  ...MC.hostile, ...MC.passive];

// Merges lists, dropping any entry whose name or alias is already present.
const nk = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
function merge(...lists) {
  const seen = new Set(), out = [];
  for (const e of lists.flat()) {
    const keys = e.split('|').map(nk);
    if (keys.some((k) => seen.has(k))) continue;
    keys.forEach((k) => seen.add(k));
    out.push(e);
  }
  return out;
}

// d = difficulty 1 (easy) .. 3 (hard). ico = emoji used on the category card.
export const CATEGORIES = [
  { id: 'hostile', prompt: 'Name a HOSTILE mob', ico: '💀', d: 1, list: merge(MOBS_HOSTILE, MC.hostile) },
  { id: 'passive', prompt: 'Name a PASSIVE mob', ico: '🐄', d: 1, list: merge(MOBS_PASSIVE, MC.passive) },
  { id: 'anymob', prompt: 'Name ANY mob', ico: '👾', d: 1, list: merge(ALL_MOBS) },
  { id: 'undead', prompt: 'Name an UNDEAD mob', ico: '🧟', d: 2, list: merge(MOBS_UNDEAD) },
  { id: 'nethermob', prompt: 'Name a mob that spawns in the NETHER', ico: '🔥', d: 2, list: MOBS_NETHER },
  { id: 'watermob', prompt: 'Name a mob that lives in WATER', ico: '🌊', d: 1, list: MOBS_WATER },
  { id: 'flying', prompt: 'Name a mob that can FLY', ico: '🪽', d: 2, list: MOBS_FLYING },
  { id: 'tame', prompt: 'Name a mob you can TAME', ico: '🦴', d: 2, list: MOBS_TAME },
  { id: 'ride', prompt: 'Name something you can RIDE', ico: '🐎', d: 2, list: MOBS_RIDE },
  { id: 'neutral', prompt: 'Name a NEUTRAL mob', ico: '😐', d: 2, list: MOBS_NEUTRAL },
  { id: 'leather', prompt: 'Name a mob that can drop LEATHER', ico: '🟫', d: 2, list: MOBS_DROP_LEATHER },
  { id: 'flesh', prompt: 'Name a mob that drops ROTTEN FLESH', ico: '🥩', d: 2, list: MOBS_DROP_FLESH },
  { id: 'bone', prompt: 'Name a mob that can drop BONES', ico: '🦴', d: 3, list: MOBS_DROP_BONE },
  { id: 'ore', prompt: 'Name an ORE block', ico: '⛏️', d: 1, list: merge(ORES, MC.ores) },
  { id: 'light', prompt: 'Name a block that gives off LIGHT', ico: '💡', d: 2, list: merge(LIGHT_BLOCKS, MC.light, ['Redstone Ore', 'Copper Bulb', 'Glow Lichen', 'Glow Item Frame', 'Glow Squid']) },
  { id: 'gravity', prompt: 'Name a block affected by GRAVITY', ico: '⬇️', d: 3, list: GRAVITY_BLOCKS },
  { id: 'wood', prompt: 'Name a type of WOOD', ico: '🪵', d: 1, list: WOOD },
  { id: 'dye', prompt: 'Name a DYE color', ico: '🎨', d: 1, list: DYES },
  { id: 'biome', prompt: 'Name a BIOME', ico: '🗺️', d: 1, list: merge(BIOMES, MC.biomes) },
  { id: 'netherbiome', prompt: 'Name a NETHER biome', ico: '🌋', d: 2, list: BIOMES_NETHER },
  { id: 'coldbiome', prompt: 'Name a SNOWY or FROZEN biome', ico: '❄️', d: 2, list: BIOMES_COLD },
  { id: 'ocean', prompt: 'Name an OCEAN biome', ico: '🐋', d: 3, list: BIOMES_OCEAN },
  { id: 'enchant', prompt: 'Name an ENCHANTMENT', ico: '✨', d: 1, list: merge(ENCHANTS, MC.enchants) },
  { id: 'swordench', prompt: 'Name an enchantment for a SWORD', ico: '🗡️', d: 2, list: ENCHANTS_SWORD },
  { id: 'bowench', prompt: 'Name an enchantment for a BOW', ico: '🏹', d: 2, list: ENCHANTS_BOW },
  { id: 'armorench', prompt: 'Name an enchantment for ARMOR', ico: '🛡️', d: 2, list: ENCHANTS_ARMOR },
  { id: 'effect', prompt: 'Name a STATUS EFFECT', ico: '🧪', d: 1, list: merge(EFFECTS, MC.effects) },
  { id: 'brew', prompt: 'Name a BREWING ingredient', ico: '⚗️', d: 3, list: BREW_INGREDIENTS },
  { id: 'food', prompt: 'Name a FOOD you can eat', ico: '🍖', d: 1, list: merge(FOODS, MC.foods) },
  { id: 'badfood', prompt: 'Name a food with a BAD side effect', ico: '🤢', d: 3, list: FOODS_BAD },
  { id: 'furnace', prompt: 'Name something you can SMELT or COOK in a furnace', ico: '🔥', d: 2, list: FURNACE_COOK },
  { id: 'armor', prompt: 'Name an ARMOR material', ico: '🥋', d: 1, list: ARMOR_MATERIALS },
  { id: 'tool', prompt: 'Name a TOOL or WEAPON', ico: '🔨', d: 1, list: TOOLS },
  { id: 'iron', prompt: 'Name something CRAFTED with IRON INGOTS', ico: '⚙️', d: 2, list: IRON_CRAFTS },
  { id: 'redstone', prompt: 'Name a REDSTONE component', ico: '🔴', d: 2, list: REDSTONE },
  { id: 'profession', prompt: 'Name a VILLAGER profession', ico: '🧑‍🌾', d: 2, list: PROFESSIONS },
  { id: 'jobblock', prompt: 'Name a villager JOB SITE block', ico: '🏘️', d: 3, list: JOB_BLOCKS },
  { id: 'station', prompt: 'Name a CRAFTING or UTILITY station', ico: '🧰', d: 1, list: STATIONS },
  { id: 'structure', prompt: 'Name a generated STRUCTURE', ico: '🏰', d: 2, list: STRUCTURES },
  { id: 'disc', prompt: 'Name a MUSIC DISC', ico: '💿', d: 3, list: merge(MUSIC_DISCS, MC.discs) },
  { id: 'flower', prompt: 'Name a FLOWER', ico: '🌷', d: 2, list: FLOWERS },
  { id: 'crop', prompt: 'Name something you can FARM', ico: '🌾', d: 1, list: CROPS },
  { id: 'netherblock', prompt: 'Name a block found in the NETHER', ico: '🧱', d: 2, list: NETHER_BLOCKS },
  { id: 'end', prompt: 'Name something found in THE END', ico: '🌌', d: 2, list: END_THINGS },
  { id: 'stone', prompt: 'Name a type of STONE or ROCK block', ico: '🪨', d: 2, list: STONES },
  { id: 'gem', prompt: 'Name a MINERAL, gem or ingot item', ico: '💎', d: 1, list: GEMS },
  { id: 'zombie', prompt: 'Name a kind of ZOMBIE', ico: '🧟', d: 2, list: ZOMBIES },
  { id: 'skeleton', prompt: 'Name a kind of SKELETON', ico: '💀', d: 2, list: SKELETONS },
  { id: 'newmob', prompt: 'Name a mob added in 1.19 or LATER', ico: '🆕', d: 3, list: NEW_MOBS },
  { id: 'cave', prompt: 'Name an underground CAVE biome', ico: '🕳️', d: 2, list: CAVE_BIOMES },
  { id: 'potion', prompt: 'Name a POTION', ico: '🧪', d: 2, list: POTIONS },
  { id: 'trim', prompt: 'Name an ARMOR TRIM pattern', ico: '🪖', d: 3, list: MC.trims },
  { id: 'sherd', prompt: 'Name a POTTERY SHERD pattern', ico: '🏺', d: 3, list: MC.sherds },
  { id: 'rare', prompt: 'Name a RARE drop from a boss or special mob', ico: '🏆', d: 3, list: BOSS_DROPS },
];

// Rarity tiers, named after ores. Like Krillion's published rules, a tier depends on
// how many answers to the prompt were MORE popular than yours ("more" = 0..1).
// One in a Blockillion needs at least 98% of all answers to be more popular.
export const TIERS = [
  { id: 'coal', name: 'Common', ore: 'Coal', min: 0, pts: 10, color: '#c8c8c8', emoji: '⬛', em: 1, flavor: 'The answer everyone thinks of' },
  { id: 'iron', name: 'Uncommon', ore: 'Iron', min: 0.45, pts: 15, color: '#e8c9a8', emoji: '🟫', em: 2, flavor: 'A whole server picked this one too' },
  { id: 'gold', name: 'Rare', ore: 'Gold', min: 0.7, pts: 30, color: '#ffd83d', emoji: '🟨', em: 3, flavor: 'Respectable and specific' },
  { id: 'diamond', name: 'Epic', ore: 'Diamond', min: 0.85, pts: 60, color: '#4ef2e6', emoji: '🟦', em: 5, flavor: 'Genuinely uncommon. Good one!' },
  { id: 'emerald', name: 'Legendary', ore: 'Emerald', min: 0.93, pts: 85, color: '#3dff6e', emoji: '🟩', em: 8, flavor: 'A deep cut few players reach' },
  { id: 'netherite', name: 'ONE IN A BLOCKILLION', ore: 'Netherite', min: 0.98, pts: 100, color: '#ff5cf0', emoji: '🟪', em: 15, flavor: 'Correct, and almost nobody else said it' },
];

export function tierFor(more) {
  let out = TIERS[0];
  for (const t of TIERS) if (more >= t.min - 1e-9) out = t;
  return out;
}

// Splash lines for the title screen.
export const SPLASHES = [
  'One in a Blockillion!', 'Dig deeper!', 'Rare answers win!', '100% blocky!', 'Now in 3D-ish!', 'Don\'t say Zombie!',
  'Think obscure!', 'Ancient Debris inside!', 'Mine your brain!', 'Infinite digs!', 'Never dig straight down!',
  'Combo time!', 'Netherite or bust!', 'Also try Endless!', 'Coal is for beginners!', 'Big brain energy!', 'Blocks all the way!',
];

// Random fun facts shown on the results screen.
export const TIPS = [
  'The more obscure your answer, the higher it scores.',
  'Chain Gold-or-better answers in a row to build a combo multiplier.',
  'Answer fast for a speed bonus.',
  'Clear a dig for the first time to open a loot chest. Spend emeralds on new worlds in the Shop!',
  'Every 10th dig is a Boss Dig with double emeralds.',
  'Score 450+ on a dig for three stars. You can replay any dig to improve.',
  'Once a prompt gets enough answers, its rarity goes LIVE, based on what real players said.',
  'Log in from your profile to sync progress and claim a username.',
  'A valid answer that most players skip is worth 100 points.',
  'Every prompt has a 25-second timer. Wrong guesses cost nothing, so keep trying!',
  'Finish a dig every day to keep your streak going.',
];
