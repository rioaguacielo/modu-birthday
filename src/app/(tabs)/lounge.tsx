import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar, Card, EmptyState, GradientCard, Icon, Pill, Screen, SectionHeader, textStyles } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBirthdays } from '@/context/birthdays';
import { useTheme } from '@/hooks/use-theme';
import { SAME_BIRTHDAY_ESTIMATE } from '@/lib/fun';

/** 같은 날 태어난 사람들의 공간. 회원 간 연결은 서버 연결(4단계) 뒤에 열린다. */
export default function LoungeScreen() {
  const theme = useTheme();
  const { profile, birthdays } = useBirthdays();

  if (!profile) {
    return (
      <Screen eyebrow="나와 생일이 같은 사람들" title="생일 라운지">
        <EmptyState
          ios="person.3.fill"
          md="groups"
          title="내 생일을 먼저 알려 주세요"
          description="같은 날 태어난 사람들이 모인 라운지로 안내해 드려요."
          action="내 생일 등록하기"
          onAction={() => router.push({ pathname: '/birthday', params: { me: '1' } })}
        />
      </Screen>
    );
  }

  const sameDay = birthdays.filter(
    (b) => b.calendar === profile.calendar && b.month === profile.month && b.day === profile.day,
  );
  const label = `${profile.calendar === 'lunar' ? '음력 ' : ''}${profile.month}월 ${profile.day}일`;

  return (
    <Screen eyebrow="나와 생일이 같은 사람들" title="생일 라운지">
      <GradientCard deco="👯">
        <Text style={textStyles.heroLabel}>내 라운지</Text>
        <Text style={textStyles.heroTitle}>{label}생 모임</Text>
        <Text style={textStyles.heroSub}>우리나라에 {SAME_BIRTHDAY_ESTIMATE}이 같은 날 태어났어요 (추정)</Text>
      </GradientCard>

      <Card style={styles.soon}>
        <Icon ios="sparkles" md="celebration" size={22} color={theme.accent} />
        <View style={styles.flex}>
          <Text style={[styles.soonTitle, { color: theme.text }]}>라운지는 곧 열려요</Text>
          <ThemedText type="small" themeColor="textSecondary">
            회원 가입이 열리면 같은 날 태어난 회원들을 만날 수 있어요.
          </ThemedText>
        </View>
        <Pill label="준비 중" />
      </Card>

      <SectionHeader title="내 목록 속 생일 친구" />
      {sameDay.length === 0 ? (
        <EmptyState ios="person.2" md="group" title="아직 없어요" description={`${label}에 태어난 사람을 등록하면 여기에 보여요.`} />
      ) : (
        <Card>
          {sameDay.map((b) => (
            <View key={b.id} style={styles.friend}>
              <Avatar name={b.name} size={36} />
              <Text style={[styles.friendName, { color: theme.text }]}>{b.name}</Text>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  soon: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  soonTitle: { fontSize: 16, fontWeight: '700' },
  friend: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.one },
  friendName: { fontSize: 16, fontWeight: '600' },
});
