import Phaser from 'phaser';
import { CoastScene, type NpcDef } from './CoastScene';
import { applyFx, get } from '../store';
import { emit } from '../bus';

export interface RegionCfg {
  key: string; mood: 'night' | 'day' | 'sky'; sky: [number, number]; ground: [number, number];
  blocks: [number, number, number, number, number][];
  npcs: NpcDef[]; picks: [string, number, number, string][];
  doors: { x: number; y: number; to: string; tx: number; ty: number; label: string; ok: () => boolean; lock: string }[];
  puzzle?: { pads: [string, number, number, number, string][]; seq: string[]; gate: [number, number, number, number]; flag: string; adv: [string, number] };
}
const q = (k: string) => get().quests[k];

// Data-driven regions built on CoastScene's hooks: add a RegionCfg to add a region.
export const REGION_CFGS: RegionCfg[] = [
  { key: 'astral', mood: 'night', sky: [0x120f33, 0x2b2360], ground: [0x261f5c, 0x43388a],
    blocks: [[200, 150, 200, 120, 0x6a5aa8], [1150, 180, 240, 130, 0x6a5aa8], [120, 700, 220, 140, 0x6a5aa8], [1200, 720, 240, 120, 0x6a5aa8], [700, 420, 200, 100, 0x6a5aa8]],
    npcs: [{ id: 'kai', name: 'Kai', x: 700, y: 620, look: { hair: '#1c1c26', outfit: '#e8803a', accent: '#f2d24b' } },
      { id: 'hoshi', name: 'Hoshi', x: 900, y: 300, look: { hair: '#e8d8a8', outfit: '#4a8a5a', accent: '#4a8a5a', ears: true }, route: [{ x: 900, y: 300 }, { x: 1100, y: 420 }] }],
    picks: [['shard1', 330, 430, 'star_shard'], ['shard2', 1380, 520, 'star_shard'], ['shard3', 800, 880, 'star_shard']],
    doors: [{ x: 100, y: 500, to: 'bloom', tx: 1410, ty: 500, label: 'Back to Bloomvale Garden', ok: () => true, lock: '' },
      { x: 1500, y: 500, to: 'academy', tx: 190, ty: 500, label: 'Door to Hoshimi Academy', ok: () => !!q('astral')?.done, lock: 'Finish Relics of the Night Sky to open this door.' }] },
  { key: 'academy', mood: 'day', sky: [0xcfe9f6, 0xf6e1c8], ground: [0xf3e7d3, 0xe6d3b3],
    blocks: [[260, 200, 160, 60, 0xb98a5a], [480, 200, 160, 60, 0xb98a5a], [700, 200, 160, 60, 0xb98a5a], [260, 330, 160, 60, 0xb98a5a], [480, 330, 160, 60, 0xb98a5a], [700, 330, 160, 60, 0xb98a5a], [1100, 160, 320, 70, 0x8a5a3a], [1100, 720, 280, 70, 0xc9a27a], [260, 760, 200, 60, 0xc9a27a]],
    npcs: [{ id: 'akari', name: 'Akari', x: 500, y: 580, look: { hair: '#c98a62', outfit: '#fff6ee', accent: '#c2303f' } },
      { id: 'aoi', name: 'Aoi', x: 1000, y: 330, look: { hair: '#8ec9f2', outfit: '#8a5a4a', accent: '#e5483c' }, route: [{ x: 1000, y: 330 }, { x: 1250, y: 400 }] },
      { id: 'sora', name: 'Sora', x: 800, y: 620, look: { hair: '#1f2a44', outfit: '#e9dfc9', accent: '#2a3b7a' } }],
    picks: [['charm1', 350, 620, 'charm'], ['charm2', 1350, 860, 'charm']],
    doors: [{ x: 100, y: 500, to: 'astral', tx: 1410, ty: 500, label: 'Back to Astral Frontier', ok: () => true, lock: '' },
      { x: 1500, y: 500, to: 'celestia', tx: 190, ty: 500, label: 'Door to Celestia Realm', ok: () => !!q('academy')?.done, lock: 'Finish the Festival Committee to open this door.' }] },
  { key: 'celestia', mood: 'sky', sky: [0x8cc8ff, 0xf0e0ff], ground: [0xf6f2ff, 0xdfe8ff],
    blocks: [[700, 40, 200, 380, 0x7aa2e0], [700, 580, 200, 420, 0x7aa2e0]],
    npcs: [{ id: 'luna', name: 'Luna', x: 400, y: 500, look: { hair: '#8a5a3a', outfit: '#ffffff', accent: '#7be0d0' } },
      { id: 'mizu', name: 'Mizu', x: 1250, y: 500, look: { hair: '#8fd8d0', outfit: '#3c3566', accent: '#e5483c' } }],
    picks: [['pearl1', 250, 250, 'sky_pearl'], ['pearl2', 560, 200, 'sky_pearl'], ['pearl3', 250, 840, 'sky_pearl']],
    doors: [{ x: 100, y: 500, to: 'academy', tx: 1410, ty: 500, label: 'Back to Hoshimi Academy', ok: () => true, lock: '' }],
    puzzle: { pads: [['dawn', 350, 740, 0xff9fc2, 'pink'], ['noon', 500, 740, 0xffd54f, 'gold'], ['dusk', 650, 740, 0xb28cff, 'violet']], seq: ['dawn', 'noon', 'dusk'], gate: [700, 420, 200, 160], flag: 'sky_bridge', adv: ['celestia', 3] } },
];

export class ThemedScene extends CoastScene {
  private cfg!: RegionCfg;
  private seq: string[] = [];
  private gateZone?: Phaser.GameObjects.Zone;
  private gateGfx?: Phaser.GameObjects.Graphics;
  constructor(cfg: RegionCfg) { super(cfg.key); this.cfg = cfg; this.npcDefs = cfg.npcs as NpcDef[]; this.pickDefs = cfg.picks; }

  protected drawWorld(reduced: boolean) {
    const c = this.cfg, g = this.add.graphics();
    g.fillGradientStyle(c.ground[0], c.ground[0], c.ground[1], c.ground[1], 1).fillRect(0, 0, 1600, 1000);
    if (c.mood === 'day') { g.lineStyle(2, 0xffffff, 0.4); for (let x = 0; x <= 1600; x += 80) g.lineBetween(x, 0, x, 1000); for (let y = 0; y <= 1000; y += 80) g.lineBetween(0, y, 1600, y); }
    else for (let i = 0; i < 140; i++) {
      const s = this.add.circle(Phaser.Math.Between(0, 1600), Phaser.Math.Between(0, 1000), Phaser.Math.Between(1, 2), c.mood === 'night' ? 0xffffff : 0xffd27a, 0.8).setDepth(1);
      if (!reduced && i < 30) this.tweens.add({ targets: s, alpha: 0.15, yoyo: true, repeat: -1, duration: Phaser.Math.Between(800, 2200) });
    }
    for (const [x, y, w, h, col] of c.blocks) {
      const b = this.add.graphics().setDepth(y + Math.min(h, 60));
      b.fillStyle(0x000000, 0.18).fillRoundedRect(x + 6, y + 8, w, h, 12); b.fillStyle(col).fillRoundedRect(x, y, w, h, 12); b.fillStyle(0xffffff, 0.2).fillRoundedRect(x + 4, y + 4, w - 8, Math.min(12, h - 8), 6);
      this.solid(x, y, w, h);
    }
    this.solid(0, 0, 1600, 40); this.solid(0, 0, 40, 1000); this.solid(1560, 0, 40, 1000);
    c.doors.forEach(d => this.door(d.x, d.y, d.to, d.tx, d.ty, d.label, d.ok, d.lock, reduced));
    const p = c.puzzle;
    if (p) {
      for (const [id, x, y, col, name] of p.pads) {
        const b = this.add.graphics().setDepth(y + 20); b.fillStyle(0xd8d0f0).fillRoundedRect(x - 24, y, 48, 24, 6); b.fillStyle(col).fillCircle(x, y - 6, 14);
        this.spots.push({ x, y, label: () => `Touch the ${name} pad`, run: () => this.press(id) });
      }
      const [gx, gy, gw, gh] = p.gate; this.solid(gx, gy, gw, gh); this.gateZone = this.solids[this.solids.length - 1];
      this.gateGfx = this.add.graphics().setDepth(gy + gh); this.gateGfx.fillStyle(0xb28cff, 0.45).fillRect(gx, gy, gw, gh);
    }
    if (!reduced) this.add.particles(0, 0, 'petal', { x: { min: 0, max: 1600 }, y: { min: 0, max: 1000 }, lifespan: 7000, frequency: 200, quantity: 1, speed: { min: 10, max: 30 }, angle: { min: 0, max: 360 }, scale: { start: 1, end: 0.4 }, tint: c.mood === 'day' ? [0xffc2d9, 0xfff1a8] : [0xb8d8ff, 0xffc2f0, 0xfff1a8], alpha: { start: 1, end: 0 } }).setDepth(5000);
  }

  private press(id: string) {
    const p = this.cfg.puzzle!;
    if (get().flags[p.flag]) { emit('toast', 'The pads hum softly.'); return; }
    this.seq.push(id);
    if (this.seq[this.seq.length - 1] !== p.seq[this.seq.length - 1]) { this.seq = []; emit('toast', 'The pads fade. Try the order again.'); return; }
    emit('toast', `${this.seq.length}/${p.seq.length} pads glow`);
    if (this.seq.length === p.seq.length) {
      applyFx([{ flag: p.flag }, ...(q(p.adv[0])?.stage === p.adv[1] - 1 ? [{ quest: [p.adv[0], p.adv[1]] as [string, number] }] : [])]);
      this.openGate(); emit('toast', 'The bridge of light appears!');
    }
  }
  private openGate() {
    if (!this.gateZone) return;
    const [gx, gy, gw, gh] = this.cfg.puzzle!.gate;
    this.colliders.get(this.gateZone)?.destroy(); this.gateZone.destroy(); this.gateGfx?.destroy(); this.gateZone = undefined;
    this.add.graphics().setDepth(3).fillStyle(0xfff6e0).fillRoundedRect(gx - 10, gy + 20, gw + 20, gh - 40, 12);
  }
  protected afterCreate() { this.seq = []; const p = this.cfg.puzzle; if (p && get().flags[p.flag]) this.openGate(); }
}
