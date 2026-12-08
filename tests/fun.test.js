import assert from 'node:assert/strict';
import { test } from 'node:test';

import { animalOf, daysAlive, zodiacOf, zodiacOfBirthday } from '../lib/fun.js';

test('별자리 경계', () => {
  assert.equal(zodiacOf(1, 19).name, '염소자리');
  assert.equal(zodiacOf(1, 20).name, '물병자리');
  assert.equal(zodiacOf(3, 21).name, '양자리');
  assert.equal(zodiacOf(12, 24).name, '사수자리');
  assert.equal(zodiacOf(12, 25).name, '염소자리');
});

test('띠는 음력 설 기준', () => {
  // 2025년 설날은 양력 1월 29일. 그 전날은 아직 용띠(2024), 설날부터 뱀띠(2025)
  assert.equal(animalOf({ calendar: 'solar', month: 1, day: 28, year: 2025 })?.name, '용');
  assert.equal(animalOf({ calendar: 'solar', month: 1, day: 29, year: 2025 })?.name, '뱀');
  assert.equal(animalOf({ calendar: 'lunar', month: 12, day: 30, year: 1984 })?.name, '쥐');
  assert.equal(animalOf({ calendar: 'solar', month: 5, day: 5 }), null);
});

test('음력 생일의 별자리는 출생 연도가 있어야 한다', () => {
  assert.equal(zodiacOfBirthday({ calendar: 'lunar', month: 1, day: 1 }), null);
  // 음력 2025-01-01 = 양력 2025-01-29 → 물병자리
  assert.equal(zodiacOfBirthday({ calendar: 'lunar', month: 1, day: 1, year: 2025 })?.name, '물병자리');
});

test('태어난 지 며칠째', () => {
  assert.equal(daysAlive({ calendar: 'solar', month: 12, day: 5, year: 2026 }, new Date(2026, 11, 5)), 1);
  assert.equal(daysAlive({ calendar: 'solar', month: 12, day: 4, year: 2025 }, new Date(2026, 11, 5)), 367);
});
