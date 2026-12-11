// 생일 목록과 내 정보 저장 (이 기기에 저장, 로그인하면 서버에도 백업 → lib/sync.js)
const BIRTHDAYS_KEY = 'modu.birthdays.v1';
const PROFILE_KEY = 'modu.profile.v1';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const listeners = new Set();
/** 저장할 때마다 불린다(서버 백업용) */
export function onChange(f) { listeners.add(f); return () => listeners.delete(f); }

function write(key, value, silent = false) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('저장하지 못했습니다', e);
  }
  if (!silent) listeners.forEach((f) => f());
}

/** 서버에서 불러온 내용으로 바꾼다 */
export function replaceAll(profile, birthdays) {
  if (profile) write(PROFILE_KEY, profile, true);
  write(BIRTHDAYS_KEY, birthdays || [], true);
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getBirthdays() {
  return read(BIRTHDAYS_KEY, []);
}

export function getBirthday(id) {
  return getBirthdays().find((b) => b.id === id) ?? null;
}

export function addBirthday(input) {
  const created = { ...input, id: makeId(), createdAt: Date.now() };
  write(BIRTHDAYS_KEY, [...getBirthdays(), created]);
  return created;
}

export function updateBirthday(id, input) {
  write(BIRTHDAYS_KEY, getBirthdays().map((b) => (b.id === id ? { ...b, ...input } : b)));
}

export function removeBirthday(id) {
  write(BIRTHDAYS_KEY, getBirthdays().filter((b) => b.id !== id));
}

export function getProfile() {
  return read(PROFILE_KEY, null);
}

export function saveProfile(profile) {
  write(PROFILE_KEY, profile);
}
