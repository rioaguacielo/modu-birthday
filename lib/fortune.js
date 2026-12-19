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

// ---------- 새해 운세 (한 해 동안 같은 결과) ----------
const YEAR_NOTES = {
  '사랑': ['혼자만의 시간이 필요한 해예요. 나를 먼저 챙겨요', '오해가 생기기 쉬워요. 말보다 행동으로 보여 줘요', '잔잔하게 이어지는 해예요. 기념일을 잘 챙겨요', '새 인연이 들어오는 해예요. 모임에 자주 나가 봐요', '사랑운이 활짝 피는 해예요. 마음을 아끼지 말고 표현해요'],
  '돈': ['큰 지출은 한 번 더 생각해요. 비상금을 먼저 만들어요', '나가는 돈이 많아요. 고정 지출부터 줄여 봐요', '벌고 쓰는 균형이 맞는 해예요. 꾸준히 모으면 돼요', '부수입이 생길 수 있어요. 작은 기회도 놓치지 마요', '재물운이 좋은 해예요. 미뤄 둔 목돈 계획을 세워요'],
  '일·공부': ['쉬어 가는 해예요. 기본기를 다지면 내년이 편해요', '변화가 많아요. 계획을 짧게 나눠 세워요', '한 걸음씩 나아가는 해예요. 꾸준함이 무기예요', '인정받는 해예요. 손 들고 먼저 나서 봐요', '크게 도약하는 해예요. 새 도전을 시작하기 좋아요'],
  '건강': ['몸이 신호를 보내요. 건강검진을 꼭 받아요', '무리하기 쉬운 해예요. 잠을 충분히 자요', '무난한 해예요. 걷기 같은 가벼운 운동을 이어 가요', '몸이 가벼워지는 해예요. 새 운동을 시작해 봐요', '기운이 넘치는 해예요. 미뤄 둔 목표에 도전해요'],
};
const YEAR_WORDS = ['시작', '성장', '여유', '도약', '인연', '정리', '도전', '행운', '균형', '결실', '용기', '전환'];
const YEAR_LINES = [
  '작은 결심 하나가 한 해를 바꿔요.',
  '천천히 가도 멈추지만 않으면 돼요.',
  '반가운 소식이 예상보다 빨리 찾아와요.',
  '내가 먼저 웃으면 좋은 사람이 모여요.',
  '미뤄 둔 일을 끝내는 순간 길이 열려요.',
  '익숙한 곳에서 새로운 기회를 만나요.',
  '올해는 나를 믿어도 되는 해예요.',
  '함께하는 사람 덕분에 더 멀리 가요.',
];

/** 새해 운세: 생일과 해(year)로 정해지는 재미용 결과 */
export function yearFortune(profile, year) {
  const r = rng(hash(`Y${year}|${profile.calendar}|${profile.month}|${profile.day}|${profile.year ?? ''}`));
  const stars = () => 2 + Math.floor(r() * 4); // 새해 운세는 2~5개로 너무 나쁘지 않게
  const parts = ['사랑', '돈', '일·공부', '건강'].map((label) => {
    const s = stars();
    return { label, stars: s, note: YEAR_NOTES[label][s - 1] };
  });
  const avg = parts.reduce((s, p) => s + p.stars, 0) / parts.length;
  const months = [...Array(12)].map((_, i) => i + 1);
  for (let i = months.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [months[i], months[j]] = [months[j], months[i]]; }
  return {
    year,
    score: Math.min(99, Math.round(48 + avg * 9 + r() * 6)),
    parts,
    word: YEAR_WORDS[Math.floor(r() * YEAR_WORDS.length)],
    line: YEAR_LINES[Math.floor(r() * YEAR_LINES.length)],
    good: months.slice(0, 2).sort((a, b) => a - b),
    care: months[2],
  };
}

/** 지금 보여 줄 새해 운세의 해: 12월엔 다음 해, 1~2월엔 올해. 그 밖에는 보여 주지 않는다 */
export function newYearTarget(today = new Date()) {
  const m = today.getMonth() + 1;
  if (m === 12) return today.getFullYear() + 1;
  if (m <= 2) return today.getFullYear();
  return null;
}
