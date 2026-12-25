import { useEffect, useMemo, useRef, useState, useCallback, type ReactNode } from 'react';
import Phaser from 'phaser';
import { CoastScene, LOOKS } from './game/CoastScene';
import { BloomScene } from './game/BloomScene';
import { REGION_CFGS, ThemedScene } from './game/ThemedScene';
import { ACH, CHARACTERS, COLLECT, CUTSCENES, ITEMS, QUESTS, RECIPES, REGIONS, SHOP, galleryHint, galleryUnlocked, type Region } from './content';
import { ASSETS, artUrl } from './assets';
import { NODES, entry } from './dialogue';
import { GROW_MS, applyFx, buy, closeCutscene, craft, cycleTod, discover, eatFood, fresh, get, gift, harvestPlot, mutate, place, plantPlot, replace, saveSettings, setPet, setRoom, unplace, useStore, type Effect, type State, checkDailyLogin, claimDailyReward, getDailyReward, rollWeather, WEATHER_EMOJI, checkLoreUnlocks, LORE_ENTRIES, type Weather } from './store';
import { exportSave, getSlot, hasSave, hydrate, importSave, load, save, setSlot, slotInfo } from './save';
import { ctl, emit, on } from './bus';
import { applyVolume, blip, setMusic, startMusic } from './audio';
import { minigames } from './ui/minigames';

function Art({ id, className }: { id: string; className?: string }) {
  const [bad, setBad] = useState(false);
  const a = ASSETS.find(x => x.id === id);
  return bad || !a ? <div className={'art-missing ' + (className ?? '')}>?</div>
    : <img className={className} src={artUrl(a)} alt={a.label} onError={() => setBad(true)} draggable={false} />;
}

function Overlay({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return <div className="overlay" role="dialog" aria-label={title}><div className="panel"><header><h2>{title}</h2><button onClick={onClose}>Close</button></header>{children}</div></div>;
}

function Collection() {
  const s = useStore(); const [q, setQ] = useState(''); const [f, setF] = useState('all');
  const list = CHARACTERS.filter(c => {
    const d = s.found.includes(c.id);
    return (f === 'all' || (f === 'found') === d) && (!q || (d && c.name.toLowerCase().includes(q.toLowerCase())));
  });
  return <>
    <p>{s.found.length}/{CHARACTERS.length} discovered. Meet characters across the five regions to unlock their cards.</p>
    <div className="tools">
      <input placeholder="Search discovered…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search characters" />
      <select value={f} onChange={e => setF(e.target.value)} aria-label="Filter"><option value="all">All</option><option value="found">Discovered</option><option value="locked">Locked</option></select>
    </div>
    <div className="grid">{list.map(c => {
      const d = s.found.includes(c.id);
      return <article key={c.id} className={'card' + (d ? '' : ' locked')}>
        <Art id={c.art} /><h3>{d ? c.name : '???'}</h3>
        <span className="tag">{c.rarity} · {REGIONS[c.home].name}</span>
        <p>{d ? c.desc : c.how}</p>
        {d && <p className="tag">Friendship {s.friend[c.id] ?? 0}/100 · Likes: {c.likes.join(', ')}</p>}
      </article>;
    })}</div>
  </>;
}

function Atlas() {
  const s = useStore(); const d = (x: string) => !!s.quests[x]?.done;
  const open: Record<string, boolean> = { sakura: true, bloomvale: d('portal'), astral: d('bloom'), academy: d('astral'), celestia: d('academy') };
  return <div className="grid">{Object.entries(REGIONS).map(([id, r]) =>
    <article key={id} className={'card' + (open[id] ? '' : ' locked')}><h3>{r.name}</h3><span className="tag">{open[id] ? 'Playable' : 'Locked · ' + r.unlock}</span><p>{r.blurb}</p></article>)}</div>;
}

function Inventory() {
  const s = useStore();
  const rows = Object.entries(s.inv).filter(([, n]) => n > 0);
  return <>
    <p>Coins: {s.coins}</p>
    {rows.length === 0 ? <p>Your bag is empty. Things wash up and glimmer all over the world.</p>
      : <ul>{rows.map(([id, n]) => <li key={id}>
          <strong>{ITEMS[id]?.name ?? id}</strong> ×{n} <span className="tag">{ITEMS[id]?.cat}</span>
          {ITEMS[id]?.cat === 'Food' && <button style={{ marginLeft: '0.6rem', padding: '0.3em 0.8em', fontSize: '0.8rem' }} onClick={() => eatFood(id)}>Eat / Drink</button>}
          <br />{ITEMS[id]?.desc}
        </li>)}</ul>}
    <h3>Companion Pet</h3>
    <div className="tools">
      <button className={s.pet === 'cat' ? 'on' : ''} onClick={() => setPet('cat')}>🐱 Tsubu the Kitten</button>
      <button className={s.pet === 'pebble' ? 'on' : ''} onClick={() => setPet('pebble')}>🪨 Pebble</button>
      <button className={s.pet === 'none' ? 'on' : ''} onClick={() => setPet('none')}>None</button>
    </div>
    <h3>Crafting &amp; Cooking</h3>
    {RECIPES.map(r => <div className="tools" key={r.id}>
      <button disabled={Object.entries(r.needs).some(([k, n]) => (s.inv[k] ?? 0) < n)} onClick={() => craft(r)}>Craft {r.name}</button>
      <small>{Object.entries(r.needs).map(([k, n]) => `${ITEMS[k]?.name ?? k} ×${n}`).join(', ')}</small>
    </div>)}
  </>;
}

const WALLS = ['#f6e1c8', '#d9ecf6', '#e6dcf6', '#dff3df'];
const ROOMS = ['Cozy Room', 'Garden Room', 'Loft'];
function Home() {
  const s = useStore(); const [sel, setSel] = useState(''); const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, []);
  const room = s.room ?? 0, now = Date.now();
  return <>
    <p>Coins: {s.coins}. Pick a decoration, then click a cell to place it. Click a placed item to pick it up.</p>
    <div className="tools">Room: {ROOMS.map((r, i) => <button key={r} className={i === room ? 'on' : ''} onClick={() => setRoom(i)}>{r}</button>)}</div>
    <div className="tools">{SHOP.map(i => <button key={i.id} disabled={s.coins < i.cost} onClick={() => buy(i.id, i.cost)}>Buy {ITEMS[i.id].name} ({i.cost})</button>)}</div>
    <div className="tools">{Object.entries(s.inv).filter(([id, q]) => q > 0 && ITEMS[id]?.cat === 'Decorations').map(([id, q]) =>
      <button key={id} className={sel === id ? 'on' : ''} onClick={() => setSel(id)}>{ITEMS[id].name} ×{q}</button>)}</div>
    <div className="room" style={{ background: WALLS[s.wall] }}>{Array.from({ length: 40 }, (_, i) => {
      const x = i % 8, y = Math.floor(i / 8), h = s.house.find(a => a.x === x && a.y === y && (a.room ?? 0) === room);
      return <button key={i} className="cell" title={h ? ITEMS[h.id].name : 'Empty'} style={h ? { background: ITEMS[h.id].color } : undefined}
        onClick={() => { if (h) unplace(x, y); else if (sel) place(sel, x, y); }}>{h ? ITEMS[h.id].name.slice(0, 2) : ''}</button>;
    })}</div>
    <div className="tools">Wall: {WALLS.map((c, i) => <button key={c} style={{ background: c }} onClick={() => mutate(d => { d.wall = i; })}>{i === s.wall ? '✓' : '·'}</button>)}
      {' '}Outfit: {LOOKS.map((l, i) => <button key={i} style={{ background: l.outfit, color: '#222' }} onClick={() => mutate(d => { d.look = i; })}>{i === (s.look ?? 0) ? '✓' : '·'}</button>)}</div>
    <small>Outfit shows the next time the map loads.</small>
    <h3>Home Jukebox</h3>
    <div className="tools">
      {Object.entries(REGIONS).map(([k, r]) => (
        <button key={k} onClick={() => { setMusic(k); emit('toast', `Now playing: ${r.name}`); }}>🎵 {r.name}</button>
      ))}
    </div>
    <h3>Rest &amp; Advance Time</h3>
    <div className="tools">
      <button onClick={() => { cycleTod(); emit('toast', 'Rested in room. Time of day advanced.'); }}>🛏️ Sleep in Bed (Advance Time)</button>
    </div>
    <h3>Garden</h3>
    <div className="tools">{s.garden.map((t, i) => { const left = t ? Math.max(0, Math.ceil((GROW_MS - (now - t)) / 1000)) : 0;
      return t ? <button key={i} disabled={left > 0} onClick={() => harvestPlot(i)}>{left > 0 ? `Growing… ${left}s` : 'Harvest'}</button>
        : <button key={i} disabled={(s.inv.blossom ?? 0) < 1} onClick={() => plantPlot(i)}>Plant blossom</button>; })}</div>
    <small>Plant a blossom; it grows in 60 seconds and harvests as 2 blossoms.</small>
    <h3>Collection shelf</h3>
    <div className="shelf">{CHARACTERS.filter(c => s.found.includes(c.id)).map(c => <Art key={c.id} id={c.art} />)}</div>
  </>;
}

function Gallery() {
  const s = useStore(); const [view, setView] = useState('');
  return <><p>{ASSETS.filter(a => galleryUnlocked(a, s)).length}/{ASSETS.length} illustrations unlocked. Click one to view it large.</p>
    <div className="grid">{ASSETS.map(a => { const u = galleryUnlocked(a, s); return <article key={a.id} className={'card' + (u ? '' : ' locked')}>
      {u ? <button className="thumb" onClick={() => setView(a.id)} aria-label={`View ${a.label}`}><Art id={a.id} /></button> : <Art id={a.id} />}
      <h3>{u ? a.label : '???'}</h3><p className="tag">{u ? a.use : galleryHint(a.category)}</p></article>; })}</div>
    {view && <div className="lightbox" onClick={() => setView('')} role="dialog" aria-label="Illustration"><Art id={view} /></div>}</>;
}

function Credits() {
  return <><p><b>ANIMEVERSE</b> is a single-player browser adventure built with TypeScript, Vite, React and Phaser 3. No accounts, servers or paid services.</p>
    <p><b>Illustrations:</b> supplied by the project owner and listed in the asset manifest. Characters, names and story are original; artwork showing recognizable third-party characters was left out.</p>
    <p><b>Music and sound:</b> generated live in your browser with the Web Audio API. Rhythm Stage analyzes your own audio files locally and never uploads them.</p>
    <p><b>Open-source libraries:</b> Phaser, React and Vite (all MIT licensed).</p></>;
}

function Achievements() {
  const s = useStore();
  return <><p>{s.ach.length}/{ACH.length} unlocked. Each gives 20 coins.</p>
    <div className="grid">{ACH.map(a => { const d = s.ach.includes(a.id); return <article key={a.id} className={'card' + (d ? '' : ' locked')}><h3>{d ? a.name : '???'}</h3><p>{a.desc}</p></article>; })}</div></>;
}

function Minigames() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const n = minigames() as HTMLElement; ref.current!.append(n); return () => n.remove(); }, []);
  return <div ref={ref} />;
}

/* ===== DAILY LOGIN REWARDS MODAL ===== */
function DailyRewardModal({ onClose }: { onClose: () => void }) {
  const [claimed, setClaimed] = useState(false);
  const [sparkle, setSparkle] = useState(false);
  const reward = getDailyReward();
  const s = useStore();
  const streak = s.daily?.streak ?? 0;
  const handleClaim = () => {
    claimDailyReward();
    setClaimed(true);
    setSparkle(true);
    blip(900);
    setTimeout(() => setSparkle(false), 1200);
  };
  return <div className="daily-modal" role="dialog" aria-label="Daily Reward">
    <div className={`daily-card${sparkle ? ' sparkle' : ''}`}>
      <div className="daily-header">
        <span className="daily-icon">🎁</span>
        <h2>Daily Login Reward</h2>
        <small>Day {streak + (claimed ? 0 : 1)} Streak</small>
      </div>
      <div className="daily-streak">
        {[1,2,3,4,5,6,7].map(d => <div key={d} className={`streak-dot${d <= streak ? ' filled' : ''}${d === streak + 1 && !claimed ? ' current' : ''}`}>{d}</div>)}
      </div>
      <div className="daily-reward-preview">
        <p className="daily-label">Today's reward:</p>
        <p className="daily-value">{reward.label}</p>
      </div>
      {!claimed
        ? <button className="daily-claim-btn" onClick={handleClaim}>✨ Claim Reward</button>
        : <button className="daily-claimed-btn" onClick={onClose}>🎉 Claimed! Continue</button>}
    </div>
  </div>;
}

/* ===== STATISTICS DASHBOARD ===== */
function Statistics() {
  const s = useStore();
  const st = s.stats ?? { steps: 0, playtime: 0, itemsCrafted: 0, giftsGiven: 0, dialoguesRead: 0, minigamesPlayed: 0, enemiesDefeated: 0, questsCompleted: 0, loginStreak: 0 };
  const questsDone = Object.values(s.quests).filter(q => q.done).length;
  const totalFriendship = Object.values(s.friend).reduce((a, v) => a + v, 0);
  const maxFriend = Object.entries(s.friend).sort((a, b) => b[1] - a[1])[0];
  const bestFriendChar = maxFriend ? CHARACTERS.find(c => c.id === maxFriend[0]) : null;
  const medals = (id: string, score: number) => score >= 100 ? '🥇' : score >= 60 ? '🥈' : score > 0 ? '🥉' : '—';
  return <>
    <div className="stats-grid">
      <div className="stat-card"><span className="stat-icon">📊</span><div><b>Level {s.level}</b><small>{s.xp}/{s.level * 100} XP</small></div></div>
      <div className="stat-card"><span className="stat-icon">🪙</span><div><b>{s.coins} Coins</b><small>Total earned</small></div></div>
      <div className="stat-card"><span className="stat-icon">📜</span><div><b>{questsDone} Quests</b><small>of {Object.keys(QUESTS).length} completed</small></div></div>
      <div className="stat-card"><span className="stat-icon">👥</span><div><b>{s.found.length}/{CHARACTERS.length}</b><small>Characters found</small></div></div>
      <div className="stat-card"><span className="stat-icon">💝</span><div><b>{totalFriendship}</b><small>Total friendship</small></div></div>
      <div className="stat-card"><span className="stat-icon">🎮</span><div><b>{st.minigamesPlayed}</b><small>Mini-games played</small></div></div>
      <div className="stat-card"><span className="stat-icon">🔨</span><div><b>{st.itemsCrafted}</b><small>Items crafted</small></div></div>
      <div className="stat-card"><span className="stat-icon">🎁</span><div><b>{st.giftsGiven}</b><small>Gifts given</small></div></div>
      <div className="stat-card"><span className="stat-icon">🏡</span><div><b>{s.house.length}</b><small>Decorations placed</small></div></div>
      <div className="stat-card"><span className="stat-icon">🔥</span><div><b>{st.loginStreak}</b><small>Best login streak</small></div></div>
    </div>
    {bestFriendChar && <p className="stat-best">💖 Best friend: <strong>{bestFriendChar.name}</strong> ({maxFriend![1]}/100)</p>}
    <h3>🏆 Mini-game Records</h3>
    <div className="stats-grid">
      {Object.entries({ memory: 'Memory Match', fish: 'Pier Fishing', dig: 'Treasure Dig', hop: 'Cloud Hop', rhythm: 'Rhythm Stage', arena: 'Starlight Spire' }).map(([id, name]) =>
        <div className="stat-card record" key={id}>
          <span className="medal">{medals(id, s.records[id] ?? 0)}</span>
          <div><b>{name}</b><small>Best: {s.records[id] ?? 0}</small></div>
        </div>
      )}
    </div>
    <h3>🌍 Regions Visited</h3>
    <div className="stats-grid">
      {Object.entries(REGIONS).map(([id, r]) => {
        const visited = id === 'sakura' || !!s.flags['v_' + (id === 'sakura' ? '' : id.replace('vale', ''))];
        return <div className={`stat-card region-stat${visited ? ' visited' : ''}`} key={id}>
          <span>{visited ? '✅' : '🔒'}</span><div><b>{r.name}</b><small>{visited ? 'Visited' : 'Locked'}</small></div>
        </div>;
      })}
    </div>
  </>;
}

/* ===== QUEST JOURNAL ===== */
function QuestJournal() {
  const s = useStore();
  return <>
    <p>{Object.values(s.quests).filter(q => q.done).length}/{Object.keys(QUESTS).length} quests completed.</p>
    <div className="quest-journal">
      {Object.entries(QUESTS).map(([id, q]) => {
        const st = s.quests[id];
        const done = !!st?.done;
        const active = !!st && !st.done;
        return <article key={id} className={`quest-entry${done ? ' done' : active ? ' active' : ' locked'}`}>
          <div className="quest-status">{done ? '✅' : active ? '🔶' : '🔒'}</div>
          <div className="quest-info">
            <h3>{done || active ? q.title : '???'}</h3>
            {(done || active) && <div className="quest-steps">
              {q.steps.filter((_s, i) => i > 0).map((step, i) => {
                const completed = done || (st && st.stage > i + 1);
                const current = active && st?.stage === i + 1;
                return <div key={i} className={`quest-step${completed ? ' completed' : current ? ' current' : ''}`}>
                  <span>{completed ? '✓' : current ? '▸' : '○'}</span> {step}
                </div>;
              })}
            </div>}
            {done && <small className="quest-complete-tag">🏆 Completed</small>}
          </div>
        </article>;
      })}
    </div>
  </>;
}

/* ===== LORE CODEX ===== */
function LoreCodex() {
  const s = useStore();
  const [view, setView] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const lore = s.lore ?? [];
  const entries = LORE_ENTRIES.filter(e => filter === 'all' || e.region === filter);
  const viewing = view ? LORE_ENTRIES.find(e => e.id === view) : null;
  return <>
    <p>📜 {lore.length}/{LORE_ENTRIES.length} entries unlocked. Explore the world to discover its secrets.</p>
    <div className="tools">
      {['all', 'sakura', 'bloomvale', 'astral', 'academy', 'celestia'].map(f =>
        <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
          {f === 'all' ? 'All' : REGIONS[f as Region]?.name ?? f}
        </button>
      )}
    </div>
    <div className="lore-grid">
      {entries.map(e => {
        const unlocked = lore.includes(e.id);
        return <article key={e.id} className={`lore-card${unlocked ? '' : ' locked'}`} onClick={() => unlocked && setView(e.id)}>
          <div className="lore-region-tag">{e.region === 'all' ? '🌍 World' : REGIONS[e.region as Region]?.name ?? e.region}</div>
          <h3>{unlocked ? e.title : '???'}</h3>
          {unlocked && <p className="lore-preview">{e.text.slice(0, 80)}…</p>}
        </article>;
      })}
    </div>
    {viewing && <div className="lore-detail" onClick={() => setView(null)}>
      <div className="lore-detail-card">
        <small className="lore-region-tag">{viewing.region === 'all' ? '🌍 World' : REGIONS[viewing.region as Region]?.name}</small>
        <h2>{viewing.title}</h2>
        <p>{viewing.text}</p>
        <button onClick={() => setView(null)}>Close</button>
      </div>
    </div>}
  </>;
}

/* ===== INTERACTIVE WORLD MAP ===== */
function InteractiveMap() {
  const s = useStore();
  const d = (x: string) => !!s.quests[x]?.done;
  const open: Record<string, boolean> = { sakura: true, bloomvale: d('portal'), astral: d('bloom'), academy: d('astral'), celestia: d('academy') };
  const positions: Record<string, { x: number; y: number }> = {
    sakura: { x: 15, y: 70 }, bloomvale: { x: 32, y: 40 },
    astral: { x: 52, y: 65 }, academy: { x: 70, y: 35 },
    celestia: { x: 88, y: 55 },
  };
  const connections = [['sakura','bloomvale'],['bloomvale','astral'],['astral','academy'],['academy','celestia']];
  return <div className="world-map">
    <svg className="map-connections" viewBox="0 0 100 100" preserveAspectRatio="none">
      {connections.map(([a, b]) => {
        const pa = positions[a], pb = positions[b];
        const unlocked = open[a] && open[b];
        return <line key={a+b} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
          className={`map-path${unlocked ? ' active' : ''}`} />;
      })}
    </svg>
    {Object.entries(REGIONS).map(([id, r]) => {
      const pos = positions[id];
      const isOpen = open[id];
      const isCurrent = s.region === ({ sakura: 'coast', bloomvale: 'bloom', astral: 'astral', academy: 'academy', celestia: 'celestia' } as Record<string, string>)[id];
      return <div key={id} className={`map-node${isOpen ? ' open' : ' locked'}${isCurrent ? ' current' : ''}`}
        style={{ left: `${pos.x}%`, top: `${pos.y}%` }}>
        <div className="map-node-inner">
          <span className="map-icon">{isOpen ? ({'sakura':'🌸','bloomvale':'🌷','astral':'⭐','academy':'🏫','celestia':'☁️'} as Record<string,string>)[id] : '🔒'}</span>
        </div>
        <span className="map-label">{isOpen ? r.name : '???'}</span>
        {isCurrent && <span className="map-you">📍 You</span>}
      </div>;
    })}
  </div>;
}

/* ===== TITLE SCREEN PARTICLES ===== */
function TitleParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const ctx = cv.getContext('2d')!;
    let w = cv.width = cv.parentElement!.clientWidth;
    let h = cv.height = cv.parentElement!.clientHeight;
    const resize = () => { w = cv.width = cv.parentElement!.clientWidth; h = cv.height = cv.parentElement!.clientHeight; };
    window.addEventListener('resize', resize);
    interface Petal { x: number; y: number; s: number; r: number; vx: number; vy: number; vr: number; o: number; hue: number }
    const petals: Petal[] = Array.from({ length: 35 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      s: 3 + Math.random() * 6, r: Math.random() * Math.PI * 2,
      vx: -0.3 - Math.random() * 0.8, vy: 0.3 + Math.random() * 0.6,
      vr: (Math.random() - 0.5) * 0.03, o: 0.3 + Math.random() * 0.5,
      hue: 330 + Math.random() * 40
    }));
    interface Star { x: number; y: number; s: number; o: number; p: number; sp: number }
    const stars: Star[] = Array.from({ length: 40 }, () => ({
      x: Math.random() * w, y: Math.random() * h * 0.6,
      s: 1 + Math.random() * 2, o: 0.2 + Math.random() * 0.6,
      p: Math.random() * Math.PI * 2, sp: 0.01 + Math.random() * 0.02
    }));
    let raf: number;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      // Stars
      for (const st of stars) {
        st.p += st.sp;
        const a = st.o * (0.5 + 0.5 * Math.sin(st.p));
        ctx.fillStyle = `rgba(255,255,240,${a})`;
        ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, Math.PI * 2); ctx.fill();
      }
      // Petals
      for (const p of petals) {
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = `hsla(${p.hue},80%,75%,${p.o})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.s, p.s * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={canvasRef} className="title-particles" />;
}

function Settings() {
  const s = useStore(); const [msg, setMsg] = useState('');
  const set = (p: Partial<typeof s.settings>) => { mutate(d => { Object.assign(d.settings, p); }); saveSettings(get().settings); applyVolume(); };
  return <>
    <label>Music <input type="range" min={0} max={1} step={0.05} value={s.settings.music} onChange={e => set({ music: +e.target.value })} /></label><br />
    <label>Effects <input type="range" min={0} max={1} step={0.05} value={s.settings.sfx} onChange={e => set({ sfx: +e.target.value })} /></label><br />
    <label><input type="checkbox" checked={s.settings.mute} onChange={e => set({ mute: e.target.checked })} /> Mute all</label><br />
    <label><input type="checkbox" checked={s.settings.reduced} onChange={e => set({ reduced: e.target.checked })} /> Reduced motion (applies on next map load)</label><br />
    <label><input type="checkbox" checked={s.settings.fx} onChange={e => set({ fx: e.target.checked })} /> Glow, vignette and light rays (applies on next map load)</label>
    <h3>Save data</h3>
    <p>Saves live in this browser (localStorage, mirrored to IndexedDB). Export a file to move or back up your progress.</p>
    <div className="choices">
      <button onClick={() => exportSave(get())}>Export save</button>
      <label className="filebtn">Import save<input type="file" accept="application/json" hidden onChange={async e => { const f = e.target.files?.[0]; setMsg(f ? ((await importSave(f)) ? 'Imported. Press Continue on the title screen.' : 'That file is not a valid ANIMEVERSE save.') : ''); }} /></label>
    </div>
    <p role="status">{msg}</p>
  </>;
}

function Dialogue({ start, onEnd }: { start: string; onEnd: () => void }) {
  const s = useStore(); const [cur, setCur] = useState(start); const [k, setK] = useState(0); const [giftMode, setGiftMode] = useState(false);
  const n = NODES[cur]; const who = CHARACTERS.find(c => c.id === n.who); const done = k >= n.text.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setK(get().settings.reduced ? n.text.length : k + 1), 24);
    return () => clearTimeout(t);
  }, [k, cur, done, n.text.length]);
  const go = (next?: string, fx?: Effect[]) => {
    applyFx(fx); blip(600); setGiftMode(false);
    if (!next) return onEnd();
    applyFx(NODES[next].fx); setCur(next); setK(0);
  };
  const advance = () => { if (!done) setK(n.text.length); else if (!n.choices) go(n.next); };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === ' ' || e.key === 'Enter') { if (!n.choices || !done) { e.preventDefault(); advance(); } }
      const c = n.choices?.[Number(e.key) - 1]; if (done && c) go(c.next, c.fx);
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  const gifts = who ? Object.entries(s.inv).filter(([id, q]) => q > 0 && ITEMS[id]?.gift && !s.flags[`gift_${who.id}_${id}`]) : [];
  const stop = (f: () => void) => (e: { stopPropagation: () => void }) => { e.stopPropagation(); f(); };
  return <div className="dialogue" onClick={advance}>
    {who && <Art id={who.art} />}
    <div><h3>{who?.name ?? n.who}</h3><p>{n.text.slice(0, k)}</p>
      {done && (giftMode
        ? <div className="choices">{gifts.map(([id]) => <button key={id} onClick={stop(() => { gift(who!.id, id); setGiftMode(false); })}>Give {ITEMS[id].name}</button>)}<button onClick={stop(() => setGiftMode(false))}>Back</button></div>
        : <div className="choices">
          {n.choices ? n.choices.map((c, i) => <button key={i} onClick={stop(() => go(c.next, c.fx))}>{i + 1}. {c.text}</button>)
            : <button onClick={stop(() => go(n.next))}>{n.next ? 'Next ▸' : 'Close'}</button>}
          {gifts.length > 0 && <button onClick={stop(() => setGiftMode(true))}>Give a gift</button>}
        </div>)}
    </div>
  </div>;
}

function Pad() {
  const set = (x: number, y: number) => { ctl.touch = { x, y }; };
  const b = (l: string, x: number, y: number, col: number, row: number) =>
    <button aria-label={l} style={{ gridColumn: col, gridRow: row }} onPointerDown={() => set(x, y)} onPointerUp={() => set(0, 0)} onPointerLeave={() => set(0, 0)} onPointerCancel={() => set(0, 0)}>{l}</button>;
  return <><div className="pad">{b('▲', 0, -1, 2, 1)}{b('◀', -1, 0, 1, 2)}{b('▶', 1, 0, 3, 2)}{b('▼', 0, 1, 2, 3)}</div>
    <button className="act" onClick={() => { ctl.act = true; }}>Talk</button></>;
}

type Panel = 'collection' | 'inventory' | 'atlas' | 'settings' | 'home' | 'ach' | 'games' | 'gallery' | 'credits' | 'stats' | 'journal' | 'lore' | 'worldmap' | null;
const PANELS: Record<Exclude<Panel, null>, [string, () => ReactNode]> = {
  collection: ['Character Collection', () => <Collection />], inventory: ['Inventory', () => <Inventory />], atlas: ['World Atlas', () => <Atlas />],
  settings: ['Settings', () => <Settings />], home: ['Home', () => <Home />], ach: ['Achievements', () => <Achievements />], games: ['Mini-games', () => <Minigames />],
  gallery: ['Gallery', () => <Gallery />], credits: ['Credits', () => <Credits />],
  stats: ['Player Statistics', () => <Statistics />],
  journal: ['Quest Journal', () => <QuestJournal />],
  lore: ['Lore Codex', () => <LoreCodex />],
  worldmap: ['World Map', () => <InteractiveMap />],
};
const COVER: Record<string, string> = { coast: 'scene-beach-pair2', bloom: 'scene-garden-handshake', astral: 'portrait-astral-boy', academy: 'scene-classroom-pair', celestia: 'portrait-teal-girl' };
const RK: Record<string, Region> = { coast: 'sakura', bloom: 'bloomvale', astral: 'astral', academy: 'academy', celestia: 'celestia' };

function track(s: State): string {
  const q = s.quests, d = (x: string) => !!q[x]?.done;
  const k = Object.keys(QUESTS).find(x => q[x] && !q[x].done);
  if (k) {
    const st = q[k].stage, cc = Object.entries(COLLECT).find(([, [qq]]) => qq === k && st === 1);
    return `${QUESTS[k].title} · ${QUESTS[k].steps[st]}${cc ? ` (${Math.min(cc[1][1], s.inv[cc[0]] ?? 0)}/${cc[1][1]})` : ''}`;
  }
  return !d('portal') ? 'Talk to Mika in the town square' : !d('bloom') ? 'Enter the Door of Light at the end of the pier' : !d('astral') ? 'Find the east door in Bloomvale Garden'
    : !d('academy') ? 'Find the east door in the Astral Frontier' : !d('celestia') ? 'Find the east door in Hoshimi Academy' : 'The story is complete. Explore, craft, decorate and play!';
}

function Play({ exit }: { exit: () => void }) {
  const ref = useRef<HTMLDivElement>(null); const gameRef = useRef<Phaser.Game | null>(null); const s = useStore();
  const [prompt, setPrompt] = useState(''); const [node, setNode] = useState<string | null>(null);
  const [paused, setPaused] = useState(false); const [toast, setToast] = useState(''); const [panel, setPanel] = useState<Panel>(null);
  const [chapter, setChapter] = useState(''); const [photo, setPhoto] = useState(false); const [zoom, setZoom] = useState(1);
  const [help, setHelp] = useState(() => { try { return !localStorage.getItem('animeverse.seen'); } catch { return false; } });
  const [dailyShow, setDailyShow] = useState(false);
  const dailyChecked = useRef(false);
  const first = useRef(true), dirty = useRef(false), z0 = useRef(1);
  const camOf = () => gameRef.current?.scene.getScenes(true)[0]?.cameras.main;

  useEffect(() => {
    const scenes = [new CoastScene(), new BloomScene(), ...REGION_CFGS.map(c => new ThemedScene(c))]
      .sort((a, b) => Number(b.sys.settings.key === get().region) - Number(a.sys.settings.key === get().region));
    const game = new Phaser.Game({ type: Phaser.AUTO, parent: ref.current!, backgroundColor: '#bfe8f5', physics: { default: 'arcade', arcade: { debug: false } }, scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' }, scene: scenes });
    gameRef.current = game;
    let t = 0, ct = 0;
    const offs = [
      on('prompt', (p: string) => setPrompt(p)),
      on('talk', (id: string) => { discover(id); const n = entry(id, get()); applyFx(NODES[n].fx); setNode(n); }),
      on('toast', (m: string) => { setToast(m); clearTimeout(t); t = window.setTimeout(() => setToast(''), 2600); }),
      on('region', (k: string) => { setChapter(k); clearTimeout(ct); ct = window.setTimeout(() => setChapter(''), 2600); }),
      on('menu', () => { setPaused(p => !p); }),
    ];
    return () => { offs.forEach(f => f()); clearTimeout(t); clearTimeout(ct); ctl.locked = false; ctl.touch = { x: 0, y: 0 }; game.destroy(true); };
  }, []);
  useEffect(() => { ctl.locked = !!(panel || paused || help || node || photo || dailyShow); }, [panel, paused, help, node, photo, dailyShow]);
  useEffect(() => { if (first.current) { first.current = false; return; } dirty.current = true; save(s); }, [s]); // autosave
  // Check daily login on first render
  useEffect(() => {
    if (!dailyChecked.current) {
      dailyChecked.current = true;
      if (checkDailyLogin() === 'new') setDailyShow(true);
      checkLoreUnlocks();
      rollWeather();
    }
  }, []);
  const enterPhoto = () => { const c = camOf(); z0.current = c?.zoom ?? 1; setZoom(z0.current); setPhoto(true); };
  const exitPhoto = () => { camOf()?.setZoom(z0.current); setPhoto(false); };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (photo) exitPhoto(); else if (!panel && !help && !node && !paused) setPaused(true);
    };
    const unload = () => { if (dirty.current) save(get()); };
    window.addEventListener('keydown', h); window.addEventListener('pagehide', unload);
    return () => { window.removeEventListener('keydown', h); window.removeEventListener('pagehide', unload); };
  }, [panel, help, node, paused, photo]);
  const closeHelp = () => { try { localStorage.setItem('animeverse.seen', '1'); } catch { /* ignore */ } setHelp(false); };

  return <div className={photo ? 'photo' : undefined}>
    <div id="game" ref={ref} />
    <div className="hud">
      <div className="stat">
        <b>Lv {s.level}</b>
        <span className="bar" aria-label="Experience"><i style={{ width: `${(s.xp / (s.level * 100)) * 100}%` }} /></span>
        <span>🪙 {s.coins}</span>
        <button className="tod-btn" title="Click to cycle Time of Day" onClick={cycleTod}>
          {s.tod === 'dawn' ? '🌅 Dawn' : s.tod === 'sunset' ? '🌇 Sunset' : s.tod === 'night' ? '🌌 Night' : '☀️ Day'}
        </button>
      </div>
      <div className="hud-right">
        {s.buffs?.speed && Date.now() < s.buffs.speed && <span className="buff-tag">⚡ Speed</span>}
        {s.buffs?.xp_boost && Date.now() < s.buffs.xp_boost && <span className="buff-tag">✨ 2x XP</span>}
        {s.buffs?.atk_boost && Date.now() < s.buffs.atk_boost && <span className="buff-tag">⚔️ Atk</span>}
        <span className="weather-tag" title={`Weather: ${s.weather ?? 'sunny'}`}>{WEATHER_EMOJI[s.weather ?? 'sunny']}</span>
        <div className="radar">📍 {REGIONS[RK[s.region]]?.name ?? s.region}</div>
        <div className="hudbtns"><button onClick={() => setPanel('inventory')}>Bag</button><button onClick={() => setPaused(true)}>Menu</button></div>
      </div>
      <div className="quest"><b>Quest</b> · {track(s)}</div>
    </div>
    {prompt && !node && <div className="prompt">{prompt}</div>}
    {toast && <div className="toast" role="status">{toast}</div>}
    {chapter && COVER[chapter] && <div className="chapter" key={chapter}><Art id={COVER[chapter]} /><div><small>Now entering</small><h2>{REGIONS[RK[chapter]].name}</h2></div></div>}
    {s.cutscene && CUTSCENES[s.cutscene] && (
      <div className="cutscene-modal" role="dialog" aria-label="Story Milestone">
        <div className="cutscene-card">
          <Art id={CUTSCENES[s.cutscene].art} className="cutscene-cg" />
          <div className="cutscene-content">
            <small className="cutscene-sub">{CUTSCENES[s.cutscene].subtitle}</small>
            <h2>{CUTSCENES[s.cutscene].title}</h2>
            <p>{CUTSCENES[s.cutscene].text}</p>
            <button className="cutscene-btn" onClick={closeCutscene}>Continue Story ▸</button>
          </div>
        </div>
      </div>
    )}
    {!node && !paused && !panel && !help && !photo && !dailyShow && <Pad />}
    {node && <Dialogue start={node} onEnd={() => setNode(null)} />}
    {photo && <div className="photobar"><label>Zoom <input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={e => { const v = +e.target.value; setZoom(v); camOf()?.setZoom(v); }} /></label><button onClick={exitPhoto}>Exit photo mode</button></div>}
    {help && <Overlay title="Welcome to ANIMEVERSE" onClose={closeHelp}>
      <p><b>Move:</b> WASD or arrow keys (touch pad on phones)<br /><b>Talk / use:</b> E (Talk button on touch)<br /><b>Pause:</b> Esc or the Menu button<br />Walk over glowing items to collect them. Doors of light lead to new regions. Progress autosaves in the selected slot.</p>
      <button onClick={closeHelp}>Start exploring</button></Overlay>}
    {paused && !panel && <Overlay title="Paused" onClose={() => setPaused(false)}>
      <div className="menu inline">
        <button onClick={() => setPaused(false)}>Resume</button>
        <button onClick={() => emit('toast', save(get()) ? 'Game saved' : 'Save failed')}>Save now</button>
        {([['games', '🎮 Mini-games'], ['home', '🏡 Home'], ['ach', '🏆 Achievements'], ['stats', '📊 Statistics'], ['journal', '📜 Quest Journal'], ['lore', '📖 Lore Codex'], ['worldmap', '🗺️ World Map'], ['collection', '👥 Characters'], ['gallery', '🖼️ Gallery'], ['atlas', '🌍 Atlas'], ['settings', '⚙️ Settings']] as [Exclude<Panel, null>, string][]).map(([p, l]) =>
          <button key={p} onClick={() => { setPaused(false); setPanel(p); }}>{l}</button>)}
        <button onClick={() => { setPaused(false); enterPhoto(); }}>📸 Photo mode</button>
        <button onClick={() => { save(get()); exit(); }}>Save &amp; quit to title</button>
      </div></Overlay>}
    {panel && <Overlay title={PANELS[panel][0]} onClose={() => setPanel(null)}>{PANELS[panel][1]()}</Overlay>}
    {dailyShow && <DailyRewardModal onClose={() => setDailyShow(false)} />}
  </div>;
}

export default function App() {
  const [playing, setPlaying] = useState(false); const [panel, setPanel] = useState<Panel>(null); const [msg, setMsg] = useState('');
  const [ready, setReady] = useState(false); const [slot, setSlotState] = useState(getSlot()); const [armed, setArmed] = useState(false);
  const reduced = useStore().settings.reduced;
  const bg = useMemo(() => (Math.random() < 0.5 ? 'scene-beach-pair' : 'scene-beach-pair2'), []);
  useEffect(() => { document.documentElement.dataset.reduced = String(reduced); }, [reduced]);
  useEffect(() => { void hydrate().finally(() => setReady(true)); }, []);
  const canContinue = useMemo(() => hasSave(), [playing, panel, slot, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const start = (isNew: boolean) => {
    if (isNew) replace(fresh());
    else { const l = load(); if (!l) { setMsg('Your save could not be read.'); return; } replace(l); }
    startMusic(); setPlaying(true);
  };
  if (playing) return <Play exit={() => setPlaying(false)} />;
  return <main className="title">
    <Art id={bg} className="title-bg" />
    <TitleParticles />
    <div className="menu">
      <h1>ANIMEVERSE</h1><p>Five lands. One mysterious door.</p>
      <div className="tools slots">{[1, 2, 3].map(n => { const i = slotInfo(n); return <button key={n} className={n === slot ? 'on' : ''} aria-label={`Save slot ${n}`} onClick={() => { setSlot(n); setSlotState(n); setArmed(false); }}>Slot {n}{i ? ` · Lv ${i.level}` : ' · empty'}</button>; })}</div>
      <button onClick={() => { if (canContinue && !armed) { setArmed(true); return; } start(true); }}>{armed ? 'Click again: new game replaces this slot on first progress' : 'New Game'}</button>
      <button disabled={!canContinue} onClick={() => start(false)}>Continue</button>
      <button onClick={() => setPanel('collection')}>Character Collection</button>
      <button onClick={() => setPanel('atlas')}>World Atlas</button>
      <button onClick={() => setPanel('settings')}>Settings</button>
      <button onClick={() => setPanel('gallery')}>Gallery</button>
      <button onClick={() => setPanel('credits')}>Credits</button>
      <small role="status">{msg}</small>
    </div>
    {panel && <Overlay title={PANELS[panel][0]} onClose={() => setPanel(null)}>{PANELS[panel][1]()}</Overlay>}
  </main>;
}
