import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, EmptyState, GradientCard, Icon, Pill, Screen, textStyles } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBirthdays } from '@/context/birthdays';
import { useTheme } from '@/hooks/use-theme';
import { dDayLabel, formatBirthday, formatSolarDate, nextOccurrence } from '@/lib/birthday';

export default function MeScreen() {
  const theme = useTheme();
  const { profile } = useBirthdays();
  const editMe = () => router.push({ pathname: '/birthday', params: { me: '1' } });

  if (!profile) {
    return (
      <Screen eyebrow="나만의 생일 페이지" title="내 미니홈">
        <EmptyState
          ios="gift.fill"
          md="redeem"
          title="내 생일을 등록해 주세요"
          description="생일 페이지를 만들고 친구들의 축하를 모아 보세요."
          action="내 생일 등록하기"
          onAction={editMe}
        />
      </Screen>
    );
  }

  const occ = nextOccurrence(profile);
  return (
    <Screen eyebrow="나만의 생일 페이지" title="내 미니홈">
      <GradientCard>
        <View style={styles.profileTop}>
          <View style={styles.bigAvatar}>
            <Text style={styles.bigAvatarText}>{profile.name.charAt(0)}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={textStyles.heroTitle}>{profile.name}</Text>
            <Text style={textStyles.heroSub}>{formatBirthday(profile)}</Text>
          </View>
        </View>
        {occ ? (
          <View style={styles.dday}>
            <Text style={textStyles.heroBig}>{dDayLabel(occ.daysLeft)}</Text>
            <Text style={textStyles.heroSub}>
              {occ.date.getFullYear()}년 {formatSolarDate(occ.date)}
              {occ.age !== undefined ? ` · ${occ.age}번째 생일` : ''}
            </Text>
          </View>
        ) : null}
      </GradientCard>

      <Feature
        ios="text.bubble.fill"
        md="forum"
        title="방명록"
        description="친구들이 남긴 축하 메시지가 쌓여요"
        color={theme.accent}
      />
      <Feature
        ios="heart.fill"
        md="favorite"
        title="위시리스트"
        description="받고 싶은 선물을 담아 두세요"
        color={theme.accent}
      />

      <Button label="내 생일 수정" variant="secondary" onPress={editMe} />
    </Screen>
  );
}

function Feature({ ios, md, title, description, color }: { ios: string; md: string; title: string; description: string; color: string }) {
  const theme = useTheme();
  return (
    <Card style={styles.feature}>
      <View style={[styles.featureIcon, { backgroundColor: theme.accentSoft }]}>
        <Icon ios={ios} md={md} size={20} color={color} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.featureTitle, { color: theme.text }]}>{title}</Text>
        <ThemedText type="small" themeColor="textSecondary">
          {description}
        </ThemedText>
      </View>
      <Pill label="준비 중" />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  bigAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigAvatarText: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  dday: { marginTop: Spacing.three },
  feature: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  featureIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 16, fontWeight: '700' },
});
