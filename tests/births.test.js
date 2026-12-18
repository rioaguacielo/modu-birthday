import assert from 'node:assert/strict';
import { test } from 'node:test';
import { birthsIn, roughly, sameBirthdateEstimate } from '../lib/births.js';

test('연도별 출생아 수 표의 시작·끝이 맞다', () => {
  assert.equal(birthsIn(1925), 558897);
  assert.equal(birthsIn(1970), 1006645);
  assert.equal(birthsIn(2025), 254341);
  assert.equal(birthsIn(1924), null);
  assert.equal(birthsIn(2026), null);
});

test('같은 생년월일 어림값: 그해 출생아 ÷ 날 수', () => {
  const e = sameBirthdateEstimate({ calendar: 'solar', year: 1996, month: 5, day: 14 });
  assert.equal(e.year, 1996);
  assert.equal(e.count, Math.round(691226 / 366)); // 1996년은 윤년
  assert.equal(roughly(e.count), '1,900');
});

test('음력 생일은 태어난 해의 양력 날짜로 센다 (음력 12월생은 다음 해가 될 수 있음)', () => {
  const e = sameBirthdateEstimate({ calendar: 'lunar', year: 1990, month: 12, day: 20 });
  assert.equal(e.year, 1991); // 음력 1990-12-20 → 양력 1991년 2월
});

test('연도가 없으면 null', () => {
  assert.equal(sameBirthdateEstimate({ calendar: 'solar', month: 5, day: 14 }), null);
});
