import { router } from 'expo-router';
import { useMemo } from 'react';

import { BirthdayList, EmptyState, IconButton, Screen, SectionHeader } from '@/components/ui';
import { useBirthdays } from '@/context/birthdays';
import { sortByUpcoming } from '@/lib/birthday';

/** 다가오는 순서대로, 양력 월별로 묶어 보여준다. 음력은 올해 양력 날짜 기준. */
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
  const add = () => router.push('/birthday');

  return (
    <Screen
      eyebrow={`등록한 생일 ${birthdays.length}명`}
      title="생일 모음"
      right={<IconButton ios="plus" md="add" label="생일 추가" onPress={add} />}>
      {groups.length === 0 ? (
        <EmptyState
          ios="calendar"
          md="calendar_month"
          title="등록한 생일이 없어요"
          description="가족, 친구의 생일을 등록하면 달별로 모아 보여 드려요."
          action="생일 추가"
          onAction={add}
        />
      ) : null}
      {groups.map(([month, items]) => (
        <SectionGroup key={month} month={month} items={items} />
      ))}
    </Screen>
  );
}

function SectionGroup({ month, items }: { month: string; items: ReturnType<typeof sortByUpcoming> }) {
  return (
    <>
      <SectionHeader title={month} action={`${items.length}명`} />
      <BirthdayList items={items} />
    </>
  );
}
