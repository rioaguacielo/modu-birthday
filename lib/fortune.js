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

// 별점(1~5)마다 한 줄 풀이. 점수와 별점의 이유를 짧게 보여 준다
const PART_NOTES = {
  '사랑': ['서운한 말이 오가기 쉬워요. 한 박자 쉬고 말해요', '기대보다 잔잔한 날이에요. 먼저 안부를 건네 봐요', '무난한 하루예요. 작은 칭찬 한마디가 힘이 돼요', '마음이 잘 통해요. 미뤄 둔 연락을 해 봐요', '고백·화해에 좋은 날이에요. 표현할수록 좋아져요'],
  '돈': ['충동구매를 조심해요. 장바구니는 내일 다시 봐요', '나가는 돈이 많을 수 있어요. 지출을 한 번 점검해요', '들어오고 나가는 게 비슷해요. 계획대로 쓰면 충분해요', '작은 이득이 생길 수 있어요. 할인·적립을 챙겨요', '금전운이 좋아요. 미뤄 둔 정리나 저축을 시작해요'],
  '일·공부': ['집중이 잘 안 돼요. 할 일을 작게 나눠요', '실수가 생기기 쉬워요. 한 번 더 확인해요', '평소만큼 해내는 날이에요. 꾸준함이 답이에요', '머리가 잘 돌아가요. 어려운 일을 먼저 해요', '성과가 눈에 보여요. 새 일을 시작하기 좋아요'],
  '건강': ['몸이 쉬고 싶어 해요. 오늘은 일찍 자요', '피곤이 쌓였어요. 물을 자주 마셔요', '무난해요. 가벼운 산책이면 충분해요', '컨디션이 좋아요. 운동하기 좋은 날이에요', '기운이 넘쳐요. 미뤄 둔 운동을 시작해요'],
};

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
  for (const p of parts) p.note = PART_NOTES[p.label][p.stars - 1];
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
