import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lunarToSolar, nextOccurrence, validateDate } from '../lib/birthday.js';

const ymd = (d) => (d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : null);

test('음력 → 양력: 설날과 추석 날짜가 맞다', () => {
  assert.equal(ymd(lunarToSolar(2025, 1, 1)), '2025-1-29');
  assert.equal(ymd(lunarToSolar(2025, 8, 15)), '2025-10-6');
  assert.equal(ymd(lunarToSolar(2026, 1, 1)), '2026-2-17');
  assert.equal(ymd(lunarToSolar(2026, 8, 15)), '2026-9-25');
});

test('양력 생일: 오늘이면 D-0, 지났으면 내년', () => {
  const today = new Date(2026, 11, 5);
  assert.equal(nextOccurrence({ calendar: 'solar', month: 12, day: 5 }, today)?.daysLeft, 0);
  assert.equal(ymd(nextOccurrence({ calendar: 'solar', month: 3, day: 1 }, today).date), '2027-3-1');
});

test('2월 29일생은 평년에 2월 28일로 챙긴다', () => {
  const occ = nextOccurrence({ calendar: 'solar', month: 2, day: 29 }, new Date(2026, 11, 5));
  assert.equal(ymd(occ.date), '2027-2-28');
});

test('음력 생일은 다가오는 양력 날짜로 바뀐다', () => {
  // 음력 2027년 1월 1일 = 설날
  const occ = nextOccurrence({ calendar: 'lunar', month: 1, day: 1 }, new Date(2026, 11, 5));
  assert.equal(ymd(occ.date), ymd(lunarToSolar(2027, 1, 1)));
});

test('음력 12월생은 양력 다음 해 초가 될 수 있다', () => {
  // 2026-12-05는 음력 2026년 10월 27일. 음력 12월 1일은 양력 2027년 1월 무렵
  const occ = nextOccurrence({ calendar: 'lunar', month: 12, day: 1 }, new Date(2026, 11, 5));
  assert.equal(ymd(occ.date), ymd(lunarToSolar(2026, 12, 1)));
  assert.equal(occ.date.getFullYear(), 2027);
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

// ---------- 날짜 종류 ----------
import { daysTogether, kindOf, nextEvent } from '../lib/birthday.js';

test('예전 항목은 kind가 없어도 생일로 본다', () => {
  assert.equal(kindOf({ name: '엄마' }), 'birthday');
  assert.equal(kindOf({ kind: 'memorial' }), 'memorial');
  assert.equal(kindOf({ kind: '이상한값' }), 'birthday');
});

test('생일·결혼기념일·기일의 몇 번째 표시', () => {
  const today = new Date(2026, 11, 18);
  assert.equal(nextEvent({ kind: 'birthday', calendar: 'solar', year: 1996, month: 12, day: 24 }, today).label, '30번째 생일');
  assert.equal(nextEvent({ kind: 'wedding', calendar: 'solar', year: 2016, month: 12, day: 25 }, today).label, '10주년');
  assert.equal(nextEvent({ kind: 'memorial', calendar: 'solar', year: 2020, month: 12, day: 30 }, today).label, '6주기');
  assert.equal(nextEvent({ kind: 'memorial', calendar: 'solar', month: 12, day: 30 }, today).label, '기일');
});

test('연애·만난 날은 100일 단위 날이 더 가까우면 그날을 알려 준다', () => {
  const start = { kind: 'couple', calendar: 'solar', year: 2026, month: 10, day: 1 };
  const today = new Date(2026, 11, 18); // 10월 1일이 1일째 → 12월 18일은 79일째
  assert.equal(daysTogether(start, today), 79);
  const ev = nextEvent(start, today);
  assert.equal(ev.label, '100일');
  assert.equal(ev.date.getMonth(), 0); // 2027년 1월 8일
  assert.equal(ev.date.getDate(), 8);
  assert.equal(ev.daysLeft, 21);
});

test('연애·만난 날: 1주년이 100일 단위보다 가까우면 주년을 고른다', () => {
  const start = { kind: 'couple', calendar: 'solar', year: 2025, month: 12, day: 20 };
  const ev = nextEvent(start, new Date(2026, 11, 18)); // 364일째, 1주년은 12월 20일(D-2), 400일은 더 뒤
  assert.equal(ev.label, '1주년');
  assert.equal(ev.daysLeft, 2);
});

test('음력 기일도 해마다 양력 날짜로 바뀐다', () => {
  const ev = nextEvent({ kind: 'memorial', calendar: 'lunar', year: 2015, month: 11, day: 20 }, new Date(2026, 11, 18));
  assert.ok(ev && ev.daysLeft >= 0 && ev.daysLeft < 400);
  assert.match(ev.label, /주기$/);
});
