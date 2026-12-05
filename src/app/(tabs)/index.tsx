import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import {
  BirthdayList,
  Button,
  Card,
  EmptyState,
  GradientCard,
  Icon,
  IconButton,
  Screen,
  SectionHeader,
  textStyles,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBirthdays } from '@/context/birthdays';
import { useTheme } from '@/hooks/use-theme';
import { dDayLabel, formatBirthday, formatSolarDate, nextOccurrence, sortByUpcoming } from '@/lib/birthday';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function HomeScreen() {
  const theme = useTheme();
  const { ready, birthdays, profile } = useBirthdays();
  const upcoming = useMemo(() => sortByUpcoming(birthdays), [birthdays]);
  const now = new Date();
  const todayLabel = `${now.getMonth() + 1}월 ${now.getDate()}일 ${WEEKDAYS[now.getDay()]}요일`;

  const todays = upcoming.filter((x) => x.occurrence.daysLeft === 0);
  const next = upcoming.find((x) => x.occurrence.daysLeft > 0);
  const soon = upcoming.filter((x) => x.occurrence.daysLeft <= 30).slice(0, 6);
  const thisMonth = upcoming.filter(
    (x) => x.occurrence.date.getMonth() === now.getMonth() && x.occurrence.date.getFullYear() === now.getFullYear(),
  ).length;
  const lunarCount = birthdays.filter((b) => b.calendar === 'lunar').length;
  const mine = profile ? nextOccurrence(profile) : null;
  const add = () => router.push('/birthday');

  return (
    <Screen eyebrow={todayLabel} title="모두의 생일" right={<IconButton ios="plus" md="add" label="생일 추가" onPress={add} />}>
      {/* 대표 카드: 오늘 생일 > 다음 생일 > 첫 등록 안내 */}
      {todays.length > 0 ? (
        <GradientCard>
          <Text style={textStyles.heroLabel}>오늘 생일이에요</Text>
          <Text style={textStyles.heroTitle}>{todays.map((x) => x.birthday.name).join(', ')} 🎉</Text>
          <Text style={textStyles.heroSub}>따뜻한 축하 한마디를 전해 보세요</Text>
        </GradientCard>
      ) : next ? (
        <GradientCard>
          <Text style={textStyles.heroLabel}>다음 생일</Text>
          <Text style={textStyles.heroBig}>{dDayLabel(next.occurrence.daysLeft)}</Text>
          <Text style={textStyles.heroTitle}>{next.birthday.name}</Text>
          <Text style={textStyles.heroSub}>
            {formatSolarDate(next.occurrence.date)}
            {next.birthday.calendar === 'lunar' ? ` · ${formatBirthday(next.birthday).replace(/ \d+년/, '')}` : ''}
          </Text>
        </GradientCard>
      ) : ready ? (
        <GradientCard>
          <Text style={textStyles.heroTitle}>소중한 사람의 생일을{'\n'}한곳에 모아 보세요</Text>
          <Text style={textStyles.heroSub}>음력 생일도 매년 양력으로 알려 드려요</Text>
          <View style={styles.heroAction}>
            <Button label="첫 생일 등록하기" variant="light" onPress={add} />
          </View>
        </GradientCard>
      ) : null}

      {/* 요약 숫자 */}
      {birthdays.length > 0 ? (
        <View style={styles.stats}>
          <Stat label="전체" value={birthdays.length} />
          <Stat label="이번 달" value={thisMonth} />
          <Stat label="음력 생일" value={lunarCount} />
        </View>
      ) : null}

      {/* 내 생일 */}
      <Pressable onPress={() => router.push(profile ? '/me' : { pathname: '/birthday', params: { me: '1' } })}>
        {({ pressed }) => (
          <Card style={[styles.mineCard, { opacity: pressed ? 0.7 : 1 }]}>
            <View style={[styles.mineIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon ios="gift.fill" md="redeem" size={22} color={theme.accent} />
            </View>
            <View style={styles.flex}>
              <ThemedText type="small" themeColor="textSecondary">
                {mine ? '내 생일까지' : '내 미니홈'}
              </ThemedText>
              <Text style={[styles.mineText, { color: theme.text }]}>
                {mine ? dDayLabel(mine.daysLeft) : '내 생일 등록하기'}
              </Text>
            </View>
            <Icon ios="chevron.right" md="chevron_right" size={16} color={theme.textSecondary} />
          </Card>
        )}
      </Pressable>

      {/* 다가오는 생일 */}
      {birthdays.length > 0 ? (
        <>
          <SectionHeader title="다가오는 생일" action="전체 보기" onAction={() => router.push('/calendar')} />
          {soon.length > 0 ? (
            <BirthdayList items={soon} />
          ) : (
            <EmptyState ios="calendar" md="calendar_month" title="30일 안에 생일이 없어요" />
          )}
        </>
      ) : null}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const theme = useTheme();
  return (
    <Card style={styles.stat}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <Text style={[styles.statValue, { color: theme.text }]}>
        {value}
        <Text style={[styles.statUnit, { color: theme.textSecondary }]}> 명</Text>
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroAction: { marginTop: Spacing.three },
  stats: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, gap: 2, paddingVertical: Spacing.three },
  statValue: { fontSize: 24, fontWeight: '800' },
  statUnit: { fontSize: 14, fontWeight: '600' },
  mineCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  mineIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  mineText: { fontSize: 17, fontWeight: '700' },
});
