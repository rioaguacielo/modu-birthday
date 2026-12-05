import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BirthdayRow, Button, Screen } from '@/components/ui';
import { useBirthdays } from '@/context/birthdays';
import { sortByUpcoming } from '@/lib/birthday';

/** 다가오는 순서대로, 양력 월별로 묶어 보여준다. */
export default function CalendarScreen() {
  const { birthdays } = useBirthdays();
  const groups = useMemo(() => {
    const map = new Map<string, ReturnType<typeof sortByUpcoming>>();
    for (const item of sortByUpcoming(birthdays)) {
      const d = item.occurrence.date;
      const key = `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()];
  }, [birthdays]);

  return (
    <Screen title="생일 모음" subtitle={`등록한 생일 ${birthdays.length}개 · 음력은 올해 양력 날짜로 보여요`}>
      {groups.length === 0 ? (
        <ThemedText themeColor="textSecondary">등록한 생일이 없어요.</ThemedText>
      ) : null}
      {groups.map(([month, items]) => (
        <View key={month}>
          <ThemedText type="smallBold" themeColor="accent">
            {month}
          </ThemedText>
          {items.map(({ birthday, occurrence }) => (
            <BirthdayRow key={birthday.id} birthday={birthday} occurrence={occurrence} />
          ))}
        </View>
      ))}
      <Button label="+ 생일 추가" onPress={() => router.push('/birthday')} />
    </Screen>
  );
}
