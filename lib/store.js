// 생일 목록과 내 정보 저장 (이 기기 브라우저 안에만 저장)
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

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('저장하지 못했습니다', e);
  }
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
