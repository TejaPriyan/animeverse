import Phaser from 'phaser';
import { applyFx, collect, get, quietPos, setRegion } from '../store';
import { entry } from '../dialogue';
import { ctl, emit, on } from '../bus';
import { blip, setMusic } from '../audio';

export const MOVE = { speed: 150, interactRange: 72, pickupRange: 30 };
const W = 1600, H = 1000;
export type Look = { hair: string; outfit: string; accent: string; ears?: boolean; cat?: boolean };
export type NpcDef = { id: string; name: string; x: number; y: number; look: Look; route?: { x: number; y: number }[]; show?: () => boolean };
export type Spot = { x: number; y: number; label: () => string; run: () => void };
export const LOOKS: Look[] = [
  { hair: '#5b3a29', outfit: '#6ec6c0', accent: '#f28aa6' }, { hair: '#2a2350', outfit: '#f28aa6', accent: '#ffd27a' },
  { hair: '#e9b44c', outfit: '#8fa8f0', accent: '#ffffff' }, { hair: '#c2476a', outfit: '#3c3566', accent: '#7be0d0' },
];
const PICKS: [string, number, number, string][] = [['shell1', 300, 330, 'shell'], ['shell2', 880, 640, 'shell'], ['shell3', 1340, 520, 'shell'],
  ['glass1', 200, 420, 'seaglass'], ['glass2', 1000, 300, 'seaglass'], ['glass3', 1450, 820, 'seaglass'], ['wood1', 700, 860, 'driftwood'], ['wood2', 1100, 860, 'driftwood']];
const PICK_COLOR: Record<string, number> = { shell: 0xfff1a8, seaglass: 0x7be0d0, driftwood: 0xb98a5a, blossom: 0xff9fc2, bloom_crystal: 0xb8a6ff, star_shard: 0xffe27a, sky_pearl: 0xbfe8ff, charm: 0xffa6c9 };
const NPCS = [
  { id: 'mika', name: 'Mika', x: 480, y: 570, look: { hair: '#4a2f27', outfit: '#fff6ee', accent: '#8a2f4a' } as Look },
  { id: 'hana', name: 'Hana', x: 1090, y: 150, look: { hair: '#3a2b3f', outfit: '#f28aa6', accent: '#ffffff', ears: true } as Look },
  { id: 'nori', name: 'Nori', x: 760, y: 420, look: { hair: '#1f1c2c', outfit: '#ffffff', accent: '#f28aa6' } as Look, route: [{ x: 760, y: 420 }, { x: 980, y: 520 }] },
];
const ATTN = new Set(['m_intro', 'h_deliver', 'm_done', 'm_done_c', 'n_hi', 'n_gift', 'h_fest_intro', 'h_fest_give', 'm_ms', 'h_ms', 'n_ms', 'y_intro', 'y_done', 'y_ms', 'c_clue1', 'c_ms', 't_found', 'k_intro', 'k_deliver', 's_hi', 'a_intro', 'a_ready', 'a_done', 'i_hi', 'o_hi', 'l_intro', 'z_final']);
interface Npc { id: string; name: string; spr: Phaser.Physics.Arcade.Sprite; label: Phaser.GameObjects.Text; mk: Phaser.GameObjects.Text; route?: { x: number; y: number }[]; i: number; wait: number; show?: () => boolean }

// Sprites are drawn in code (6-frame chibi sheets: front/back x idle/step/step). Portraits stay in the UI.
export class CoastScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private petSpr?: Phaser.Physics.Arcade.Sprite;
  private todOverlay?: Phaser.GameObjects.Rectangle;
  private offTod?: () => void;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  protected solids: Phaser.GameObjects.Zone[] = [];
  private npcs: Npc[] = [];
  private picks = new Map<string, { item: string; objs: Phaser.GameObjects.Shape[] }>();
  private lanterns: Phaser.GameObjects.Shape[] = [];
  protected npcDefs: NpcDef[] = NPCS; protected pickDefs: [string, number, number, string][] = PICKS;
  protected spots: Spot[] = [];
  protected colliders = new Map<Phaser.GameObjects.Zone, Phaser.Physics.Arcade.Collider>();
  protected lit: () => void = () => { /* lanterns */ };
  private prompt = ''; private cool = 0; private wasLocked = false; private back = false;
  constructor(key = 'coast') { super(key); }

  private chibi(key: string, o: Look) {
    if (this.textures.exists(key)) return;
    if (o.cat) { this.cat(key, o); return; }
    const FW = 40, FH = 64, tex = this.textures.createCanvas(key, FW * 6, FH)!, c = tex.getContext();
    const dot = (x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    for (let f = 0; f < 6; f++) {
      const back = f >= 3, st = f % 3, l = st === 1 ? 2 : 0, r = st === 2 ? 2 : 0;
      c.save(); c.translate(f * FW, 6);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(20, 53, 12, 4, 0, 0, 7); c.fill();
      c.fillStyle = '#ffe0cc'; c.fillRect(14, 42 - l, 5, 8); c.fillRect(22, 42 - r, 5, 8);
      c.fillStyle = o.accent; c.beginPath(); c.roundRect(12, 48 - l, 8, 5, 2); c.roundRect(21, 48 - r, 8, 5, 2); c.fill();
      c.fillStyle = o.outfit; c.beginPath(); c.roundRect(11, 27, 19, 18, 6); c.fill();
      dot(10, 36 - (st === 1 ? 1 : 0), 3, '#ffe0cc'); dot(31, 36 - (st === 2 ? 1 : 0), 3, '#ffe0cc');
      if (o.ears) {
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(10, -4, 7, 20, 4); c.roundRect(23, -4, 7, 20, 4); c.fill();
        c.fillStyle = '#f6a6bd'; c.beginPath(); c.roundRect(12, 0, 3, 12, 2); c.roundRect(25, 0, 3, 12, 2); c.fill();
      }
      dot(20, 19, 13, '#ffe3cf');
      c.fillStyle = o.hair;
      if (back) { c.beginPath(); c.arc(20, 18, 14, 0, 7); c.fill(); }
      else {
        c.beginPath(); c.arc(20, 17, 14, Math.PI, 0); c.lineTo(34, 28); c.lineTo(30, 28); c.lineTo(30, 16); c.lineTo(10, 16); c.lineTo(10, 28); c.lineTo(6, 28); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(7, 17); c.quadraticCurveTo(13, 8, 20, 18); c.quadraticCurveTo(27, 8, 33, 17); c.lineTo(33, 10); c.lineTo(7, 10); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.5; c.beginPath(); c.arc(20, 12, 10, Math.PI + 0.4, -0.4); c.stroke();
        for (const ex of [14.5, 25.5]) {
          c.fillStyle = '#2a2350'; c.beginPath(); c.ellipse(ex, 23, 2.8, 3.8, 0, 0, 7); c.fill();
          dot(ex + 0.8, 21.6, 1.2, '#fff');
          dot(ex - 0.7, 24.3, 0.65, '#fff');
        }
        dot(11, 27, 2.5, 'rgba(242,138,166,.65)'); dot(29, 27, 2.5, 'rgba(242,138,166,.65)');
        c.strokeStyle = '#c2476a'; c.lineWidth = 1.2; c.beginPath(); c.arc(20, 27.5, 2, 0.2, Math.PI - 0.2); c.stroke();
      }
      c.fillStyle = o.accent; c.beginPath(); c.roundRect(16, 25, 8, 3, 1.5); c.fill();
      c.restore();
    }
    tex.refresh(); for (let i = 0; i < 6; i++) tex.add(i, 0, i * FW, 0, FW, FH);
  }
  protected solid(x: number, y: number, w: number, h: number) { const z = this.add.zone(x + w / 2, y + h / 2, w, h); this.physics.add.existing(z, true); this.solids.push(z); }
  protected building(x: number, y: number, w: number, h: number, wall: number, roof: number) {
    const b = this.add.graphics().setDepth(y + h);
    b.fillStyle(0x000000, 0.14).fillEllipse(x + w / 2 + 10, y + h, w + 40, 30); b.fillStyle(wall).fillRoundedRect(x, y, w, h, 14); b.fillStyle(roof).fillRoundedRect(x - 8, y - 14, w + 16, 46, 14);
    b.fillStyle(0xffffff, 0.25).fillRect(x - 8, y + 6, w + 16, 6);
    b.fillStyle(0xcfe9f6).fillRoundedRect(x + 18, y + 44, 34, 30, 6).fillRoundedRect(x + w - 52, y + 44, 34, 30, 6);
    b.fillStyle(0x5a3b2e).fillRoundedRect(x + w / 2 - 16, y + h - 54, 32, 54, 8);
    this.solid(x - 8, y - 14, w + 16, h + 14);
  }
  protected tree(x: number, y: number, col = 0x58b87a) {
    const t = this.add.graphics().setDepth(y + 50);
    t.fillStyle(0x000000, 0.14).fillEllipse(x + 8, y + 50, 100, 24); t.fillStyle(0x8a5a3a).fillRect(x - 6, y, 12, 50); t.fillStyle(col).fillCircle(x, y - 10, 44).fillCircle(x + 26, y + 6, 28).fillCircle(x - 28, y + 4, 26);
    this.solid(x - 10, y + 25, 20, 25);
  }

  create() {
    const reduced = get().settings.reduced;
    this.npcs = []; this.picks.clear(); this.solids = []; this.lanterns = []; this.colliders.clear(); this.spots = []; this.prompt = ''; this.back = false;
    this.physics.world.setBounds(0, 0, W, H);
    this.chibi('player', LOOKS[get().look] ?? LOOKS[0]); this.npcDefs.forEach(n => this.chibi(n.id, n.look));
    if (!this.textures.exists('petal')) { const pg = this.make.graphics({ x: 0, y: 0 }, false); pg.fillStyle(0xffc2d9).fillEllipse(5, 3, 10, 6); pg.generateTexture('petal', 10, 6); pg.destroy(); }

    this.drawWorld(reduced);

    for (const [id, x, y, item] of this.pickDefs) {
      if (get().taken.includes(id)) continue;
      const col = PICK_COLOR[item], glow = this.add.circle(x, y, 16, col, 0.3).setDepth(y);
      const core = item === 'driftwood' ? this.add.rectangle(x, y, 22, 6, col).setAngle(-20) : item === 'seaglass' ? this.add.rectangle(x, y, 10, 10, col).setAngle(45) : this.add.circle(x, y, 7, col);
      core.setDepth(y);
      if (!reduced) this.tweens.add({ targets: glow, scale: 1.5, alpha: 0.1, yoyo: true, repeat: -1, duration: 1200 });
      this.picks.set(id, { item, objs: [glow, core] });
    }
    if (!reduced) {
      for (let i = 0; i < 6; i++) { const w = this.add.rectangle(120 + i * 260, 182, 160, 6, 0xffffff, 0.5).setDepth(1); this.tweens.add({ targets: w, x: w.x + 40, alpha: 0.15, yoyo: true, repeat: -1, duration: 2200 + i * 150 }); }
      this.add.particles(0, 0, 'petal', { x: { min: 0, max: W }, y: { min: 0, max: H }, lifespan: 6000, frequency: 150, quantity: 1, speedY: { min: 20, max: 40 }, speedX: { min: -25, max: 10 }, rotate: { min: 0, max: 360 }, alpha: { start: 0.9, end: 0 } }).setDepth(5000);
    }

    const p = get().pos;
    this.player = this.physics.add.sprite(p.x, p.y, 'player', 0).setSize(16, 12).setOffset(12, 46).setCollideWorldBounds(true);
    for (const n of this.npcDefs) {
      const spr = this.physics.add.sprite(n.x, n.y, n.id, 0).setSize(16, 12).setOffset(12, 46).setImmovable(true);
      const label = this.add.text(n.x, n.y - 42, n.name, { fontSize: '12px', color: '#fff', backgroundColor: '#c2476acc', padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(9999);
      const mk = this.add.text(n.x, n.y - 58, '!', { fontSize: '22px', fontStyle: 'bold', color: '#ffd27a', stroke: '#2a2350', strokeThickness: 4 }).setOrigin(0.5).setDepth(9999).setVisible(false);
      if (!reduced) this.tweens.add({ targets: mk, scale: 1.3, yoyo: true, repeat: -1, duration: 500 });
      this.physics.add.collider(this.player, spr);
      this.npcs.push({ id: n.id, name: n.name, spr, label, mk, route: n.route, i: 1, wait: 0, show: n.show });
    }
    this.solids.forEach(z => this.colliders.set(z, this.physics.add.collider(this.player, z)));

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E') as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.disableGlobalCapture();
    this.cameras.main.setBounds(0, 0, W, H).startFollow(this.player, true, 0.1, 0.1);
    this.fit(); this.scale.on('resize', this.fit, this);
    this.time.addEvent({ delay: 1000, loop: true, callback: () => { quietPos(this.player.x, this.player.y); this.lit(); } });
    this.events.once('shutdown', () => this.scale.off('resize', this.fit, this));
    this.cameras.main.fadeIn(400); this.polish(reduced); emit('region', this.scene.key); setMusic(this.scene.key); const vk = 'v_' + this.scene.key; if (this.scene.key !== 'coast' && !get().flags[vk]) applyFx([{ flag: vk }]); this.afterCreate();

    this.todOverlay = this.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x000000, 0).setDepth(8000).setScrollFactor(0);
    this.applyTod();
    this.offTod = on('tod_change', () => this.applyTod());
    this.events.once('shutdown', () => { if (this.offTod) this.offTod(); });

    const petType = get().pet || 'cat';
    if (petType !== 'none') {
      const isCat = petType === 'cat';
      this.chibi('companion_' + petType, isCat ? { hair: '#ffffff', outfit: '#f28aa6', accent: '#f28aa6', cat: true } : { hair: '#6e6a7d', outfit: '#3c3566', accent: '#ffd27a' });
      this.petSpr = this.physics.add.sprite(p.x - 28, p.y + 12, 'companion_' + petType, 0).setSize(16, 12).setOffset(12, 46);
    }
  }

  private applyTod() {
    if (!this.todOverlay) return;
    const tod = get().tod || 'day';
    if (tod === 'dawn') {
      this.todOverlay.setFillStyle(0xffd5b8, 0.18).setVisible(true);
    } else if (tod === 'sunset') {
      this.todOverlay.setFillStyle(0xff8855, 0.28).setVisible(true);
    } else if (tod === 'night') {
      this.todOverlay.setFillStyle(0x141634, 0.52).setVisible(true);
    } else {
      this.todOverlay.setVisible(false);
    }
  }
  protected door(x: number, y: number, to: string, tx: number, ty: number, label: string, ok: () => boolean, lock: string, reduced = false) {
    const ring = this.add.circle(x, y, 22, 0xb8a6ff, 0.5).setDepth(y + 10); this.add.circle(x, y, 12, 0xffffff, 0.7).setDepth(y + 11);
    if (!reduced) this.tweens.add({ targets: ring, scale: 1.25, alpha: 0.25, yoyo: true, repeat: -1, duration: 1400 });
    this.spots.push({ x, y, label: () => (ok() ? label : 'A sealed door of light'), run: () => { if (ok()) this.travel(to, tx, ty); else emit('toast', lock); } });
  }
  protected afterCreate() { /* region hook */ }
  protected drawWorld(reduced: boolean) {
    const g = this.add.graphics();
    g.fillGradientStyle(0xfbe8c0, 0xfbe8c0, 0xf0d29c, 0xf0d29c, 1).fillRect(0, 0, W, H);
    for (let i = 0; i < 220; i++) g.fillStyle(0xe2c188, 0.55).fillCircle(Phaser.Math.Between(0, W), Phaser.Math.Between(240, H), Phaser.Math.Between(1, 3));
    g.fillGradientStyle(0x5fbfe6, 0x5fbfe6, 0x9fe3f0, 0x9fe3f0, 1).fillRect(0, 0, W, 200);
    g.fillStyle(0xb8ecf2, 0.8).fillRect(0, 176, W, 24); g.fillStyle(0xffffff, 0.7).fillRect(0, 198, W, 4);
    g.fillGradientStyle(0xe8cf9c, 0xe8cf9c, 0xf6dfb4, 0xf6dfb4, 1).fillRect(0, 202, W, 36);
    for (const [x, y, w, h] of [[90, 600, 400, 280], [400, 730, 340, 260], [700, 650, 320, 230]]) g.fillStyle(0x9fdc8a, 0.85).fillEllipse(x + w / 2, y + h / 2, w, h);
    g.fillStyle(0xe9c9a0).fillRoundedRect(300, 420, 420, 220, 30);
    g.lineStyle(2, 0xd4b088, 0.7); for (let x = 340; x < 720; x += 60) g.lineBetween(x, 430, x, 630); for (let y = 470; y < 640; y += 50) g.lineBetween(310, y, 710, y);
    for (let i = 0; i < 70; i++) g.fillStyle([0xffc2d9, 0xfff1a8, 0xffffff][i % 3]).fillCircle(Phaser.Math.Between(100, 1000), Phaser.Math.Between(600, 930), 3);
    g.fillStyle(0xc99a68).fillRect(1060, 40, 120, 380); g.fillStyle(0x8a5f38).fillRect(1054, 40, 8, 380).fillRect(1178, 40, 8, 380);
    g.lineStyle(2, 0x8a5f38, 0.5); for (let y = 50; y < 420; y += 22) g.lineBetween(1062, y, 1178, y);
    this.solid(0, 0, 1060, 200); this.solid(1180, 0, 420, 200); this.solid(1060, 0, 120, 40);
    this.building(140, 640, 200, 160, 0xf6b8b0, 0xd9617a); this.building(420, 770, 220, 170, 0xb8d4f6, 0x5d86c9); this.building(760, 700, 200, 150, 0xf6e1a0, 0xd9a43c);
    this.tree(200, 280); this.tree(1300, 300); this.tree(1250, 720); this.tree(340, 380, 0xf7b6cf);
    for (const y of [100, 190, 280, 370]) for (const x of [1068, 1172]) this.lanterns.push(this.add.circle(x, y, 9, 0xffd27a, 0.25).setDepth(y));
    this.lit = () => { const on = (get().quests.portal?.stage ?? 0) >= 3; this.lanterns.forEach(l => l.setAlpha(on ? 0.95 : 0.25)); }; this.lit();
    const door = this.add.circle(1120, 62, 24, 0xb8a6ff, 0.5).setDepth(60); this.add.circle(1120, 62, 14, 0xffffff, 0.7).setDepth(61);
    if (!reduced) this.tweens.add({ targets: door, scale: 1.25, alpha: 0.25, yoyo: true, repeat: -1, duration: 1400 });
    this.spots.push({ x: 1120, y: 62, label: () => (get().quests.portal?.done ? 'Enter the Door of Light' : 'A dormant door of light'),
      run: () => { if (get().quests.portal?.done) this.travel('bloom', 700, 850); else emit('toast', 'The door is asleep... help Mika wake it first.'); } });
  }
  protected travel(to: string, x: number, y: number) {
    ctl.locked = true; emit('sfx', 'door');
    this.cameras.main.fadeOut(400);
    this.cameras.main.once('camerafadeoutcomplete', () => { setRegion(to, x, y); ctl.locked = false; this.scene.start(to); });
  }
  private cat(key: string, o: Look) {
    const FW = 40, FH = 64, tex = this.textures.createCanvas(key, FW * 6, FH)!, c = tex.getContext();
    for (let f = 0; f < 6; f++) {
      const back = f >= 3, st = f % 3, b = st === 0 ? 0 : 1;
      c.save(); c.translate(f * FW, 20);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(20, 40, 14, 4, 0, 0, 7); c.fill();
      c.strokeStyle = o.hair; c.lineWidth = 4; c.beginPath(); c.moveTo(31, 32 - b); c.quadraticCurveTo(41, 26, 36, 17); c.stroke();
      c.fillStyle = o.hair; c.beginPath(); c.ellipse(20, 30 - b, 12, 9, 0, 0, 7); c.fill();
      c.fillRect(11, 34 - b, 4, 7 - (st === 1 ? 2 : 0)); c.fillRect(25, 34 - b, 4, 7 - (st === 2 ? 2 : 0));
      c.beginPath(); c.arc(20, 18 - b, 10, 0, 7); c.fill();
      c.beginPath(); c.moveTo(11, 14 - b); c.lineTo(12, 3 - b); c.lineTo(18, 10 - b); c.fill(); c.beginPath(); c.moveTo(29, 14 - b); c.lineTo(28, 3 - b); c.lineTo(22, 10 - b); c.fill();
      c.fillStyle = o.outfit; c.beginPath(); c.ellipse(26, 25 - b, 5, 4, 0, 0, 7); c.fill();
      if (!back) {
        for (const ex of [16, 24]) { c.fillStyle = '#2a2350'; c.beginPath(); c.ellipse(ex, 19 - b, 1.8, 2.6, 0, 0, 7); c.fill(); }
        c.fillStyle = '#f28aa6'; c.beginPath(); c.arc(20, 23 - b, 1.4, 0, 7); c.fill();
      }
      c.restore();
    }
    tex.refresh(); for (let i = 0; i < 6; i++) tex.add(i, 0, i * FW, 0, FW, FH);
  }
  private polish(reduced: boolean) {
    if (reduced || !get().settings.fx) return;
    if (this.renderer.type === Phaser.WEBGL) { const fx = this.cameras.main.postFX; fx.addVignette(0.5, 0.5, 0.92, 0.28); fx.addBloom(0xffffff, 1, 1, 1, 0.45, 4); }
    [[120, 16], [360, 20], [620, 14]].forEach(([x, a], i) => {
      const r = this.add.rectangle(x, 300, 110 + i * 30, 1400, 0xfff2c9, 0.07).setAngle(a).setScrollFactor(0).setDepth(6000).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: r, alpha: 0.02, yoyo: true, repeat: -1, duration: 3000 + i * 900 });
    });
    if (this.scene.key === 'coast') for (let i = 0; i < 16; i++) {
      const s = this.add.circle(Phaser.Math.Between(40, 1560), Phaser.Math.Between(20, 180), 2.5, 0xffffff, 0.9).setDepth(2);
      this.tweens.add({ targets: s, alpha: 0.1, scale: 0.4, yoyo: true, repeat: -1, duration: Phaser.Math.Between(700, 1800), delay: Phaser.Math.Between(0, 1500) });
    }
  }
  private fit() { this.cameras.main.setZoom(Phaser.Math.Clamp(this.scale.width / 800, 1, 2)); }
  private setPrompt(t: string) { if (t !== this.prompt) { this.prompt = t; emit('prompt', t); } }

  update(time: number) {
    const k = this.keys, locked = ctl.locked;
    // Gamepad API integration
    const gamepads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : null;
    const gp = gamepads ? Array.from(gamepads).find(g => g && g.connected) : null;
    let gpX = 0, gpY = 0, gpAct = false;
    if (gp && !locked) {
      const deadzone = 0.22;
      const ax = gp.axes[0] ?? 0, ay = gp.axes[1] ?? 0;
      if (Math.abs(ax) > deadzone) gpX += ax;
      if (Math.abs(ay) > deadzone) gpY += ay;
      if (gp.buttons[14]?.pressed) gpX -= 1;
      if (gp.buttons[15]?.pressed) gpX += 1;
      if (gp.buttons[12]?.pressed) gpY -= 1;
      if (gp.buttons[13]?.pressed) gpY += 1;
      if (gp.buttons[0]?.pressed) gpAct = true;
      if (gp.buttons[9]?.pressed) emit('menu');
    }

    const act = Phaser.Input.Keyboard.JustDown(k.E) || ctl.act || gpAct; ctl.act = false;
    if (this.wasLocked && !locked) this.cool = time + 250;
    this.wasLocked = locked;
    let vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0) + ctl.touch.x + gpX;
    let vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0) + ctl.touch.y + gpY;
    if (locked) { vx = 0; vy = 0; }
    const l = Math.hypot(vx, vy);
    const speed = (get().buffs?.speed && Date.now() < get().buffs.speed) ? 220 : MOVE.speed;
    this.player.setVelocity(l ? (vx / l) * speed : 0, l ? (vy / l) * speed : 0).setDepth(this.player.y);
    if (vy < 0) this.back = true; else if (vy > 0) this.back = false;
    if (vx) this.player.setFlipX(vx < 0);
    this.player.setFrame((this.back ? 3 : 0) + (l ? [0, 1, 0, 2][Math.floor(time / 130) % 4] : 0));

    if (this.petSpr && get().pet !== 'none') {
      const pdist = Phaser.Math.Distance.Between(this.petSpr.x, this.petSpr.y, this.player.x, this.player.y);
      if (pdist > 42) {
        this.physics.moveToObject(this.petSpr, this.player, speed * 0.92);
        this.petSpr.setFlipX(this.player.x < this.petSpr.x);
        this.petSpr.setFrame([0, 1, 0, 2][Math.floor(time / 140) % 4]);
      } else {
        this.petSpr.setVelocity(0, 0);
        this.petSpr.setFrame(0);
      }
      this.petSpr.setDepth(this.petSpr.y);
    }

    let best: Npc | undefined, bd: number = MOVE.interactRange;
    for (const n of this.npcs) {
      const vis = n.show ? n.show() : true; n.spr.setVisible(vis); n.label.setVisible(vis); (n.spr.body as Phaser.Physics.Arcade.Body).enable = vis;
      if (!vis) { n.mk.setVisible(false); continue; }
      const d = Phaser.Math.Distance.Between(n.spr.x, n.spr.y, this.player.x, this.player.y);
      if (d < bd) { bd = d; best = n; }
      n.spr.setDepth(n.spr.y); n.label.setPosition(n.spr.x, n.spr.y - 42);
      n.mk.setPosition(n.spr.x, n.spr.y - 58).setVisible(ATTN.has(entry(n.id, get())));
      if (d < 90) n.spr.setFlipX(this.player.x < n.spr.x);
      if (!n.route) continue;
      if (locked || d < 90 || n.wait > time) { n.spr.setVelocity(0, 0).setFrame(0); continue; }
      const t = n.route[n.i];
      if (Phaser.Math.Distance.Between(n.spr.x, n.spr.y, t.x, t.y) < 6) { n.i = (n.i + 1) % n.route.length; n.wait = time + 2000; n.spr.setVelocity(0, 0).setFrame(0); }
      else { this.physics.moveTo(n.spr, t.x, t.y, 45); n.spr.setFlipX(t.x < n.spr.x).setFrame([0, 1, 0, 2][Math.floor(time / 160) % 4]); }
    }
    for (const [id, pk] of this.picks) {
      const core = pk.objs[1];
      if (Phaser.Math.Distance.Between(core.x, core.y, this.player.x, this.player.y) < MOVE.pickupRange && collect(id, pk.item)) {
        pk.objs.forEach(o => o.destroy()); this.picks.delete(id); emit('sfx', 'collect');
      }
    }
    let spot: Spot | undefined, sd = bd;
    for (const sp of this.spots) { const d = Phaser.Math.Distance.Between(sp.x, sp.y, this.player.x, this.player.y); if (d < sd) { sd = d; spot = sp; } }
    if (spot) best = undefined;
    this.setPrompt(locked ? '' : spot ? 'E · ' + spot.label() : best ? `E · Talk to ${best.name}` : '');
    if (act && !locked && time > this.cool) {
      if (spot) { emit('sfx', 'interact'); spot.run(); }
      else if (best) { ctl.locked = true; this.setPrompt(''); emit('sfx', 'interact'); emit('talk', best.id); }
    }
  }
}
