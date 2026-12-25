import type { Effect, State } from './store';
export interface Node { who: string; text: string; next?: string; choices?: { text: string; next?: string; fx?: Effect[] }[]; fx?: Effect[] }

const mikaDone = (bonus: boolean): Node => ({
  who: 'mika', text: bonus
    ? "The pier lit up like a lantern! You asked about the door - and you woke it. Take this fragment, and a little extra for your curiosity."
    : 'The pier lit up like a lantern! You did it. Take this fragment of the first door.',
  next: 'm_after',
  fx: [{ coins: bonus ? 125 : 100 }, { xp: 80 }, { give: ['portal_fragment', 1] }, { done: 'portal' }, { friend: ['mika', 10] }, { cutscene: 'portal_awoken' }],
});

export const NODES: Record<string, Node> = {
  m_intro: { who: 'mika', text: "You're up early! They say a door made of light opened beneath the pier last night, and glow shells keep washing up around it. Could you gather three for me?", choices: [
    { text: "I'll gather them.", next: 'm_go', fx: [{ quest: ['portal', 1] }] },
    { text: 'A door of light? Tell me more.', next: 'm_more', fx: [{ flag: 'curious' }] },
    { text: 'Not right now.' }] },
  m_more: { who: 'mika', text: "Five doors, the old stories say - one for every land beyond this coast. If the shells are a sign, the first is already stirring. Will you help?", choices: [
    { text: "Yes. Let's wake it.", next: 'm_go', fx: [{ quest: ['portal', 1] }] }, { text: 'Not right now.' }] },
  m_go: { who: 'mika', text: 'Wonderful! Look for faint glowing spots on the sand. Three should do it.', fx: [{ friend: ['mika', 5] }] },
  m_wait: { who: 'mika', text: 'Three glow shells, remember? They shimmer on the sand along the beach.' },
  m_wait2: { who: 'mika', text: 'Hana on the pier knows how to read the shells. Take them to her!' },
  m_done: mikaDone(false), m_done_c: mikaDone(true),
  m_after: { who: 'mika', text: "The first door is open. The path to Bloomvale Garden isn't ready yet - I'll tell you when it is." },
  h_idle: { who: 'hana', text: "I tend the festival lanterns. Glow shells would make them sparkle - Mika might know where to find some." },
  h_wait: { who: 'hana', text: 'Still looking for shells? They gather where the sand is damp.' },
  h_deliver: { who: 'hana', text: 'Glow shells! These are exactly what the lanterns need. May I borrow them?', choices: [
    { text: 'Take them all.', next: 'h_all', fx: [{ take: ['shell', 3] }, { friend: ['hana', 10] }, { coins: 30 }, { quest: ['portal', 3] }] },
    { text: "Keep one for Nori - she's been hunting them.", next: 'h_keep', fx: [{ take: ['shell', 2] }, { friend: ['hana', 5] }, { flag: 'kept_shell' }, { quest: ['portal', 3] }] }] },
  h_all: { who: 'hana', text: 'Thank you! The lanterns will glow tonight. Tell Mika the pier is awake.' },
  h_keep: { who: 'hana', text: 'How kind. Two will do nicely. Tell Mika the pier is awake.' },
  h_after: { who: 'hana', text: 'The lanterns are glowing beautifully. Come back for the festival!' },
  n_hi: { who: 'nori', text: 'Shh - watch Pebble! He has followed me all morning. Are you the one who heard the door?', fx: [{ friend: ['nori', 5] }, { flag: 'nori_met' }] },
  n_loop: { who: 'nori', text: 'Pebble says hi. He is grey and grumpy, but he means well.' },
  n_gift: { who: 'nori', text: 'A glow shell? For me?! Pebble, look! Here - a charm to say thank you.', fx: [{ take: ['shell', 1] }, { give: ['sea_charm', 1] }, { friend: ['nori', 10] }, { flag: 'nori_gift' }, { xp: 25 }] },
  m_ms: { who: 'mika', text: "Can I tell you a secret? The old stories say the doors choose their keepers. I think the first one chose you.", fx: [{ flag: 'ms_mika' }, { coins: 40 }, { xp: 30 }] },
  h_ms: { who: 'hana', text: "My grandmother hung lanterns so the boats could find home. When I light mine, it feels like calling someone back.", fx: [{ flag: 'ms_hana' }, { coins: 40 }, { xp: 30 }] },
  n_ms: { who: 'nori', text: "Pebble isn't a pet. I think he's a piece of the first door that wandered off. Please don't tell anyone!", fx: [{ flag: 'ms_nori' }, { coins: 40 }, { xp: 30 }] },
  n_loop2: { who: 'nori', text: 'My lantern glows at night. Pebble sits beside it like a tiny guard.' },
  h_fest_intro: { who: 'hana', text: 'The Star Festival is almost here! A glass lantern would make the pier perfect. Gather 2 sea glass and 1 driftwood along the shore, then craft it from your Bag.', choices: [
    { text: 'Count me in.', next: 'h_fest_go', fx: [{ quest: ['festival', 1] }] }, { text: 'Maybe later.' }] },
  h_fest_go: { who: 'hana', text: 'Sea glass and driftwood wash up all along the beach. I knew I could count on you!', fx: [{ friend: ['hana', 3] }] },
  h_fest_wait: { who: 'hana', text: 'Sea glass and driftwood, then craft the lantern from your Bag. Take your time!' },
  h_fest_give: { who: 'hana', text: "It's beautiful! Where should it hang? On the pier for everyone... or somewhere more personal?", choices: [
    { text: 'On the pier, for everyone.', next: 'h_fest_pier', fx: [{ take: ['glass_lantern', 1] }, { friend: ['hana', 15] }, { coins: 60 }, { xp: 60 }, { flag: 'fest_pier' }, { done: 'festival' }] },
    { text: "Give it to Nori. She's never had one.", next: 'h_fest_nori', fx: [{ take: ['glass_lantern', 1] }, { friend: ['nori', 15] }, { friend: ['hana', 3] }, { coins: 40 }, { xp: 60 }, { flag: 'fest_nori' }, { done: 'festival' }] }] },
  h_fest_pier: { who: 'hana', text: 'The whole pier will glow tonight. Thank you!' },
  h_fest_nori: { who: 'hana', text: "That's a generous heart. Nori will treasure it. I'll make another for the pier." },
  h_fin_p: { who: 'hana', text: 'Look at the pier glowing. The festival is going to be wonderful.' },
  h_fin_n: { who: 'hana', text: "Nori carries her lantern everywhere now. You made her whole week." },
  y_intro: { who: 'yuzu', text: "Welcome to Bloomvale! Our kitten Tsubu slipped through the hedge gate and it sealed behind him. Mochi knows the flower rhyme that opens it. Will you help?", choices: [
    { text: 'Of course!', next: 'y_go', fx: [{ quest: ['bloom', 1] }] }, { text: 'Not yet.' }] },
  y_go: { who: 'yuzu', text: 'Thank you! Mochi naps near the fountain. Ask her about the rhyme, then try the three flowers by the gate.', fx: [{ friend: ['yuzu', 5] }] },
  y_wait: { who: 'yuzu', text: 'The three flower pedestals by the gate listen to a rhyme. Mochi knows it!' },
  y_wait2: { who: 'yuzu', text: 'The gate is open! Tsubu must be somewhere in the hidden garden. Please hurry!' },
  y_done: { who: 'yuzu', text: 'Tsubu! You found him! He looks so happy in your arms. What should we do with this little adventurer?', choices: [
    { text: 'He belongs here, with you.', next: 'y_done_a', fx: [{ friend: ['yuzu', 15] }, { coins: 120 }, { xp: 100 }, { flag: 'tsubu_stays' }, { done: 'bloom' }, { cutscene: 'kitten_saved' }] },
    { text: "I'll take him home to my room.", next: 'y_done_b', fx: [{ friend: ['yuzu', 5] }, { coins: 80 }, { xp: 100 }, { give: ['cushion', 1] }, { flag: 'tsubu_home' }, { done: 'bloom' }, { cutscene: 'kitten_saved' }] }] },
  y_done_a: { who: 'yuzu', text: "Oh, thank you! I'll keep a warm spot by the fountain. He can visit your house anytime." },
  y_done_b: { who: 'yuzu', text: "Aww, I'll miss him! Take this cushion for his bed. Visit often, okay?" },
  y_after: { who: 'yuzu', text: 'Bloomvale is calmer with Tsubu safe. The next door will open when you are ready.' },
  y_ms: { who: 'yuzu', text: 'Every flower here has a name and a favorite weather. Yours might be a clear morning, if I had to guess.', fx: [{ flag: 'ms_yuzu' }, { coins: 40 }, { xp: 30 }] },
  c_idle: { who: 'mochi', text: 'Mrrow? (She blinks slowly and goes back to napping.)' },
  c_clue1: { who: 'mochi', text: 'Mrrow. (She taps three flowers in the air with her tail: sun, then sky, then rose.)', fx: [{ friend: ['mochi', 3] }, { flag: 'cat_clue' }] },
  c_clue: { who: 'mochi', text: 'Mrrow. (Sun first, then sky, then rose. She seems very sure.)' },
  c_after: { who: 'mochi', text: 'Purr. (She leans against your leg.)' },
  c_ms: { who: 'mochi', text: 'Prrr. (She sets a pawful of petals at your feet. A gift, apparently.)', fx: [{ flag: 'ms_mochi' }, { coins: 40 }, { xp: 30 }] },
  t_found: { who: 'tsubu', text: 'Mew! (Tsubu tumbles into your arms, covered in petals.)', fx: [{ quest: ['bloom', 3] }, { friend: ['tsubu', 10] }] },
  t_after: { who: 'tsubu', text: 'Mew mew! (He chases a petal in a tiny circle.)' },
  k_intro: { who: 'kai', text: "Another traveler! I'm Kai. The Frontier's star shards scattered when the second door opened. Help me gather three before the night fades?", choices: [
    { text: "I'm in.", next: 'k_go', fx: [{ quest: ['astral', 1] }] }, { text: 'Not yet.' }] },
  k_go: { who: 'kai', text: 'Thanks! Look for glints between the rocks. Hoshi wanders around here and knows every shortcut.', fx: [{ friend: ['kai', 5] }] },
  k_wait: { who: 'kai', text: 'Three star shards. They glow faintly between the big rocks.' },
  k_deliver: { who: 'kai', text: "That's all three! They hum like a lullaby. What should we do with them?", choices: [
    { text: 'Power the next door with all three.', next: 'k_done_a', fx: [{ take: ['star_shard', 3] }, { friend: ['kai', 15] }, { coins: 120 }, { xp: 100 }, { flag: 'shard_portal' }, { done: 'astral' }] },
    { text: 'Turn one into a charm for Hoshi.', next: 'k_done_b', fx: [{ take: ['star_shard', 3] }, { friend: ['kai', 5] }, { friend: ['hoshi', 15] }, { coins: 80 }, { xp: 100 }, { give: ['star_charm', 1] }, { flag: 'shard_hoshi' }, { done: 'astral' }] }] },
  k_done_a: { who: 'kai', text: 'The door to Hoshimi Academy is awake! The stars are with you.' },
  k_done_b: { who: 'kai', text: "A charm for Hoshi? She'll love that. Two shards are still enough to wake the door to Hoshimi Academy." },
  k_after: { who: 'kai', text: 'The night sky is calm again. Hoshimi Academy is through the door on the far side.' },
  s_hi: { who: 'hoshi', text: 'Ears up! Did you hear that? ...Oh, hello! I am Hoshi, and I know where every star falls.', fx: [{ friend: ['hoshi', 5] }, { flag: 'hoshi_met' }] },
  s_loop: { who: 'hoshi', text: 'Psst, the shards like to hide in the shadows of the big rocks.' },
  s_thanks: { who: 'hoshi', text: 'I wear my charm every night. Thank you for thinking of me!' },
  a_intro: { who: 'akari', text: "Welcome to Hoshimi Academy! I'm Akari, class rep. The school festival needs a helper. Could you meet Aoi in the library and Sora in the courtyard, then report back?", choices: [
    { text: 'Sure, happy to help!', next: 'a_go', fx: [{ quest: ['academy', 1] }] }, { text: 'Maybe later.' }] },
  a_go: { who: 'akari', text: 'Wonderful! Say hello to them both. They are a little shy.', fx: [{ friend: ['akari', 5] }] },
  a_wait: { who: 'akari', text: 'Have you met Aoi near the bookshelves and Sora in the courtyard yet?' },
  a_ready: { who: 'akari', text: 'You met them both? Perfect! One last thing: the festival game stall needs a test run. Finish any mini-game from the Menu, then come back.', fx: [{ quest: ['academy', 2] }, { friend: ['akari', 3] }] },
  a_game: { who: 'akari', text: 'Open the Menu, pick Mini-games, and finish one. I will be right here!' },
  a_done: { who: 'akari', text: 'The stall works perfectly! You are a natural. How should we decorate it?', choices: [
    { text: 'Star banners everywhere.', next: 'a_done_a', fx: [{ friend: ['akari', 10] }, { friend: ['sora', 10] }, { coins: 120 }, { xp: 100 }, { give: ['banner', 1] }, { flag: 'stall_stars' }, { done: 'academy' }] },
    { text: 'Flower crowns for every visitor.', next: 'a_done_b', fx: [{ friend: ['akari', 10] }, { friend: ['aoi', 10] }, { coins: 120 }, { xp: 100 }, { give: ['banner', 1] }, { flag: 'stall_flowers' }, { done: 'academy' }] }] },
  a_done_a: { who: 'akari', text: 'Star banners it is! Sora will love them. The door to Celestia Realm is open now.' },
  a_done_b: { who: 'akari', text: 'Flower crowns! Aoi will be thrilled. The door to Celestia Realm is open now.' },
  a_after: { who: 'akari', text: 'The festival will be a hit. Celestia Realm awaits through the far door.' },
  i_hi: { who: 'aoi', text: "Oh! I'm Aoi. I like quiet corners and books about flowers. Are you the new helper?", fx: [{ friend: ['aoi', 5] }, { flag: 'ac_aoi' }] },
  i_loop: { who: 'aoi', text: 'Shh... the library cat is sleeping.' },
  o_hi: { who: 'sora', text: "Sora. The courtyard is the best place to nap. ...You're not here to scold me, right?", fx: [{ friend: ['sora', 5] }, { flag: 'ac_sora' }] },
  o_loop: { who: 'sora', text: "Five more minutes of sunshine, then I'll be useful." },
  l_intro: { who: 'luna', text: "You made it to Celestia! I'm Luna. The last door sleeps on the far island, but the sky bridge is asleep too. Gather three sky pearls and I'll teach you its song.", choices: [
    { text: "Let's wake the bridge.", next: 'l_go', fx: [{ quest: ['celestia', 1] }] }, { text: 'Not yet.' }] },
  l_go: { who: 'luna', text: 'Sky pearls shimmer near the cloud edges. Three should do it.', fx: [{ friend: ['luna', 5] }] },
  l_wait: { who: 'luna', text: 'Three sky pearls, remember? They shimmer near the cloud edges.' },
  l_hint: { who: 'luna', text: 'Now the song: dawn, then noon, then dusk. Touch the three pads below in that order.' },
  l_bridge: { who: 'luna', text: 'The bridge is singing! Mizu waits at the Sky Altar. I believe in you.' },
  l_after: { who: 'luna', text: "The doors are in your hands now. Whatever you chose, I'm glad we met." },
  z_wait: { who: 'mizu', text: 'The altar waits for the one who wakes the bridge.' },
  z_final: { who: 'mizu', text: 'You crossed the sky. Five doors, five lands, one choice: keep every door open so the worlds can visit each other, or seal them gently to keep each world safe?', choices: [
    { text: 'Keep every door open.', next: 'z_open', fx: [{ coins: 300 }, { xp: 200 }, { friend: ['mizu', 20] }, { flag: 'ending_open' }, { flag: 'story_complete' }, { done: 'celestia' }] },
    { text: 'Seal them gently, with a promise to reopen.', next: 'z_seal', fx: [{ coins: 300 }, { xp: 200 }, { friend: ['mizu', 20] }, { flag: 'ending_seal' }, { flag: 'story_complete' }, { done: 'celestia' }] }] },
  z_open: { who: 'mizu', text: 'Then the doors will sing across the worlds, and friends will always find each other. Thank you, keeper.' },
  z_seal: { who: 'mizu', text: 'Then the doors will rest, and the worlds will dream safely until you call. Thank you, keeper.' },
  z_after: { who: 'mizu', text: 'The story is complete, but the worlds are yours to wander. Come back any time.' },
};

// Conditional dialogue: pick the starting node from quest stage, friendship milestones and story flags.
export function entry(npc: string, s: State): string {
  const f = s.flags, p = s.quests.portal, st = p?.stage ?? 0, pd = !!p?.done, fq = s.quests.festival, fs = fq?.stage ?? 0, bq = s.quests.bloom, bs = bq?.stage ?? 0;
  const aq = s.quests.astral, as = aq?.stage ?? 0, cq = s.quests.academy, cs = cq?.stage ?? 0, lq = s.quests.celestia, ls = lq?.stage ?? 0;
  const pre = ({ mika: 'm', hana: 'h', nori: 'n', yuzu: 'y', mochi: 'c' } as Record<string, string>)[npc];
  if (pre && pd && (s.friend[npc] ?? 0) >= 15 && !f['ms_' + npc]) return pre + '_ms'; // friendship milestone scene
  if (npc === 'kai') return aq?.done ? 'k_after' : as === 0 ? 'k_intro' : as === 1 ? 'k_wait' : 'k_deliver';
  if (npc === 'hoshi') return !f.hoshi_met ? 's_hi' : f.shard_hoshi ? 's_thanks' : 's_loop';
  if (npc === 'akari') return cq?.done ? 'a_after' : cs === 0 ? 'a_intro' : cs === 1 ? (f.ac_aoi && f.ac_sora ? 'a_ready' : 'a_wait') : cs === 2 ? 'a_game' : 'a_done';
  if (npc === 'aoi') return f.ac_aoi ? 'i_loop' : 'i_hi';
  if (npc === 'sora') return f.ac_sora ? 'o_loop' : 'o_hi';
  if (npc === 'luna') return lq?.done ? 'l_after' : ls === 0 ? 'l_intro' : ls === 1 ? 'l_wait' : ls === 2 ? 'l_hint' : 'l_bridge';
  if (npc === 'mizu') return lq?.done ? 'z_after' : ls >= 3 ? 'z_final' : 'z_wait';
  if (npc === 'yuzu') return bq?.done ? 'y_after' : bs === 0 ? 'y_intro' : bs >= 3 ? 'y_done' : f.garden_gate ? 'y_wait2' : 'y_wait';
  if (npc === 'mochi') return !bs ? 'c_idle' : f.garden_gate || bq?.done ? 'c_after' : f.cat_clue ? 'c_clue' : 'c_clue1';
  if (npc === 'tsubu') return bs >= 3 ? 't_after' : 't_found';
  if (npc === 'mika') return pd ? 'm_after' : st === 0 ? 'm_intro' : st === 1 ? 'm_wait' : st === 2 ? 'm_wait2' : f.curious ? 'm_done_c' : 'm_done';
  if (npc === 'hana') return fq?.done ? (f.fest_nori ? 'h_fin_n' : 'h_fin_p') : fs === 2 ? 'h_fest_give' : fs === 1 ? 'h_fest_wait' : pd ? 'h_fest_intro' : st >= 3 ? 'h_after' : st === 2 ? 'h_deliver' : st === 1 ? 'h_wait' : 'h_idle';
  if (!f.nori_met) return 'n_hi';
  return f.kept_shell && !f.nori_gift ? 'n_gift' : f.fest_nori ? 'n_loop2' : 'n_loop';
}
