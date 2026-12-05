import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Birthday, BirthdayInput } from '@/lib/birthday';

const BIRTHDAYS_KEY = 'modu.birthdays.v1';
const PROFILE_KEY = 'modu.profile.v1';

/** 내 생일 정보. 미니홈과 생일 라운지의 기준이 된다. */
export type Profile = BirthdayInput;

interface BirthdaysContextValue {
  ready: boolean;
  birthdays: Birthday[];
  profile: Profile | null;
  addBirthday: (input: BirthdayInput) => Birthday;
  updateBirthday: (id: string, input: BirthdayInput) => void;
  removeBirthday: (id: string) => void;
  saveProfile: (profile: Profile) => void;
}

const BirthdaysContext = createContext<BirthdaysContextValue | null>(null);

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function BirthdaysProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [rawList, rawProfile] = await Promise.all([
          AsyncStorage.getItem(BIRTHDAYS_KEY),
          AsyncStorage.getItem(PROFILE_KEY),
        ]);
        if (rawList) setBirthdays(JSON.parse(rawList));
        if (rawProfile) setProfile(JSON.parse(rawProfile));
      } catch (e) {
        console.warn('저장된 생일을 불러오지 못했습니다', e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const persistList = useCallback((next: Birthday[]) => {
    setBirthdays(next);
    AsyncStorage.setItem(BIRTHDAYS_KEY, JSON.stringify(next)).catch((e) =>
      console.warn('생일을 저장하지 못했습니다', e),
    );
  }, []);

  const addBirthday = useCallback(
    (input: BirthdayInput) => {
      const created: Birthday = { ...input, id: makeId(), createdAt: Date.now() };
      persistList([...birthdays, created]);
      return created;
    },
    [birthdays, persistList],
  );

  const updateBirthday = useCallback(
    (id: string, input: BirthdayInput) => {
      persistList(birthdays.map((b) => (b.id === id ? { ...b, ...input } : b)));
    },
    [birthdays, persistList],
  );

  const removeBirthday = useCallback(
    (id: string) => persistList(birthdays.filter((b) => b.id !== id)),
    [birthdays, persistList],
  );

  const saveProfile = useCallback((next: Profile) => {
    setProfile(next);
    AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(next)).catch((e) =>
      console.warn('내 정보를 저장하지 못했습니다', e),
    );
  }, []);

  const value = useMemo(
    () => ({ ready, birthdays, profile, addBirthday, updateBirthday, removeBirthday, saveProfile }),
    [ready, birthdays, profile, addBirthday, updateBirthday, removeBirthday, saveProfile],
  );

  return <BirthdaysContext.Provider value={value}>{children}</BirthdaysContext.Provider>;
}

export function useBirthdays(): BirthdaysContextValue {
  const ctx = useContext(BirthdaysContext);
  if (!ctx) throw new Error('useBirthdays는 BirthdaysProvider 안에서만 쓸 수 있습니다.');
  return ctx;
}
