import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, EmptyState, GradientCard, Icon, Pill, Screen, textStyles } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBirthdays } from '@/context/birthdays';
import { useTheme } from '@/hooks/use-theme';
import { dDayLabel, formatBirthday, formatSolarDate, nextOccurrence } from '@/lib/birthday';
import { animalOf, daysAlive, zodiacOfBirthday } from '@/lib/fun';
import { shareMyBirthday } from '@/lib/share';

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
  const zodiac = zodiacOfBirthday(profile);
  const animal = animalOf(profile);
  const alive = daysAlive(profile);
  const facts = [
    zodiac && { emoji: zodiac.emoji, value: zodiac.name, label: '별자리' },
    animal && { emoji: animal.emoji, value: `${animal.name}띠`, label: '띠' },
    alive && { emoji: '🌱', value: `${alive.toLocaleString('ko-KR')}일째`, label: '태어난 지' },
  ].filter((f): f is { emoji: string; value: string; label: string } => !!f);

  return (
    <Screen eyebrow="나만의 생일 페이지" title="내 미니홈">
      <GradientCard deco="🥳">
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

      <View style={styles.facts}>
        {facts.map((f) => (
          <Card key={f.label} style={styles.fact}>
            <Text style={styles.factEmoji}>{f.emoji}</Text>
            <Text style={[styles.factValue, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {f.value}
            </Text>
            <ThemedText type="small" themeColor="textSecondary">
              {f.label}
            </ThemedText>
          </Card>
        ))}
      </View>
      {!profile.year ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.factHint}>
          출생 연도를 넣으면 띠와 태어난 지 며칠째인지도 알려 드려요.
        </ThemedText>
      ) : null}

      <Button label="📣 내 생일 친구들에게 알리기" onPress={() => shareMyBirthday(profile).catch(() => {})} />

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
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigAvatarText: { color: '#14200A', fontSize: 24, fontWeight: '800' },
  dday: { marginTop: Spacing.three },
  facts: { flexDirection: 'row', gap: Spacing.two },
  fact: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: Spacing.three },
  factEmoji: { fontSize: 28 },
  factValue: { fontSize: 15, fontWeight: '800' },
  factHint: { textAlign: 'center' },
  feature: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  featureIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 16, fontWeight: '700' },
});
