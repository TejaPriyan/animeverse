import Phaser from 'phaser';
import { CoastScene, type NpcDef } from './CoastScene';
import { applyFx, get } from '../store';
import { emit } from '../bus';

const SEQ = ['sun', 'sky', 'rose'];
const PED: [string, number, number, number, string][] = [['sun', 520, 390, 0xffd54f, 'yellow'], ['sky', 700, 390, 0x7ec8ff, 'blue'], ['rose', 880, 390, 0xff8fb8, 'pink']];

// Bloomvale Garden: reuses CoastScene's movement, NPC, pickup and transition systems via region hooks.
export class BloomScene extends CoastScene {
  constructor() { super('bloom'); }
  protected npcDefs: NpcDef[] = [
    { id: 'yuzu', name: 'Yuzu', x: 560, y: 620, look: { hair: '#4a3b3a', outfit: '#a8d8d0', accent: '#ffd54f' } },
    { id: 'mochi', name: 'Mochi', x: 720, y: 690, look: { hair: '#ffffff', outfit: '#f6a85c', accent: '#f6a85c', cat: true }, route: [{ x: 720, y: 690 }, { x: 920, y: 690 }] },
    { id: 'tsubu', name: 'Tsubu', x: 660, y: 170, look: { hair: '#d8c3a5', outfit: '#8a6f55', accent: '#d8c3a5', cat: true },
      show: () => !!get().flags.garden_gate && (get().quests.bloom?.stage ?? 0) >= 1 && !get().flags.tsubu_home },
  ];
  protected pickDefs: [string, number, number, string][] = [['bloom1', 300, 330, 'blossom'], ['bloom2', 1250, 360, 'blossom'], ['bloom3', 300, 830, 'blossom'], ['bloom4', 1300, 770, 'blossom'], ['crystal', 780, 130, 'bloom_crystal']];
  private seq: string[] = [];
  private gateZone?: Phaser.GameObjects.Zone;
  private gateGfx?: Phaser.GameObjects.Graphics;

  private hedge(x: number, y: number, w: number, h: number) {
    const b = this.add.graphics().setDepth(y + h);
    b.fillStyle(0x3f8f55).fillRoundedRect(x, y, w, h, 10); b.fillStyle(0x6fcf8a, 0.6).fillRoundedRect(x + 4, y + 4, w - 8, Math.min(14, h - 8), 6);
    this.solid(x, y, w, h);
  }

  protected drawWorld(reduced: boolean) {
    const g = this.add.graphics();
    g.fillGradientStyle(0x9fdc8a, 0x9fdc8a, 0x7cc47a, 0x7cc47a, 1).fillRect(0, 0, 1600, 1000);
    for (let i = 0; i < 260; i++) g.fillStyle(0x6fb86e, 0.5).fillCircle(Phaser.Math.Between(0, 1600), Phaser.Math.Between(0, 1000), Phaser.Math.Between(2, 5));
    for (let i = 0; i < 160; i++) g.fillStyle([0xffc2d9, 0xfff1a8, 0xffffff, 0xc9b6ff][i % 4]).fillCircle(Phaser.Math.Between(60, 1540), Phaser.Math.Between(300, 990), Phaser.Math.Between(3, 5));
    g.fillStyle(0xe8dcc4).fillRoundedRect(660, 290, 80, 710, 20).fillRoundedRect(300, 640, 1000, 70, 20).fillRoundedRect(480, 350, 440, 80, 20);
    g.fillStyle(0xd8cdb4).fillCircle(700, 560, 84); g.fillStyle(0xcfe9f6).fillCircle(700, 560, 70); g.fillStyle(0x7fd1e6).fillCircle(700, 560, 56);
    const spark = this.add.circle(700, 560, 14, 0xffffff, 0.7).setDepth(561);
    if (!reduced) this.tweens.add({ targets: spark, scale: 2.2, alpha: 0.1, yoyo: true, repeat: -1, duration: 1300 });
    this.solid(636, 496, 128, 128);
    // hidden garden (top centre) sealed by a flower gate
    this.hedge(560, 60, 280, 40); this.hedge(560, 60, 40, 230); this.hedge(800, 60, 40, 230); this.hedge(560, 250, 80, 40); this.hedge(760, 250, 80, 40);
    this.solid(640, 250, 120, 40); this.gateZone = this.solids[this.solids.length - 1];
    this.gateGfx = this.add.graphics().setDepth(290); this.gateGfx.fillStyle(0xd9a43c).fillRoundedRect(640, 252, 120, 36, 8); this.gateGfx.lineStyle(3, 0x58b87a).lineBetween(650, 252, 650, 288).lineBetween(700, 252, 700, 288).lineBetween(750, 252, 750, 288);
    this.hedge(150, 200, 260, 50); this.hedge(1190, 230, 260, 50); this.hedge(150, 780, 200, 50); this.hedge(1250, 820, 220, 50);
    this.solid(0, 0, 1600, 50); this.solid(0, 0, 40, 1000); this.solid(1560, 0, 40, 1000);
    this.tree(230, 470); this.tree(1380, 540); this.tree(1400, 940, 0xf7b6cf); this.tree(1050, 480, 0xf7b6cf);
    for (const [id, x, y, col, name] of PED) {
      const b = this.add.graphics().setDepth(y + 20); b.fillStyle(0xcfc4b0).fillRoundedRect(x - 22, y, 44, 24, 6); b.fillStyle(col).fillCircle(x, y - 6, 14); b.fillStyle(0xffffff, 0.7).fillCircle(x - 4, y - 10, 4);
      this.spots.push({ x, y, label: () => `Touch the ${name} flower`, run: () => this.press(id) });
    }
    const door = this.add.circle(700, 950, 22, 0xb8a6ff, 0.5).setDepth(950); this.add.circle(700, 950, 12, 0xffffff, 0.7).setDepth(951);
    if (!reduced) this.tweens.add({ targets: door, scale: 1.25, alpha: 0.25, yoyo: true, repeat: -1, duration: 1400 });
    this.spots.push({ x: 700, y: 950, label: () => 'Return to Sakura Coast', run: () => this.travel('coast', 1120, 240) });
    this.door(1500, 500, 'astral', 190, 500, 'Door to Astral Frontier', () => !!get().quests.bloom?.done, 'Finish The Lost Kitten to open this door.', reduced);
    if (!reduced) {
      if (!this.textures.exists('wing')) { const w = this.make.graphics({ x: 0, y: 0 }, false); w.fillStyle(0xffffff).fillEllipse(5, 3, 10, 6); w.generateTexture('wing', 10, 6); w.destroy(); }
      this.add.particles(0, 0, 'wing', { x: { min: 0, max: 1600 }, y: { min: 0, max: 1000 }, lifespan: 8000, frequency: 450, quantity: 1, speed: { min: 15, max: 35 }, angle: { min: 0, max: 360 }, scale: { start: 1.3, end: 0.6 }, tint: [0xffd27a, 0x9fd8ff, 0xffa6c9], alpha: { start: 1, end: 0 } }).setDepth(5000);
    }
  }

  private press(id: string) {
    if (get().flags.garden_gate) { emit('toast', 'The flowers hum softly.'); return; }
    this.seq.push(id);
    if (this.seq[this.seq.length - 1] !== SEQ[this.seq.length - 1]) { this.seq = []; emit('toast', 'The flowers fizzle. Try the rhyme again.'); return; }
    emit('toast', `${this.seq.length}/3 flowers glow`);
    if (this.seq.length === 3) {
      applyFx([{ flag: 'garden_gate' }, ...(get().quests.bloom?.stage === 1 ? [{ quest: ['bloom', 2] as [string, number] }] : [])]);
      this.openGate(); emit('toast', 'The hedge gate opens!');
    }
  }
  private openGate() {
    if (!this.gateZone) return;
    this.colliders.get(this.gateZone)?.destroy(); this.gateZone.destroy(); this.gateGfx?.destroy(); this.gateZone = undefined;
  }
  protected afterCreate() { this.seq = []; if (get().flags.garden_gate) this.openGate(); }
}
