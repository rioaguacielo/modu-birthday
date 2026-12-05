import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Screen } from '@/components/ui';
import { useBirthdays } from '@/context/birthdays';
import { dDayLabel, formatBirthday, formatSolarDate, nextOccurrence } from '@/lib/birthday';

export default function MeScreen() {
  const { profile } = useBirthdays();
  const editMe = () => router.push({ pathname: '/birthday', params: { me: '1' } });

  if (!profile) {
    return (
      <Screen title="내 미니홈" subtitle="내 생일 페이지">
        <ThemedText themeColor="textSecondary">내 생일을 등록하고 나만의 생일 페이지를 만들어 보세요.</ThemedText>
        <Button label="내 생일 등록하기" onPress={editMe} />
      </Screen>
    );
  }

  const occ = nextOccurrence(profile);
  return (
    <Screen title={`${profile.name}의 미니홈`} subtitle={formatBirthday(profile)}>
      {occ ? (
        <Card accent>
          <ThemedText type="subtitle" themeColor="accent">
            {dDayLabel(occ.daysLeft)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            다음 생일 {occ.date.getFullYear()}년 {formatSolarDate(occ.date)}
            {occ.age !== undefined ? ` · ${occ.age}번째 생일` : ''}
          </ThemedText>
        </Card>
      ) : null}
      <Card>
        <ThemedText type="smallBold">방명록</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          친구들이 남긴 축하 메시지가 여기에 쌓여요. (서버 연결 후 열림)
        </ThemedText>
      </Card>
      <Card>
        <ThemedText type="smallBold">위시리스트</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">받고 싶은 선물을 담아 두세요. (준비 중)</ThemedText>
      </Card>
      <Button label="내 생일 수정" variant="secondary" onPress={editMe} />
    </Screen>
  );
}
