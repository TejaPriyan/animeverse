export interface Fighter { name: string; hp: number; max: number; atk: number; def: number; mp: number }
export interface Battle {
  p: Fighter; e: Fighter; guard: boolean; over: '' | 'win' | 'lose';
  turns: number; floor: number; maxFloor: number; log: string[]; assistUsed: boolean;
}
export type Move = 'attack' | 'skill' | 'guard' | 'heal' | 'assist';

const FOES = [
  { name: 'Shadow Wisp', hpMult: 1, atkMult: 1, defMult: 1 },
  { name: 'Bramble Sprite', hpMult: 1.25, atkMult: 1.15, defMult: 1.1 },
  { name: 'Astral Golem', hpMult: 1.6, atkMult: 1.3, defMult: 1.4 },
  { name: 'Phantom Fox', hpMult: 1.9, atkMult: 1.5, defMult: 1.25 },
  { name: 'Celestial Archon', hpMult: 2.4, atkMult: 1.7, defMult: 1.5 },
];

export function newBattle(level: number, bonus = 0, floor = 1, atkBuff = false): Battle {
  const hp = 75 + level * 12 + bonus * 5;
  const foe = FOES[Math.min(FOES.length - 1, floor - 1)];
  const ehp = Math.round((65 + level * 10) * foe.hpMult);
  const extraAtk = atkBuff ? 6 : 0;

  return {
    p: { name: 'You', hp, max: hp, atk: 10 + level * 2 + bonus + extraAtk, def: 3 + level, mp: 4 },
    e: { name: foe.name, hp: ehp, max: ehp, atk: Math.round((9 + level * 2) * foe.atkMult), def: Math.round((2 + level) * foe.defMult), mp: 0 },
    guard: false, over: '', turns: 0, floor, maxFloor: 5,
    log: [`Floor ${floor}/5: ${foe.name} emerges with glowing eyes!`],
    assistUsed: false,
  };
}

const dmg = (atk: number, def: number, mult: number, r: number) => Math.max(2, Math.round((atk + Math.floor(r * 4) - def) * mult));

export function battleAct(
  b0: Battle,
  move: Move,
  friendOrRnd: string | (() => number) = 'Mika',
  maybeRnd?: () => number
): Battle {
  const friendName = typeof friendOrRnd === 'string' ? friendOrRnd : 'Mika';
  const rnd = typeof friendOrRnd === 'function' ? friendOrRnd : (maybeRnd ?? Math.random);
  if (b0.over) return b0;
  if ((move === 'skill' || move === 'heal') && b0.p.mp < 2) return { ...b0, log: [...b0.log, 'Not enough MP!'] };
  if (move === 'assist' && b0.assistUsed) return { ...b0, log: [...b0.log, 'Companion assist already called for this floor!'] };

  const b: Battle = structuredClone(b0), p = b.p, e = b.e;
  b.turns++; b.guard = false;

  if (move === 'attack') {
    const d = dmg(p.atk, e.def, 1, rnd());
    e.hp -= d;
    b.log.push(`You strike for ${d} damage.`);
  } else if (move === 'skill') {
    p.mp -= 2;
    const d = dmg(p.atk, e.def, 2.2, rnd());
    e.hp -= d;
    b.log.push(`✨ Star Strike unleashes ${d} radiant damage!`);
  } else if (move === 'heal') {
    p.mp -= 2;
    const h = Math.round(p.max * 0.35);
    p.hp = Math.min(p.max, p.hp + h);
    b.log.push(`💖 Restorative Light heals you for ${h} HP.`);
  } else if (move === 'guard') {
    b.guard = true;
    p.mp = Math.min(6, p.mp + 2);
    b.log.push('🛡️ You raise your guard and recover 2 MP.');
  } else if (move === 'assist') {
    b.assistUsed = true;
    if (friendName === 'Kai') {
      const d = Math.round(p.atk * 1.8);
      e.hp -= d;
      b.log.push(`⭐ Kai dashes in with Meteor Slash for ${d} critical damage!`);
    } else if (friendName === 'Mizu') {
      b.guard = true;
      const d = Math.round(p.atk * 1.2);
      e.hp -= d;
      b.log.push(`🌊 Mizu summons Celestial Aegis to protect you, dealing ${d} damage!`);
    } else {
      const h = Math.round(p.max * 0.4);
      p.hp = Math.min(p.max, p.hp + h);
      p.mp = Math.min(6, p.mp + 2);
      b.log.push(`🌸 Mika rushes in with Ocean Blessing: +${h} HP and +2 MP!`);
    }
  }

  if (e.hp <= 0) {
    e.hp = 0;
    b.over = 'win';
    b.log.push(`🎉 The ${e.name} has been defeated!`);
    return b;
  }

  // Enemy retaliation
  const heavy = rnd() < 0.28;
  const d = Math.max(1, Math.round(dmg(e.atk, p.def, heavy ? 1.5 : 1, rnd()) * (b.guard ? 0.35 : 1)));
  p.hp -= d;
  b.log.push(`${e.name} ${heavy ? 'slams forward' : 'strikes'} for ${d} damage.`);

  if (p.hp <= 0) {
    p.hp = 0;
    b.over = 'lose';
    b.log.push('You were knocked unconscious...');
  }

  return b;
}

export const battleScore = (b: Battle) => Math.max(20, Math.round((b.p.hp / b.p.max) * 60 + (b.over === 'win' ? (b.floor * 35) : 0) - b.turns * 2));
