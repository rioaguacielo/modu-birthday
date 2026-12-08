// 오늘의 운세: 날짜와 생일로 정해지는 재미용 결과 (같은 날 같은 생일이면 같은 결과)
import { FORTUNE_LINES, LUCKY_COLORS, LUCKY_ITEMS } from './fun-data.js';

/** 문자열을 0~2^32 정수로 (FNV-1a) */
function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** 시드로 만드는 작은 난수 생성기 (mulberry32) */
function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dailyFortune(profile, today = new Date()) {
  const key = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}|${profile.calendar}|${profile.month}|${profile.day}|${profile.year ?? ''}`;
  const r = rng(hash(key));
  const stars = () => 1 + Math.floor(r() * 5);
  const parts = [
    { label: '사랑', stars: stars() },
    { label: '돈', stars: stars() },
    { label: '일·공부', stars: stars() },
    { label: '건강', stars: stars() },
  ];
  const avg = parts.reduce((s, p) => s + p.stars, 0) / parts.length;
  const score = Math.min(99, Math.round(50 + avg * 9 + r() * 5));
  return {
    score,
    parts,
    line: FORTUNE_LINES[Math.floor(r() * FORTUNE_LINES.length)],
    color: LUCKY_COLORS[Math.floor(r() * LUCKY_COLORS.length)],
    number: 1 + Math.floor(r() * 45),
    item: LUCKY_ITEMS[Math.floor(r() * LUCKY_ITEMS.length)],
  };
}
