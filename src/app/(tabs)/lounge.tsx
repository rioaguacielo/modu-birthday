import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Screen } from '@/components/ui';
import { useBirthdays } from '@/context/birthdays';

/** 같은 날 태어난 사람들의 공간. 회원 간 연결은 서버 연결(4단계) 뒤에 열린다. */
export default function LoungeScreen() {
  const { profile, birthdays } = useBirthdays();

  if (!profile) {
    return (
      <Screen title="생일 라운지" subtitle="나와 생일이 같은 사람들이 모이는 곳">
        <ThemedText themeColor="textSecondary">내 생일을 먼저 등록하면 라운지에 들어갈 수 있어요.</ThemedText>
        <Button label="내 생일 등록하기" onPress={() => router.push({ pathname: '/birthday', params: { me: '1' } })} />
      </Screen>
    );
  }

  const sameDay = birthdays.filter(
    (b) => b.calendar === profile.calendar && b.month === profile.month && b.day === profile.day,
  );
  const label = `${profile.calendar === 'lunar' ? '음력 ' : ''}${profile.month}월 ${profile.day}일`;

  return (
    <Screen title={`${label}생 라운지`} subtitle="나와 생일이 같은 사람들이 모이는 곳">
      <Card accent>
        <ThemedText type="smallBold">곧 열려요</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          회원 가입과 서버가 연결되면 {label}에 태어난 다른 회원들과 축하를 나눌 수 있어요.
        </ThemedText>
      </Card>
      <ThemedText type="smallBold">내 목록에서 생일이 같은 사람</ThemedText>
      {sameDay.length === 0 ? (
        <ThemedText themeColor="textSecondary">아직 없어요.</ThemedText>
      ) : (
        sameDay.map((b) => <ThemedText key={b.id}>{b.name}</ThemedText>)
      )}
    </Screen>
  );
}
