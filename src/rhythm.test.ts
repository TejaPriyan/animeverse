import { describe, it, expect } from 'vitest';
import { detectBeats, judge } from './rhythm';
import { newBattle, battleAct } from './combat';
describe('rhythm', () => {
  it('finds clicks in a synthetic track', () => {
    const sr = 22050, x = new Float32Array(sr * 8);
    for (let b = 0; b < 14; b++) for (let i = 0; i < 1500; i++) x[Math.floor((1 + b * 0.5) * sr) + i] = Math.sin(i * 0.3) * Math.exp(-i / 400);
    const beats = detectBeats(x, sr);
    expect(beats.length).toBeGreaterThanOrEqual(10);
    expect(Math.abs(beats[0] - 1)).toBeLessThan(0.08);
  });
  it('judges timing', () => { expect(judge(0.02)).toBe('perfect'); expect(judge(-0.1)).toBe('good'); expect(judge(0.3)).toBe('miss'); });
});
describe('combat', () => {
  it('can be won and lost', () => {
    let b = newBattle(1); while (!b.over) b = battleAct(b, 'attack', () => 0.5); expect(['win', 'lose']).toContain(b.over);
    let w = newBattle(5, 2); for (let i = 0; i < 40 && !w.over; i++) w = battleAct(w, w.p.hp < w.p.max * 0.4 && w.p.mp >= 2 ? 'heal' : w.p.mp >= 2 ? 'skill' : 'guard', () => 0.5); expect(w.over).toBe('win');
  });
});
