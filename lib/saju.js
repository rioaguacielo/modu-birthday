// 사주(四柱) 계산: 입춘·절기 기준 년주·월주, 일진 기준 일주, 30분 늦춘 시(時) 기준 시주
// 태양 황경은 Meeus 「Astronomical Algorithms」 25장의 간이식(오차 약 0.01°, 시간으로 약 15분)으로 구한다.

export const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
export const STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
export const BRANCHES_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const ELEMENTS = ['목', '화', '토', '금', '수'];
const STEM_ELEMENT = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
/** 월 기준 절기: 입춘(315°)부터 30°마다. 0번째가 인월(寅月) */
export const JIEQI = ['입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한'];
export const HOURS = [
  '자시 (23:30~01:29)', '축시 (01:30~03:29)', '인시 (03:30~05:29)', '묘시 (05:30~07:29)',
  '진시 (07:30~09:29)', '사시 (09:30~11:29)', '오시 (11:30~13:29)', '미시 (13:30~15:29)',
  '신시 (15:30~17:29)', '유시 (17:30~19:29)', '술시 (19:30~21:29)', '해시 (21:30~23:29)',
];

const rad = (d) => (d * Math.PI) / 180;
const mod = (a, n) => ((a % n) + n) % n;

/** 그레고리력 날짜(정오가 아닌 0시 기준)의 율리우스일 */
function julianDay(y, m, d, hourUT = 0) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + hourUT / 24;
}

/** 율리우스일 시점의 태양 겉보기 황경(도) */
export function sunLongitude(jd) {
  const T = (jd - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = rad(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const omega = rad(125.04 - 1934.136 * T);
  return mod(L0 + C - 0.00569 - 0.00478 * Math.sin(omega), 360);
}

/** 한국 시간(KST) 날짜·시각 → 율리우스일 */
function jdKST(y, m, d, minutes) {
  return julianDay(y, m, d, minutes / 60 - 9);
}

/** 그 해 k번째 절기(0=입춘)가 드는 한국 시각을 Date(로컬 표기용 y,m,d,h,min)로 찾는다 */
export function jieqiTime(year, k) {
  const target = mod(315 + 30 * k, 360);
  // 입춘≈2월 4일, 이후 약 30.4일 간격. 소한(k=11)은 다음 해 1월 초
  let jd = jdKST(year, 2, 4, 0) + k * 30.44;
  for (let i = 0; i < 50; i++) {
    let diff = target - sunLongitude(jd);
    diff = mod(diff + 180, 360) - 180;
    if (Math.abs(diff) < 1e-6) break;
    jd += diff / 0.9856;
  }
  const kst = jd + 9 / 24 + 0.5;
  const Z = Math.floor(kst);
  const F = kst - Z;
  const alpha = Math.floor((Z - 1867216.25) / 36524.25);
  const A = Z + 1 + alpha - Math.floor(alpha / 4);
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const day = B - D - Math.floor(30.6001 * E);
  const month = E < 14 ? E - 1 : E - 13;
  const y = month > 2 ? C - 4716 : C - 4715;
  const mins = Math.round(F * 1440);
  return { year: y, month, day, hour: Math.floor(mins / 60), minute: mins % 60 };
}

const pillar = (i) => ({ stem: mod(i, 10), branch: mod(i, 12) });

/**
 * 사주 네 기둥을 구한다.
 * @param {{year:number, month:number, day:number}} solar 양력 생년월일
 * @param {number|null} minutes 태어난 시각(자정부터 분). 모르면 null
 */
export function sajuPillars(solar, minutes = null) {
  const { year: y, month: m, day: d } = solar;
  const t = minutes ?? 12 * 60;
  const lon = sunLongitude(jdKST(y, m, d, t));
  const monthIndex = Math.floor(mod(lon - 315, 360) / 30); // 0=인월 … 11=축월
  const sajuYear = m <= 2 && monthIndex >= 10 ? y - 1 : y;
  const yearP = pillar(sajuYear - 4);
  const firstMonthStem = (yearP.stem % 5) * 2 + 2;
  const monthP = { stem: mod(firstMonthStem + monthIndex, 10), branch: mod(2 + monthIndex, 12) };

  // 23:30 이후는 다음 날 자시로 본다
  const nextDay = minutes !== null && minutes >= 23 * 60 + 30;
  const jdn = Math.floor(julianDay(y, m, d) + 0.5) + (nextDay ? 1 : 0);
  const dayP = pillar(jdn - 11); // 1949-10-01 = 갑자일

  let hourP = null;
  if (minutes !== null) {
    const branch = Math.floor(mod(minutes - (23 * 60 + 30), 1440) / 120);
    hourP = { stem: mod((dayP.stem % 5) * 2 + branch, 10), branch };
  }

  // 절기 바로 앞뒤(하루 안)에 태어났는지: 시간을 모르면 결과가 달라질 수 있음
  const lonDiff = mod(lon - 315, 30);
  const nearTerm = lonDiff < 1 || lonDiff > 29;

  return { year: yearP, month: monthP, day: dayP, hour: hourP, nearTerm, monthIndex };
}

export const pillarName = (p) => `${STEMS[p.stem]}${BRANCHES[p.branch]}`;
export const pillarHanja = (p) => `${STEMS_HANJA[p.stem]}${BRANCHES_HANJA[p.branch]}`;
export const stemElement = (s) => STEM_ELEMENT[s];
export const branchElement = (b) => BRANCH_ELEMENT[b];

/** 오행 개수 [목,화,토,금,수] */
export function elementCounts(p) {
  const counts = [0, 0, 0, 0, 0];
  for (const x of [p.year, p.month, p.day, p.hour]) {
    if (!x) continue;
    counts[STEM_ELEMENT[x.stem]]++;
    counts[BRANCH_ELEMENT[x.branch]]++;
  }
  return counts;
}
