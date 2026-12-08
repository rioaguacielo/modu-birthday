import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dailyFortune } from '../lib/fortune.js';
import { animalCompat, zodiacCompat } from '../lib/fun-data.js';

test('운세는 같은 날·같은 생일이면 같고, 날이 바뀌면 달라질 수 있다', () => {
  const p = { calendar: 'solar', month: 5, day: 5, year: 1990 };
  const a = dailyFortune(p, new Date(2026, 11, 8));
  assert.deepEqual(a, dailyFortune(p, new Date(2026, 11, 8, 23)));
  assert.ok(a.score >= 50 && a.score <= 99);
  assert.ok(a.parts.every((x) => x.stars >= 1 && x.stars <= 5));
});

test('궁합', () => {
  assert.equal(zodiacCompat('양자리', '사자자리').score, 90);
  assert.equal(zodiacCompat('양자리', '쌍둥이자리').score, 85);
  assert.equal(animalCompat('쥐', '말').score, 55);
  assert.equal(animalCompat('쥐', '용').score, 90);
});
