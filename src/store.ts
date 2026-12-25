import { useSyncExternalStore } from 'react';
import { emit } from './bus';
import { ACH, COLLECT, ITEMS, LOVES } from './content';

export interface Effect { flag?: string; friend?: [string, number]; give?: [string, number]; take?: [string, number]; xp?: number; coins?: number; quest?: [string, number]; done?: string; cutscene?: string }
export interface Settings { music: number; sfx: number; mute: boolean; reduced: boolean; fx: boolean }
export type TimeOfDay = 'dawn' | 'day' | 'sunset' | 'night';
export type PetType = 'none' | 'cat' | 'pebble';
export type Weather = 'sunny' | 'cloudy' | 'rain' | 'starry' | 'windy';
export interface DailyLogin { lastDate: string; streak: number; claimed: boolean; totalDays: number }
export interface PlayerStats { steps: number; playtime: number; itemsCrafted: number; giftsGiven: number; dialoguesRead: number; minigamesPlayed: number; enemiesDefeated: number; questsCompleted: number; loginStreak: number }
export interface State {
  v: 2; level: number; xp: number; coins: number;
  inv: Record<string, number>; flags: Record<string, boolean>; friend: Record<string, number>;
  found: string[]; taken: string[]; quests: Record<string, { stage: number; done: boolean }>;
  pos: { x: number; y: number }; settings: Settings;
  ach: string[]; house: { id: string; x: number; y: number; room?: number }[]; look: number; wall: number; region: string; records: Record<string, number>; room: number; garden: number[];
  tod: TimeOfDay; pet: PetType; buffs: Record<string, number>; cutscene: string | null;
  weather: Weather; daily: DailyLogin; stats: PlayerStats; lore: string[];
}

const SKEY = 'animeverse.settings';
export function loadSettings(): Settings {
  let reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* not a browser */ }
  const d: Settings = { music: 0.6, sfx: 0.8, mute: false, reduced, fx: true };
  try { return { ...d, ...JSON.parse(localStorage.getItem(SKEY) ?? '{}') }; } catch { return d; }
}
export const saveSettings = (x: Settings) => { try { localStorage.setItem(SKEY, JSON.stringify(x)); } catch { /* ignore */ } };

const freshStats = (): PlayerStats => ({ steps: 0, playtime: 0, itemsCrafted: 0, giftsGiven: 0, dialoguesRead: 0, minigamesPlayed: 0, enemiesDefeated: 0, questsCompleted: 0, loginStreak: 0 });
const freshDaily = (): DailyLogin => ({ lastDate: '', streak: 0, claimed: false, totalDays: 0 });
export const fresh = (): State => ({
  v: 2, level: 1, xp: 0, coins: 0, inv: {}, flags: {}, friend: {}, found: [], taken: [], quests: {},
  pos: { x: 560, y: 650 }, settings: loadSettings(), ach: [], house: [], look: 0, wall: 0, region: 'coast',
  records: {}, room: 0, garden: [0, 0, 0, 0], tod: 'day', pet: 'cat', buffs: {}, cutscene: null,
  weather: 'sunny', daily: freshDaily(), stats: freshStats(), lore: []
});

let s: State = fresh();
const subs = new Set<() => void>();
const notify = () => subs.forEach(f => f());
export const get = () => s;
export function mutate(fn: (d: State) => void) {
  const d = structuredClone(s); fn(d);
  for (const a of ACH) if (!d.ach.includes(a.id) && a.test(d)) { d.ach.push(a.id); d.coins += 20; emit('toast', `Achievement: ${a.name} (+20 coins)`); }
  s = d; notify();
}
export function replace(n: State) { s = n; notify(); }
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => s);
export const quietPos = (x: number, y: number) => { s.pos = { x: Math.round(x), y: Math.round(y) }; }; // no re-render

function addXp(d: State, n: number) {
  let finalXp = n;
  if (d.buffs?.xp_boost && Date.now() < d.buffs.xp_boost) finalXp *= 2;
  d.xp += finalXp;
  while (d.xp >= d.level * 100) {
    d.xp -= d.level * 100;
    d.level++;
    emit('sfx', 'levelup');
    emit('toast', `Level up! You are level ${d.level}`);
  }
}
const quest = (d: State, id: string) => (d.quests[id] ??= { stage: 0, done: false });

export function applyFx(list: Effect[] = []) {
  if (!list.length) return;
  mutate(d => {
    for (const e of list) {
      if (e.flag) d.flags[e.flag] = true;
      if (e.friend) d.friend[e.friend[0]] = Math.min(100, (d.friend[e.friend[0]] ?? 0) + e.friend[1]);
      if (e.give) d.inv[e.give[0]] = (d.inv[e.give[0]] ?? 0) + e.give[1];
      if (e.take) d.inv[e.take[0]] = Math.max(0, (d.inv[e.take[0]] ?? 0) - e.take[1]);
      if (e.coins) d.coins += e.coins;
      if (e.xp) addXp(d, e.xp);
      if (e.quest) { const q = quest(d, e.quest[0]); q.stage = Math.max(q.stage, e.quest[1]); }
      if (e.done) quest(d, e.done).done = true;
      if (e.cutscene) d.cutscene = e.cutscene;
    }
  });
}
export function collect(id: string, item = 'shell'): boolean {
  if (s.taken.includes(id)) return false;
  mutate(d => {
    d.taken.push(id); d.inv[item] = (d.inv[item] ?? 0) + 1; addXp(d, 5);
    const r = COLLECT[item], q = r && d.quests[r[0]];
    if (r && q && q.stage === 1 && d.inv[item] >= r[1]) { q.stage = 2; emit('toast', 'Objective complete!'); }
  });
  emit('toast', `${ITEMS[item]?.name ?? item} collected`);
  return true;
}
export function discover(id: string) {
  if (s.found.includes(id)) return;
  mutate(d => { d.found.push(id); });
  emit('toast', 'New character discovered!');
}

export function craft(r: { needs: Record<string, number>; makes: string }): boolean {
  if (Object.entries(r.needs).some(([k, n]) => (s.inv[k] ?? 0) < n)) return false;
  mutate(d => {
    for (const [k, n] of Object.entries(r.needs)) d.inv[k] -= n;
    d.inv[r.makes] = (d.inv[r.makes] ?? 0) + 1; d.flags.crafted = true; addXp(d, 15);
    d.stats ??= freshStats(); d.stats.itemsCrafted++;
    const q = d.quests.festival; if (q && q.stage === 1 && r.makes === 'glass_lantern') q.stage = 2;
  });
  emit('toast', `Crafted ${ITEMS[r.makes].name}`);
  return true;
}
export function buy(id: string, cost: number): boolean {
  if (s.coins < cost) return false;
  mutate(d => { d.coins -= cost; d.inv[id] = (d.inv[id] ?? 0) + 1; });
  return true;
}
export function place(id: string, x: number, y: number, room = s.room): boolean {
  if ((s.inv[id] ?? 0) < 1 || s.house.some(h => h.x === x && h.y === y && (h.room ?? 0) === room)) return false;
  mutate(d => { d.inv[id]--; d.house.push({ id, x, y, room }); });
  return true;
}
export function unplace(x: number, y: number, room = s.room) {
  const i = s.house.findIndex(h => h.x === x && h.y === y && (h.room ?? 0) === room); if (i < 0) return;
  mutate(d => { const [h] = d.house.splice(i, 1); d.inv[h.id] = (d.inv[h.id] ?? 0) + 1; });
}
export const setRoom = (n: number) => mutate(d => { d.room = n; });
export const GROW_MS = 60_000;
export function plantPlot(i: number, now = Date.now()): boolean {
  if (s.garden[i] || (s.inv.blossom ?? 0) < 1) return false;
  mutate(d => { d.inv.blossom--; d.garden[i] = now; });
  return true;
}
export function harvestPlot(i: number, now = Date.now()): boolean {
  if (!s.garden[i] || now - s.garden[i] < GROW_MS) return false;
  mutate(d => { d.garden[i] = 0; d.inv.blossom = (d.inv.blossom ?? 0) + 2; d.flags.harvested = true; addXp(d, 10); });
  emit('toast', 'Harvested 2 blossoms');
  return true;
}
export function gift(npc: string, item: string): boolean {
  const key = `gift_${npc}_${item}`;
  if ((s.inv[item] ?? 0) < 1 || s.flags[key]) return false; // one of each gift per person
  const loved = (LOVES[npc] ?? []).includes(item);
  mutate(d => { d.inv[item]--; d.flags[key] = true; d.friend[npc] = Math.min(100, (d.friend[npc] ?? 0) + (loved ? 16 : 6)); addXp(d, 10); d.stats ??= freshStats(); d.stats.giftsGiven++; });
  emit('toast', loved ? 'They love it! +16 friendship' : 'Thank you! +6 friendship');
  return true;
}
export function setRegion(region: string, x: number, y: number) { mutate(d => { d.region = region; d.pos = { x, y }; }); }
export function finishGame(id: string, score: number, coins: number, xp: number) {
  mutate(d => { d.records[id] = Math.max(d.records[id] ?? 0, score); d.coins += coins; addXp(d, xp); d.flags.played_mini = true; d.stats ??= freshStats(); d.stats.minigamesPlayed++; const q = d.quests.academy; if (q && q.stage === 2) { q.stage = 3; emit('toast', 'Objective complete: return to Akari'); } });
}

export function cycleTod() {
  const seq: TimeOfDay[] = ['dawn', 'day', 'sunset', 'night'];
  mutate(d => {
    const curIdx = seq.indexOf(d.tod || 'day');
    d.tod = seq[(curIdx + 1) % seq.length];
  });
  emit('sfx', 'interact');
  emit('tod_change', get().tod);
  emit('toast', `Time of day: ${get().tod.toUpperCase()}`);
}

export function setTod(tod: TimeOfDay) {
  mutate(d => { d.tod = tod; });
  emit('tod_change', tod);
}

export function setPet(pet: PetType) {
  mutate(d => { d.pet = pet; });
  emit('sfx', 'interact');
  emit('toast', pet === 'none' ? 'No companion following' : `Companion: ${pet === 'cat' ? 'Tsubu the Cat' : 'Pebble'}`);
}

export function eatFood(itemId: string): boolean {
  if ((s.inv[itemId] ?? 0) < 1) return false;
  const now = Date.now();
  mutate(d => {
    d.inv[itemId]--;
    d.buffs ??= {};
    if (itemId === 'sakura_mochi') d.buffs.speed = now + 180_000;
    else if (itemId === 'star_tea') d.buffs.xp_boost = now + 180_000;
    else if (itemId === 'grilled_fish') d.buffs.atk_boost = now + 180_000;
  });
  emit('sfx', 'collect');
  emit('toast', `Ate ${ITEMS[itemId]?.name ?? itemId}! Buff activated (3 mins).`);
  return true;
}

export function triggerCutscene(id: string) {
  mutate(d => { d.cutscene = id; });
  emit('sfx', 'door');
}

export function closeCutscene() {
  mutate(d => { d.cutscene = null; });
}

// --- Daily Login Rewards ---
const DAILY_REWARDS = [
  { coins: 25, xp: 20, label: '25 coins + 20 XP' },
  { coins: 50, xp: 30, label: '50 coins + 30 XP' },
  { coins: 75, xp: 40, label: '75 coins + 40 XP' },
  { coins: 100, xp: 50, item: 'blossom', itemQty: 2, label: '100 coins + 2 Blossoms' },
  { coins: 150, xp: 60, item: 'seaglass', itemQty: 3, label: '150 coins + 3 Sea Glass' },
  { coins: 200, xp: 80, item: 'star_shard', itemQty: 1, label: '200 coins + Star Shard' },
  { coins: 300, xp: 100, item: 'glass_lantern', itemQty: 1, label: '300 coins + Glass Lantern!' },
];
export function getDailyReward(): typeof DAILY_REWARDS[0] {
  const streak = s.daily?.streak ?? 0;
  return DAILY_REWARDS[Math.min(streak, DAILY_REWARDS.length - 1)];
}
export function checkDailyLogin(): 'new' | 'claimed' | 'none' {
  const today = new Date().toDateString();
  const d = s.daily ?? freshDaily();
  if (d.lastDate === today) return d.claimed ? 'claimed' : 'new';
  return 'new';
}
export function claimDailyReward(): boolean {
  const today = new Date().toDateString();
  const d = s.daily ?? freshDaily();
  if (d.lastDate === today && d.claimed) return false;
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const streak = d.lastDate === yesterday ? d.streak + 1 : (d.lastDate === today ? d.streak : 1);
  const reward = DAILY_REWARDS[Math.min(streak - 1, DAILY_REWARDS.length - 1)];
  mutate(st => {
    st.daily ??= freshDaily();
    st.daily.lastDate = today;
    st.daily.streak = streak;
    st.daily.claimed = true;
    st.daily.totalDays = (st.daily.totalDays ?? 0) + 1;
    st.coins += reward.coins;
    addXp(st, reward.xp);
    if (reward.item) st.inv[reward.item] = (st.inv[reward.item] ?? 0) + (reward.itemQty ?? 1);
    st.stats ??= freshStats();
    st.stats.loginStreak = Math.max(st.stats.loginStreak, streak);
  });
  emit('toast', `Daily reward claimed! Day ${streak}: ${reward.label}`);
  return true;
}

// --- Weather System ---
const WEATHER_POOL: Record<TimeOfDay, Weather[]> = {
  dawn: ['sunny', 'cloudy', 'windy'],
  day: ['sunny', 'sunny', 'cloudy', 'rain', 'windy'],
  sunset: ['sunny', 'cloudy', 'windy'],
  night: ['starry', 'starry', 'cloudy', 'rain'],
};
export function rollWeather() {
  const pool = WEATHER_POOL[s.tod ?? 'day'];
  const w = pool[Math.floor(Math.random() * pool.length)];
  mutate(d => { d.weather = w; });
  emit('weather_change', w);
}
export const WEATHER_EMOJI: Record<Weather, string> = { sunny: '☀️', cloudy: '☁️', rain: '🌧️', starry: '✨', windy: '🍃' };

// --- Lore Codex ---
export const LORE_ENTRIES: { id: string; region: string; title: string; text: string; unlock: (s: State) => boolean }[] = [
  { id: 'sakura_history', region: 'sakura', title: 'The First Shore', text: 'Long before the doors appeared, Sakura Coast was a quiet fishing village. The tide brought gifts of glass and driftwood, and the locals believed the sea itself was alive. When the first door of light opened beneath the pier, it confirmed what the oldest fisherman always said: "The water remembers."', unlock: s => s.found.length >= 1 },
  { id: 'sakura_door', region: 'sakura', title: 'The Whispering Door', text: 'The first door glows with a pale, trembling light. Mika says it hums a lullaby at low tide. The glow shells that wash up near it carry a fragment of its song—three are enough to wake it, but no one knows what dreams it had while sleeping.', unlock: s => !!s.quests.portal?.done },
  { id: 'bloom_gardens', region: 'bloomvale', title: 'The Living Garden', text: 'Bloomvale Garden grows without a gardener. The flowers open in patterns that spell out old words, and the hedge gate seals itself with a rhyme only the cats remember. Yuzu tends the edges, but the heart of the garden tends itself.', unlock: s => !!s.flags.v_bloom },
  { id: 'bloom_kitten', region: 'bloomvale', title: 'The Kitten\'s Secret', text: 'Tsubu is no ordinary kitten. He slipped through the hedge gate as if he knew the rhyme by instinct. Some say kittens born in Bloomvale carry a spark of the garden\'s magic—a spark that lets them see the hidden paths between the flowers.', unlock: s => !!s.quests.bloom?.done },
  { id: 'astral_night', region: 'astral', title: 'The Starfall Chronicle', text: 'Every century, the Astral Frontier experiences a Starfall—thousands of shards rain down from the constellation of the Fox. Kai\'s family has guarded the frontier for generations, collecting shards and reading the patterns they form on the dark stone.', unlock: s => !!s.flags.v_astral || !!s.quests.astral?.done },
  { id: 'astral_fox', region: 'astral', title: 'The Fox Constellation', text: 'Hoshi\'s fox ears are not costume. She is a descendant of the Star Foxes, beings who walked between the constellations. Her ears twitch when a shard is near, and she can hear the songs the stars sing as they fall.', unlock: s => !!s.flags.hoshi_met },
  { id: 'academy_festival', region: 'academy', title: 'The Eternal Festival', text: 'Hoshimi Academy holds a Star Festival every year, but the tradition is older than the school itself. The original festival was a celestial event: the five doors would open simultaneously, and travelers from every land would gather under one sky.', unlock: s => !!s.flags.v_academy },
  { id: 'academy_students', region: 'academy', title: 'The Three Friends', text: 'Akari leads with determination, Aoi finds wisdom in silence, and Sora discovers inspiration in sleep. Together, they form the core of the Festival Committee—a small team that carries the weight of an ancient tradition.', unlock: s => !!s.flags.ac_aoi && !!s.flags.ac_sora },
  { id: 'celestia_bridge', region: 'celestia', title: 'The Sky Bridge', text: 'The sky bridge is not made of stone or steel. It is a song crystallized in the air, a melody so old that the clouds learned to hold it. To wake the bridge, one must sing the sequence of light: dawn, noon, dusk—the rhythm of a single day.', unlock: s => !!s.flags.v_celestia },
  { id: 'celestia_keeper', region: 'celestia', title: 'The Last Keeper', text: 'Mizu has waited at the Sky Altar since before the doors closed. She is not lonely—she says the wind keeps her company, and the stars tell her stories. But when a new keeper arrives, her eyes light up with something that looks very much like hope.', unlock: s => !!s.flags.story_complete },
  { id: 'world_doors', region: 'all', title: 'The Five Doors', text: 'Five doors of light, one for each land. They were built by the Firstwalkers—beings who traveled between worlds like waves travel between shores. The doors chose their keepers, and the keepers chose whether to keep them open or let them dream.', unlock: s => Object.values(s.quests).filter(q => q.done).length >= 3 },
  { id: 'world_pebble', region: 'all', title: 'The Mystery of Pebble', text: 'Pebble is grey and grumpy and follows Nori everywhere. He is a piece of the first door that wandered off—at least, that\'s what Nori whispers when she thinks no one is listening. He never speaks, but sometimes he hums.', unlock: s => !!s.flags.nori_met },
];
export function checkLoreUnlocks() {
  const unlocked: string[] = [];
  mutate(d => {
    d.lore ??= [];
    for (const entry of LORE_ENTRIES) {
      if (!d.lore.includes(entry.id) && entry.unlock(d)) {
        d.lore.push(entry.id);
        unlocked.push(entry.title);
      }
    }
  });
  if (unlocked.length > 0) emit('toast', `📜 New lore: ${unlocked[0]}${unlocked.length > 1 ? ` +${unlocked.length - 1} more` : ''}`);
}

// --- Stats helpers ---
export function incrementStat(key: keyof PlayerStats, amount = 1) {
  mutate(d => { d.stats ??= freshStats(); (d.stats as any)[key] = ((d.stats as any)[key] ?? 0) + amount; });
}
