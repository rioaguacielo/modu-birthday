import { router } from 'expo-router';
import { useMemo } from 'react';

import { ThemedText } from '@/components/themed-text';
import { BirthdayRow, Button, Card, Screen } from '@/components/ui';
import { useBirthdays } from '@/context/birthdays';
import { dDayLabel, nextOccurrence, sortByUpcoming } from '@/lib/birthday';

export default function HomeScreen() {
  const { ready, birthdays, profile } = useBirthdays();
  const upcoming = useMemo(() => sortByUpcoming(birthdays), [birthdays]);
  const today = upcoming.filter((x) => x.occurrence.daysLeft === 0);
  const soon = upcoming.filter((x) => x.occurrence.daysLeft > 0 && x.occurrence.daysLeft <= 30);
  const mine = profile ? nextOccurrence(profile) : null;

  return (
    <Screen title="모두의 생일" subtitle="소중한 사람들의 생일을 한곳에">
      {mine ? (
        <Card accent>
          <ThemedText type="smallBold" themeColor="accent">
            내 생일까지 {dDayLabel(mine.daysLeft)}
          </ThemedText>
        </Card>
      ) : null}

      {today.length > 0 ? (
        <Card accent>
          <ThemedText type="smallBold">오늘 생일이에요 🎂</ThemedText>
          {today.map(({ birthday, occurrence }) => (
            <BirthdayRow key={birthday.id} birthday={birthday} occurrence={occurrence} />
          ))}
        </Card>
      ) : null}

      <ThemedText type="smallBold">다가오는 생일 (30일 안)</ThemedText>
      {ready && soon.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          {birthdays.length === 0 ? '아직 등록한 생일이 없어요. 첫 생일을 추가해 보세요.' : '30일 안에 다가오는 생일이 없어요.'}
        </ThemedText>
      ) : null}
      {soon.map(({ birthday, occurrence }) => (
        <BirthdayRow key={birthday.id} birthday={birthday} occurrence={occurrence} />
      ))}

      <Button label="+ 생일 추가" onPress={() => router.push('/birthday')} />
    </Screen>
  );
}
