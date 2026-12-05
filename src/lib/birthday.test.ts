import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lunarToSolar, nextOccurrence, validateDate } from './birthday.ts';

const ymd = (d: Date | null) => (d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : null);

test('음력 → 양력: 설날과 추석 날짜가 맞다', () => {
  assert.equal(ymd(lunarToSolar(2025, 1, 1)), '2025-1-29');
  assert.equal(ymd(lunarToSolar(2025, 8, 15)), '2025-10-6');
  assert.equal(ymd(lunarToSolar(2026, 1, 1)), '2026-2-17');
  assert.equal(ymd(lunarToSolar(2026, 8, 15)), '2026-9-25');
});

test('양력 생일: 오늘이면 D-0, 지났으면 내년', () => {
  const today = new Date(2026, 11, 5);
  assert.equal(nextOccurrence({ calendar: 'solar', month: 12, day: 5 }, today)?.daysLeft, 0);
  assert.equal(ymd(nextOccurrence({ calendar: 'solar', month: 3, day: 1 }, today)!.date), '2027-3-1');
});

test('2월 29일생은 평년에 2월 28일로 챙긴다', () => {
  const occ = nextOccurrence({ calendar: 'solar', month: 2, day: 29 }, new Date(2026, 11, 5));
  assert.equal(ymd(occ!.date), '2027-2-28');
});

test('음력 생일은 다가오는 양력 날짜로 바뀐다', () => {
  // 음력 2027년 1월 1일 = 설날
  const occ = nextOccurrence({ calendar: 'lunar', month: 1, day: 1 }, new Date(2026, 11, 5));
  assert.equal(ymd(occ!.date), ymd(lunarToSolar(2027, 1, 1)));
});

test('음력 12월생은 양력 다음 해 초가 될 수 있다', () => {
  // 2026-12-05는 음력 2026년 10월 27일. 음력 12월 1일은 양력 2027년 1월 무렵
  const occ = nextOccurrence({ calendar: 'lunar', month: 12, day: 1 }, new Date(2026, 11, 5));
  assert.equal(ymd(occ!.date), ymd(lunarToSolar(2026, 12, 1)));
  assert.equal(occ!.date.getFullYear(), 2027);
});

test('만 나이는 다가오는 생일 기준', () => {
  const occ = nextOccurrence({ calendar: 'solar', month: 12, day: 25, year: 1990 }, new Date(2026, 11, 5));
  assert.equal(occ?.age, 36);
});

test('날짜 검사', () => {
  assert.equal(validateDate('solar', 2, 29), null);
  assert.notEqual(validateDate('solar', 2, 30), null);
  assert.equal(validateDate('lunar', 2, 30), null);
  assert.notEqual(validateDate('solar', 13, 1), null);
});
