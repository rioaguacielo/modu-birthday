import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AdBanner } from '@/components/ad-banner';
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
import { SAME_BIRTHDAY_ESTIMATE } from '@/lib/fun';
import { shareApp } from '@/lib/share';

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

  const myLabel = profile ? `${profile.calendar === 'lunar' ? '음력 ' : ''}${profile.month}월 ${profile.day}일` : '';

  return (
    <Screen eyebrow={todayLabel} title="모두의 생일" right={<IconButton ios="plus" md="add" label="생일 추가" onPress={add} />}>
      {/* 대표 카드: 오늘 생일 > 다음 생일 > 첫 등록 안내 */}
      {todays.length > 0 ? (
        <GradientCard deco="🎂">
          <Text style={textStyles.heroLabel}>오늘 생일이에요</Text>
          <Text style={textStyles.heroBig}>D-DAY</Text>
          <Text style={textStyles.heroTitle}>{todays.map((x) => x.birthday.name).join(', ')} 🎉</Text>
          <Text style={textStyles.heroSub}>따뜻한 축하 한마디를 전해 보세요</Text>
        </GradientCard>
      ) : next ? (
        <GradientCard deco="🎁">
          <Text style={textStyles.heroLabel}>다음 생일</Text>
          <Text style={textStyles.heroBig}>{dDayLabel(next.occurrence.daysLeft)}</Text>
          <Text style={textStyles.heroTitle}>{next.birthday.name}</Text>
          <Text style={textStyles.heroSub}>
            {formatSolarDate(next.occurrence.date)}
            {next.birthday.calendar === 'lunar' ? ` · ${formatBirthday(next.birthday).replace(/ \d+년/, '')}` : ''}
            {next.occurrence.age !== undefined ? ` · ${next.occurrence.age}번째 생일` : ''}
          </Text>
        </GradientCard>
      ) : ready ? (
        <GradientCard deco="🎈">
          <Text style={textStyles.heroTitle}>소중한 사람 생일,{'\n'}이제 놓치지 마세요</Text>
          <View style={styles.points}>
            {['음력 생일을 매년 양력 날짜로', '다가오는 생일을 D-day로 한눈에', '나와 생일이 같은 사람 찾기'].map((t) => (
              <Text key={t} style={textStyles.heroSub}>
                ✓ {t}
              </Text>
            ))}
          </View>
          <View style={styles.heroAction}>
            <Button label="첫 생일 등록하기" variant="light" onPress={add} />
          </View>
        </GradientCard>
      ) : null}

      {/* 요약 숫자 */}
      {birthdays.length > 0 ? (
        <View style={styles.stats}>
          <Stat emoji="🎉" label="전체" value={birthdays.length} />
          <Stat emoji="📅" label="이번 달" value={thisMonth} />
          <Stat emoji="🌙" label="음력" value={lunarCount} />
        </View>
      ) : null}

      {/* 같은 생일 후킹 */}
      <LinkCard
        emoji="👯"
        label={profile ? `${myLabel}에 태어난 사람` : '궁금하지 않으세요?'}
        title={profile ? `우리나라에 ${SAME_BIRTHDAY_ESTIMATE}` : '나와 생일이 같은 사람은 몇 명?'}
        note={profile ? '인구 ÷ 365 추정 · 생일 라운지에서 만나요' : '내 생일 등록하고 확인하기'}
        onPress={() => router.push(profile ? '/lounge' : { pathname: '/birthday', params: { me: '1' } })}
      />

      {/* 내 생일 */}
      <LinkCard
        emoji="🎁"
        label={mine ? '내 생일까지' : '내 미니홈'}
        title={mine ? dDayLabel(mine.daysLeft) : '내 생일 등록하기'}
        onPress={() => router.push(profile ? '/me' : { pathname: '/birthday', params: { me: '1' } })}
      />

      {/* 광고 */}
      <AdBanner />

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

      {/* 친구 초대 */}
      <Pressable onPress={() => shareApp().catch(() => {})}>
        {({ pressed }) => (
          <Card style={[styles.invite, { backgroundColor: theme.accentSoft, opacity: pressed ? 0.7 : 1 }]}>
            <Text style={styles.inviteEmoji}>💌</Text>
            <View style={styles.flex}>
              <Text style={[styles.linkTitle, { color: theme.text }]}>친구에게 모두의 생일 알려주기</Text>
              <ThemedText type="small" themeColor="textSecondary">
                친구가 가입하면 서로의 생일을 챙길 수 있어요
              </ThemedText>
            </View>
            <Icon ios="square.and.arrow.up" md="share" size={20} color={theme.accent} />
          </Card>
        )}
      </Pressable>
    </Screen>
  );
}

function LinkCard({
  emoji,
  label,
  title,
  note,
  onPress,
}: {
  emoji: string;
  label: string;
  title: string;
  note?: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <Card style={[styles.linkCard, { opacity: pressed ? 0.7 : 1 }]}>
          <View style={[styles.linkIcon, { backgroundColor: theme.accentSoft }]}>
            <Text style={styles.linkEmoji}>{emoji}</Text>
          </View>
          <View style={styles.flex}>
            <ThemedText type="small" themeColor="textSecondary">
              {label}
            </ThemedText>
            <Text style={[styles.linkTitle, { color: theme.text }]}>{title}</Text>
            {note ? (
              <Text style={[styles.linkNote, { color: theme.accent }]}>{note}</Text>
            ) : null}
          </View>
          <Icon ios="chevron.right" md="chevron_right" size={16} color={theme.textSecondary} />
        </Card>
      )}
    </Pressable>
  );
}

function Stat({ emoji, label, value }: { emoji: string; label: string; value: number }) {
  const theme = useTheme();
  return (
    <Card style={styles.stat}>
      <ThemedText type="small" themeColor="textSecondary">
        {emoji} {label}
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
  points: { marginTop: Spacing.two, gap: 2 },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  linkIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  linkEmoji: { fontSize: 24 },
  linkTitle: { fontSize: 17, fontWeight: '800' },
  linkNote: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  invite: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  inviteEmoji: { fontSize: 30 },
});
