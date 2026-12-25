import type { State } from './store';
export type Region = 'sakura' | 'bloomvale' | 'astral' | 'academy' | 'celestia';
export const REGIONS: Record<Region, { name: string; playable: boolean; blurb: string; unlock?: string }> = {
  sakura: { name: 'Sakura Coast', playable: true, blurb: 'Beach, town square and the old pier. Playable now.' },
  bloomvale: { name: 'Bloomvale Garden', playable: true, unlock: 'finish The Whispering Portal', blurb: 'Gardens, a flower-rhyme puzzle and a lost kitten. Playable now.' },
  astral: { name: 'Astral Frontier', playable: true, unlock: 'finish The Lost Kitten', blurb: 'A starlit frontier of shards, rocks and a restless fox girl. Playable now.' },
  academy: { name: 'Hoshimi Academy', playable: true, unlock: 'finish Relics of the Night Sky', blurb: 'Classmates, a festival and a mini-game errand. Playable now.' },
  celestia: { name: 'Celestia Realm', playable: true, unlock: 'finish the Festival Committee', blurb: 'Floating islands, a sky-bridge song and the final choice. Playable now.' },
};
export interface Character { id: string; name: string; art: string; home: Region; rarity: 'common' | 'rare' | 'epic'; desc: string; likes: string[]; how: string }
export const CHARACTERS: Character[] = [
  { id: 'mika', name: 'Mika', art: 'portrait-sakura-girl', home: 'sakura', rarity: 'common', desc: 'Cheerful town guide who watches the tide for signs of the old doors.', likes: ['Sakura tea', 'Tide-watching'], how: 'Talk to her in the Sakura Coast town square.' },
  { id: 'hana', name: 'Hana', art: 'portrait-bunny-girl', home: 'sakura', rarity: 'rare', desc: 'Festival lantern keeper at the end of the pier.', likes: ['Lanterns', 'Glow shells'], how: 'Find her on the pier.' },
  { id: 'nori', name: 'Nori', art: 'portrait-chibi-girl', home: 'sakura', rarity: 'common', desc: 'A shy beachcomber and her grumpy grey friend, Pebble.', likes: ['Shells', 'Quiet mornings'], how: 'She wanders the beach.' },
  { id: 'kai', name: 'Kai', art: 'portrait-astral-boy', home: 'astral', rarity: 'epic', desc: 'A night explorer chasing ancient relics.', likes: ['Stargazing'], how: 'Meet him in the Astral Frontier.' },
  { id: 'luna', name: 'Luna', art: 'portrait-moon-girl', home: 'celestia', rarity: 'epic', desc: 'A dreamy wanderer from the floating isles.', likes: ['Moonlight'], how: 'Meet her in Celestia Realm.' },
  { id: 'yuzu', name: 'Yuzu', art: 'portrait-yukata-girl', home: 'bloomvale', rarity: 'rare', desc: 'Cheerful gardener who knows every flower by name.', likes: ['Flower crowns', 'Blossoms'], how: 'Find her in Bloomvale Garden.' },
  { id: 'mochi', name: 'Mochi', art: 'portrait-cat-white', home: 'bloomvale', rarity: 'rare', desc: 'A curious garden cat.', likes: ['Sunny flowerbeds'], how: 'Napping near the Bloomvale fountain.' },
  { id: 'tsubu', name: 'Tsubu', art: 'portrait-kitten', home: 'bloomvale', rarity: 'epic', desc: 'A tiny kitten with an enormous sense of adventure.', likes: ['Petals'], how: 'Hidden somewhere behind the garden gate.' },
  { id: 'hoshi', name: 'Hoshi', art: 'portrait-fox-girl', home: 'astral', rarity: 'rare', desc: 'A fox-eared scout who knows where every star falls.', likes: ['Star charms', 'Night walks'], how: 'Wandering the Astral Frontier.' },
  { id: 'akari', name: 'Akari', art: 'portrait-redbow-girl', home: 'academy', rarity: 'rare', desc: 'The earnest class representative of Hoshimi Academy.', likes: ['Festivals', 'Flower crowns'], how: 'Find her in Hoshimi Academy.' },
  { id: 'aoi', name: 'Aoi', art: 'portrait-blue-chibi', home: 'academy', rarity: 'common', desc: 'A quiet library regular who loves flower books.', likes: ['Blossoms', 'Quiet corners'], how: 'Near the Academy bookshelves.' },
  { id: 'sora', name: 'Sora', art: 'portrait-hood-boy', home: 'academy', rarity: 'rare', desc: 'A sleepy courtyard dweller with hidden talent.', likes: ['Sunshine', 'Sea glass'], how: 'Napping in the Academy courtyard.' },
  { id: 'mizu', name: 'Mizu', art: 'portrait-teal-girl', home: 'celestia', rarity: 'epic', desc: 'Guardian of the Sky Altar and the last door.', likes: ['Open skies'], how: 'Across the sky bridge in Celestia Realm.' },
];
export const ITEMS: Record<string, { name: string; cat: string; desc: string; color?: string; gift?: boolean }> = {
  shell: { name: 'Glow Shell', cat: 'Quest items', desc: 'A shell humming with portal light.' },
  portal_fragment: { name: 'Portal Fragment', cat: 'Collectibles', desc: 'A sliver of the first door.' },
  sea_charm: { name: 'Sea Charm', cat: 'Gifts', desc: "Nori's thank-you charm.", gift: true },
  seaglass: { name: 'Sea Glass', cat: 'Crafting materials', desc: 'A smooth teal pebble of glass.', gift: true },
  driftwood: { name: 'Driftwood', cat: 'Crafting materials', desc: 'Sun-bleached and light.' },
  glass_lantern: { name: 'Glass Lantern', cat: 'Gifts', desc: 'A lantern that holds the sunset.', gift: true },
  stool: { name: 'Driftwood Stool', cat: 'Decorations', desc: 'Sturdy, salty, charming.', color: '#d8b48a' },
  rug: { name: 'Rug', cat: 'Decorations', desc: 'Soft underfoot.', color: '#f28aa6' },
  plant: { name: 'Plant', cat: 'Decorations', desc: 'A leafy friend.', color: '#7fcf8f' },
  lamp: { name: 'Lamp', cat: 'Decorations', desc: 'Warm evening light.', color: '#ffd27a' },
  shelf: { name: 'Shelf', cat: 'Decorations', desc: 'Room for treasures.', color: '#b98a5a' },
  blossom: { name: 'Blossom', cat: 'Crafting materials', desc: 'A soft Bloomvale flower.', gift: true },
  bloom_crystal: { name: 'Bloom Crystal', cat: 'Collectibles', desc: 'Rare crystal hidden in the garden.' },
  flower_crown: { name: 'Flower Crown', cat: 'Gifts', desc: 'Woven from three blossoms.', gift: true },
  cushion: { name: 'Cat Cushion', cat: 'Decorations', desc: 'Still warm from a nap.', color: '#ffb3c7' },
  star_shard: { name: 'Star Shard', cat: 'Quest items', desc: 'A fragment of fallen starlight.' },
  sky_pearl: { name: 'Sky Pearl', cat: 'Quest items', desc: 'A pearl that floats in thin air.' },
  charm: { name: 'Lucky Charm', cat: 'Collectibles', desc: 'A school-festival good-luck charm.' },
  star_charm: { name: 'Star Charm', cat: 'Gifts', desc: 'A pendant made from a star shard.', gift: true },
  banner: { name: 'Festival Banner', cat: 'Decorations', desc: 'Bright cloth from the school festival.', color: '#e5483c' },
  fish: { name: 'Fresh Sea Bass', cat: 'Ingredients', desc: 'Caught along the pier. Perfect for cooking skewers!' },
  sakura_mochi: { name: 'Sakura Mochi', cat: 'Food', desc: 'Sweet rice cake with salted sakura leaf. +35% move speed for 3 mins!', gift: true },
  star_tea: { name: 'Starfall Tea', cat: 'Food', desc: 'Tea infused with starlight. Doubles XP gains for 3 mins!', gift: true },
  grilled_fish: { name: 'Seaside Skewer', cat: 'Food', desc: 'Savory grilled fish on a stick. Boosts attack power!', gift: true },
  bed: { name: 'Cozy Bed', cat: 'Decorations', desc: 'Rest here to advance the time of day.', color: '#a3c2e8' },
  jukebox: { name: 'Star Jukebox', cat: 'Decorations', desc: 'A celestial music player for your room.', color: '#e5a8d4' },
};
export const QUEST_TEXT = ['', 'Collect 3 glow shells on the beach', 'Bring the shells to Hana on the pier', 'Return to Mika in the town square'];
export const LOVES: Record<string, string[]> = { mika: ['glass_lantern', 'sakura_mochi'], hana: ['glass_lantern', 'grilled_fish'], nori: ['seaglass', 'sakura_mochi'], yuzu: ['flower_crown', 'star_tea'], mochi: ['blossom', 'fish'], hoshi: ['star_charm', 'grilled_fish'], akari: ['flower_crown', 'sakura_mochi'], aoi: ['blossom', 'star_tea'], sora: ['seaglass', 'grilled_fish'] };
export const RECIPES = [
  { id: 'glass_lantern', name: 'Glass Lantern', needs: { seaglass: 2, driftwood: 1 } as Record<string, number>, makes: 'glass_lantern' },
  { id: 'stool', name: 'Driftwood Stool', needs: { driftwood: 2 } as Record<string, number>, makes: 'stool' },
  { id: 'flower_crown', name: 'Flower Crown', needs: { blossom: 3 } as Record<string, number>, makes: 'flower_crown' },
  { id: 'sakura_mochi', name: 'Sakura Mochi (Food)', needs: { blossom: 2, seaglass: 1 } as Record<string, number>, makes: 'sakura_mochi' },
  { id: 'grilled_fish', name: 'Seaside Skewer (Food)', needs: { fish: 1, driftwood: 1 } as Record<string, number>, makes: 'grilled_fish' },
  { id: 'star_tea', name: 'Starfall Tea (Food)', needs: { star_shard: 1, blossom: 1 } as Record<string, number>, makes: 'star_tea' },
];
export const SHOP = [{ id: 'rug', cost: 40 }, { id: 'plant', cost: 30 }, { id: 'lamp', cost: 50 }, { id: 'shelf', cost: 80 }, { id: 'bed', cost: 60 }, { id: 'jukebox', cost: 100 }];

export interface CutsceneDef { id: string; art: string; title: string; subtitle: string; text: string }
export const CUTSCENES: Record<string, CutsceneDef> = {
  portal_awoken: { id: 'portal_awoken', art: 'scene-beach-pair2', title: 'The Door Awakes', subtitle: 'Sakura Coast · Chapter 1', text: 'A column of soft, radiant light pierces the twilight sky. The ancient door beneath the pier hums into life, opening a doorway to Bloomvale Garden.' },
  kitten_saved: { id: 'kitten_saved', art: 'scene-pets-garden', title: 'Warm Reunions', subtitle: 'Bloomvale Garden · Chapter 2', text: 'Tsubu curls up comfortably in your arms, purring softly. The hedge garden feels peaceful once more, and the starlight path to Astral Frontier opens.' },
  astral_night: { id: 'astral_night', art: 'portrait-fox-girl', title: 'Constellations Align', subtitle: 'Astral Frontier · Chapter 3', text: 'Kai holds the restored star shards toward the night sky. Star dust scatters like embers, illuminating the path toward Hoshimi Academy.' },
  festival_together: { id: 'festival_together', art: 'group-three-girls', title: 'Star Festival Night', subtitle: 'Hoshimi Academy · Chapter 4', text: 'Lanterns float into the indigo sky as laughter echoes through the school courtyard. The bonds between everyone have never shone brighter.' },
  celestial_dawn: { id: 'celestial_dawn', art: 'portrait-teal-girl', title: 'Across the Sky Bridge', subtitle: 'Celestia Realm · Finale', text: 'High above the clouds on the floating isles, the final door stands open. Mizu smiles as the morning light reveals an infinite world of wonder.' },
};
export const ACH: { id: string; name: string; desc: string; test: (s: State) => boolean }[] = [
  { id: 'hello', name: 'First Hello', desc: 'Meet someone new.', test: s => s.found.length >= 1 },
  { id: 'beach', name: 'Beachcomber', desc: 'Pick up 3 things along the shore.', test: s => s.taken.length >= 3 },
  { id: 'door', name: 'Door Opener', desc: 'Finish The Whispering Portal.', test: s => !!s.quests.portal?.done },
  { id: 'friend', name: 'Fast Friends', desc: 'Reach 25 friendship with anyone.', test: s => Object.values(s.friend).some(v => v >= 25) },
  { id: 'craft', name: 'Handy Hands', desc: 'Craft your first item.', test: s => !!s.flags.crafted },
  { id: 'home', name: 'Home Sweet Home', desc: 'Place 3 decorations at home.', test: s => s.house.length >= 3 },
  { id: 'fest', name: 'Lantern Festival', desc: 'Finish the festival quest.', test: s => !!s.quests.festival?.done },
  { id: 'lv3', name: 'Rising Star', desc: 'Reach level 3.', test: s => s.level >= 3 },
  { id: 'gate', name: 'Flower Whisperer', desc: 'Open the Bloomvale hedge gate.', test: s => !!s.flags.garden_gate },
  { id: 'kitten', name: 'Kitten Rescuer', desc: 'Finish The Lost Kitten.', test: s => !!s.quests.bloom?.done },
  { id: 'play', name: 'Game On', desc: 'Finish a mini-game.', test: s => !!s.flags.played_mini },
  { id: 'angler', name: 'Master Angler', desc: 'Score 80+ in Pier Fishing.', test: s => (s.records.fish ?? 0) >= 80 },
  { id: 'astral', name: 'Star Gatherer', desc: 'Finish Relics of the Night Sky.', test: s => !!s.quests.astral?.done },
  { id: 'academy', name: 'Class Helper', desc: 'Finish the Festival Committee.', test: s => !!s.quests.academy?.done },
  { id: 'finale', name: 'Door Keeper', desc: 'Complete the main story.', test: s => !!s.flags.story_complete },
  { id: 'walker', name: 'Worldwalker', desc: 'Visit all five regions.', test: s => ['bloom', 'astral', 'academy', 'celestia'].every(k => s.flags['v_' + k]) },
  { id: 'arcade', name: 'Arcade Master', desc: 'Finish all six mini-games.', test: s => ['memory', 'fish', 'dig', 'hop', 'rhythm', 'arena'].every(k => (s.records[k] ?? 0) > 0) },
  { id: 'gardener', name: 'Green Thumb', desc: 'Harvest a plant at home.', test: s => !!s.flags.harvested },
];
export const QUESTS: Record<string, { title: string; steps: string[] }> = {
  portal: { title: 'The Whispering Portal', steps: ['', 'Collect 3 glow shells on the beach', 'Bring the shells to Hana on the pier', 'Return to Mika in the town square'] },
  festival: { title: 'The Star Festival', steps: ['', 'Gather 2 sea glass + 1 driftwood, then craft a lantern', 'Deliver the lantern to Hana'] },
  bloom: { title: 'The Lost Kitten', steps: ['', 'Open the hedge gate (ask Mochi for the rhyme)', 'Find Tsubu behind the gate', 'Bring Tsubu back to Yuzu'] },
  astral: { title: 'Relics of the Night Sky', steps: ['', 'Collect 3 star shards in the Astral Frontier', 'Bring the shards to Kai'] },
  academy: { title: 'Festival Committee', steps: ['', 'Meet Aoi and Sora, then report to Akari', 'Finish any mini-game (Menu > Mini-games)', 'Return to Akari'] },
  celestia: { title: 'The Last Door', steps: ['', 'Collect 3 sky pearls on the first island', 'Touch the sky pads: dawn, noon, dusk', 'Speak with Mizu at the Sky Altar'] },
};
export const COLLECT: Record<string, [string, number]> = { shell: ['portal', 3], star_shard: ['astral', 3], sky_pearl: ['celestia', 3] };
export function galleryUnlocked(a: { id: string; category: string }, s: State): boolean {
  if (a.category === 'portrait') { const c = CHARACTERS.find(x => x.art === a.id); return !c || s.found.includes(c.id); }
  if (a.category === 'scene') return /garden|pets/.test(a.id) ? !!s.flags.v_bloom : /classroom|scarf/.test(a.id) ? !!s.flags.v_academy : true;
  return a.id === 'group-three-girls' ? Object.values(s.friend).some(v => v >= 25) : a.id === 'group-trio-chibi' ? Object.values(s.quests).filter(q => q.done).length >= 3 : !!s.flags.story_complete;
}
export const galleryHint = (c: string) => (c === 'portrait' ? 'Meet this character' : c === 'scene' ? 'Visit this region' : 'Reach a story milestone');
