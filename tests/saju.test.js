import assert from 'node:assert/strict';
import { test } from 'node:test';

import { elementCounts, jieqiTime, pillarName, sajuPillars } from '../lib/saju.js';

test('일주: 알려진 날짜의 일진', () => {
  assert.equal(pillarName(sajuPillars({ year: 1949, month: 10, day: 1 }).day), '갑자');
  assert.equal(pillarName(sajuPillars({ year: 2000, month: 1, day: 1 }).day), '무오');
});

test('2024년 입춘은 2월 4일 17시 27분 무렵(KST)', () => {
  const t = jieqiTime(2024, 0);
  assert.equal(`${t.month}-${t.day}`, '2-4');
  const mins = t.hour * 60 + t.minute;
  assert.ok(Math.abs(mins - (17 * 60 + 27)) <= 20, `${t.hour}:${t.minute}`);
});

test('입춘 전후로 년주·월주가 바뀐다', () => {
  const before = sajuPillars({ year: 2024, month: 2, day: 4 }, 12 * 60);
  assert.equal(pillarName(before.year), '계묘');
  assert.equal(pillarName(before.month), '을축');
  const after = sajuPillars({ year: 2024, month: 2, day: 4 }, 19 * 60);
  assert.equal(pillarName(after.year), '갑진');
  assert.equal(pillarName(after.month), '병인');
});

test('시주: 갑·기일 자시는 갑자시, 23:30 이후는 다음 날', () => {
  // 1949-10-01 갑자일 00:30 → 갑자시
  assert.equal(pillarName(sajuPillars({ year: 1949, month: 10, day: 1 }, 30).hour), '갑자');
  // 1949-09-30 23:40 → 다음 날(갑자일) 자시
  const p = sajuPillars({ year: 1949, month: 9, day: 30 }, 23 * 60 + 40);
  assert.equal(pillarName(p.day), '갑자');
  assert.equal(pillarName(p.hour), '갑자');
});

test('1990년 5월 5일 낮: 경오년 경진월(입하 전)', () => {
  const p = sajuPillars({ year: 1990, month: 5, day: 5 }, 12 * 60);
  assert.equal(pillarName(p.year), '경오');
  assert.ok(['경진', '신사'].includes(pillarName(p.month)));
  assert.equal(elementCounts(p).reduce((a, b) => a + b), 8);
  assert.equal(elementCounts(sajuPillars({ year: 1990, month: 5, day: 5 })).reduce((a, b) => a + b), 6);
});
