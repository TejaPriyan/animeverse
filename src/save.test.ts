import { describe, it, expect } from 'vitest';
import { fresh } from './store';
import { validate } from './save';
import { entry } from './dialogue';
describe('save', () => {
  it('accepts a fresh state', () => expect(validate(fresh())).toBe(true));
  it('rejects garbage', () => { expect(validate(null)).toBe(false); expect(validate({ v: 99 })).toBe(false); });
});
describe('dialogue', () => {
  it('routes by quest stage', () => {
    const s = fresh(); expect(entry('mika', s)).toBe('m_intro');
    s.quests.portal = { stage: 1, done: false }; expect(entry('mika', s)).toBe('m_wait');
  });
});
