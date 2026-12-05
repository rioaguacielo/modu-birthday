import KoreanLunarCalendar from 'korean-lunar-calendar';

export type CalendarType = 'solar' | 'lunar';

export interface Birthday {
  id: string;
  name: string;
  relation?: string;
  calendar: CalendarType;
  month: number;
  day: number;
  /** 출생 연도 (선택). 있으면 나이를 계산한다. */
  year?: number;
  memo?: string;
  createdAt: number;
}

export type BirthdayInput = Omit<Birthday, 'id' | 'createdAt'>;

const DAY_MS = 24 * 60 * 60 * 1000;

/** 날짜에서 시간을 버리고 자정으로 맞춘다. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInSolarMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** 입력한 월·일이 올바른지 검사한다. 틀리면 이유를, 맞으면 null을 돌려준다. */
export function validateDate(calendar: CalendarType, month: number, day: number): string | null {
  if (!Number.isInteger(month) || month < 1 || month > 12) return '월은 1~12 사이로 입력해 주세요.';
  const maxDay = calendar === 'lunar' ? 30 : daysInSolarMonth(2000, month); // 2000년은 윤년이라 2월 29일 허용
  if (!Number.isInteger(day) || day < 1 || day > maxDay) return `일은 1~${maxDay} 사이로 입력해 주세요.`;
  return null;
}

/**
 * 음력 (lunarYear, month, day)를 양력 날짜로 바꾼다.
 * 윤달 생일은 관례대로 평달 같은 날짜에 챙긴다.
 * 그해 그 달에 30일이 없으면 29일로 당긴다.
 */
export function lunarToSolar(lunarYear: number, month: number, day: number): Date | null {
  const cal = new KoreanLunarCalendar();
  for (let d = day; d >= Math.max(1, day - 1); d--) {
    if (cal.setLunarDate(lunarYear, month, d, false)) {
      const s = cal.getSolarCalendar();
      return new Date(s.year, s.month - 1, s.day);
    }
  }
  return null;
}

/** 양력 날짜를 음력으로 바꾼다. */
export function solarToLunar(date: Date): { year: number; month: number; day: number; leap: boolean } | null {
  const cal = new KoreanLunarCalendar();
  if (!cal.setSolarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())) return null;
  const l = cal.getLunarCalendar();
  return { year: l.year, month: l.month, day: l.day, leap: l.intercalation ?? false };
}

/** 양력 생일의 해당 연도 날짜. 윤년이 아닌 해의 2월 29일생은 2월 28일로 챙긴다. */
function solarForYear(year: number, month: number, day: number): Date {
  if (month === 2 && day === 29 && !isLeapYear(year)) return new Date(year, 1, 28);
  return new Date(year, month - 1, day);
}

export interface Occurrence {
  /** 다가오는 생일의 양력 날짜 */
  date: Date;
  /** 오늘부터 남은 날 수 (오늘이면 0) */
  daysLeft: number;
  /** 그 생일에 맞는 만 나이 (출생 연도가 없으면 undefined) */
  age?: number;
}

/** 오늘 또는 그 뒤로 가장 가까운 생일을 구한다. */
export function nextOccurrence(b: Pick<Birthday, 'calendar' | 'month' | 'day' | 'year'>, today = new Date()): Occurrence | null {
  const base = startOfDay(today);
  const candidates: { date: Date; birthdayYear: number }[] = [];
  const y = base.getFullYear();

  // 음력 12월생은 양력으로 다음 해 1~2월이 될 수 있어 앞뒤 해를 함께 본다.
  for (const year of [y - 1, y, y + 1]) {
    const date = b.calendar === 'lunar' ? lunarToSolar(year, b.month, b.day) : solarForYear(year, b.month, b.day);
    if (date && date >= base) candidates.push({ date, birthdayYear: year });
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, c) => a.date.getTime() - c.date.getTime());
  const { date, birthdayYear } = candidates[0];
  const daysLeft = Math.round((date.getTime() - base.getTime()) / DAY_MS);
  const age = b.year ? birthdayYear - b.year : undefined;
  return { date, daysLeft, age: age !== undefined && age >= 0 ? age : undefined };
}

export function dDayLabel(daysLeft: number): string {
  return daysLeft === 0 ? 'D-DAY' : `D-${daysLeft}`;
}

export function formatBirthday(b: Pick<Birthday, 'calendar' | 'month' | 'day' | 'year'>): string {
  const prefix = b.calendar === 'lunar' ? '음력' : '양력';
  const yearPart = b.year ? `${b.year}년 ` : '';
  return `${prefix} ${yearPart}${b.month}월 ${b.day}일`;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function formatSolarDate(date: Date): string {
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;
}

/** 다가오는 순서로 정렬한다. */
export function sortByUpcoming<T extends Birthday>(list: T[], today = new Date()): { birthday: T; occurrence: Occurrence }[] {
  return list
    .map((birthday) => ({ birthday, occurrence: nextOccurrence(birthday, today) }))
    .filter((x): x is { birthday: T; occurrence: Occurrence } => x.occurrence !== null)
    .sort((a, b) => a.occurrence.daysLeft - b.occurrence.daysLeft || a.birthday.name.localeCompare(b.birthday.name, 'ko'));
}
