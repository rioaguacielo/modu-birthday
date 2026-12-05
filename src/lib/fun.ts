import { lunarToSolar, solarToLunar, startOfDay, type Birthday } from './birthday.ts';

type DateParts = Pick<Birthday, 'calendar' | 'month' | 'day' | 'year'>;

/** 서양 별자리 (양력 생일 기준, 국내에서 널리 쓰는 날짜 구간) */
const ZODIAC: { name: string; emoji: string; from: [number, number] }[] = [
  { name: '염소자리', emoji: '♑', from: [1, 1] },
  { name: '물병자리', emoji: '♒', from: [1, 20] },
  { name: '물고기자리', emoji: '♓', from: [2, 19] },
  { name: '양자리', emoji: '♈', from: [3, 21] },
  { name: '황소자리', emoji: '♉', from: [4, 20] },
  { name: '쌍둥이자리', emoji: '♊', from: [5, 21] },
  { name: '게자리', emoji: '♋', from: [6, 22] },
  { name: '사자자리', emoji: '♌', from: [7, 23] },
  { name: '처녀자리', emoji: '♍', from: [8, 23] },
  { name: '천칭자리', emoji: '♎', from: [9, 24] },
  { name: '전갈자리', emoji: '♏', from: [10, 23] },
  { name: '사수자리', emoji: '♐', from: [11, 23] },
  { name: '염소자리', emoji: '♑', from: [12, 25] },
];

export function zodiacOf(month: number, day: number): { name: string; emoji: string } {
  let found = ZODIAC[0];
  for (const z of ZODIAC) {
    if (month > z.from[0] || (month === z.from[0] && day >= z.from[1])) found = z;
  }
  return { name: found.name, emoji: found.emoji };
}

const ANIMALS = [
  { name: '쥐', emoji: '🐭' },
  { name: '소', emoji: '🐮' },
  { name: '호랑이', emoji: '🐯' },
  { name: '토끼', emoji: '🐰' },
  { name: '용', emoji: '🐲' },
  { name: '뱀', emoji: '🐍' },
  { name: '말', emoji: '🐴' },
  { name: '양', emoji: '🐑' },
  { name: '원숭이', emoji: '🐵' },
  { name: '닭', emoji: '🐔' },
  { name: '개', emoji: '🐶' },
  { name: '돼지', emoji: '🐷' },
];

/** 태어난 양력 날짜. 음력이면 출생 연도로 변환한다. 연도가 없으면 null. */
export function birthSolarDate(b: DateParts): Date | null {
  if (!b.year) return null;
  return b.calendar === 'lunar' ? lunarToSolar(b.year, b.month, b.day) : new Date(b.year, b.month - 1, b.day);
}

/** 띠. 음력 설을 기준으로 해가 바뀐다. 출생 연도가 있어야 알 수 있다. */
export function animalOf(b: DateParts): { name: string; emoji: string } | null {
  if (!b.year) return null;
  let lunarYear = b.year;
  if (b.calendar === 'solar') {
    const l = solarToLunar(new Date(b.year, b.month - 1, b.day));
    if (!l) return null;
    lunarYear = l.year;
  }
  return ANIMALS[(((lunarYear - 4) % 12) + 12) % 12];
}

/** 별자리. 양력 생일이면 바로, 음력이면 출생 연도로 양력 날짜를 구해야 한다. */
export function zodiacOfBirthday(b: DateParts): { name: string; emoji: string } | null {
  if (b.calendar === 'solar') return zodiacOf(b.month, b.day);
  const solar = birthSolarDate(b);
  return solar ? zodiacOf(solar.getMonth() + 1, solar.getDate()) : null;
}

/** 태어난 날부터 오늘까지 며칠째인지 (태어난 날 = 1일째) */
export function daysAlive(b: DateParts, today = new Date()): number | null {
  const born = birthSolarDate(b);
  if (!born) return null;
  const diff = Math.round((startOfDay(today).getTime() - born.getTime()) / 86_400_000);
  return diff >= 0 ? diff + 1 : null;
}

/** 우리나라 인구를 365.25일로 나눈 대략의 같은 생일 인구 (약 5,100만 명 기준 추정) */
export const SAME_BIRTHDAY_ESTIMATE = '약 14만 명';
