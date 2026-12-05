import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps, ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dDayLabel, formatBirthday, formatSolarDate, type Birthday, type Occurrence } from '@/lib/birthday';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

const DANGER = '#E5484D';

/** iOS는 SF Symbol, 안드로이드·웹은 머티리얼 아이콘 */
export function Icon({ ios, md, size = 20, color }: { ios: string; md: string; size?: number; color?: string }) {
  const theme = useTheme();
  return (
    <SymbolView
      name={{ ios, android: md, web: md } as SymbolName}
      size={size}
      tintColor={color ?? theme.text}
      fallback={<View style={{ width: size, height: size }} />}
    />
  );
}

/** 탭 화면 공통 틀: 회색 바탕 + 큰 제목 + 오른쪽 버튼 자리 */
export function Screen({
  title,
  eyebrow,
  right,
  children,
}: {
  title: string;
  eyebrow?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <View style={styles.flex}>
              {eyebrow ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {eyebrow}
                </ThemedText>
              ) : null}
              <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            </View>
            {right}
          </View>
          <View style={styles.body}>{children}</View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>{children}</View>;
}

/** 연두→민트 그라데이션 카드. deco에 이모지를 주면 오른쪽 위에 크게 장식한다. */
export function GradientCard({
  children,
  style,
  deco,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  deco?: string;
}) {
  const theme = useTheme();
  return (
    <LinearGradient
      colors={[theme.gradientStart, theme.gradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, styles.gradientCard, style]}>
      {deco ? (
        <Text style={styles.deco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {deco}
        </Text>
      ) : null}
      {children}
    </LinearGradient>
  );
}

/** 동그란 아이콘 버튼 (예: 제목 옆 + 버튼) */
export function IconButton({ ios, md, onPress, label }: { ios: string; md: string; onPress: () => void; label: string }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 }]}>
      <Icon ios={ios} md={md} size={22} color={theme.onPrimary} />
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'light';
}) {
  const theme = useTheme();
  const bg =
    variant === 'primary' ? theme.primary : variant === 'light' ? 'rgba(255,255,255,0.55)' : theme.backgroundSelected;
  const fg = variant === 'primary' || variant === 'light' ? theme.onPrimary : variant === 'danger' ? DANGER : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: pressed ? 0.75 : 1 }]}>
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const theme = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <ThemedText type="small" themeColor="textSecondary">
            {action}
          </ThemedText>
        </Pressable>
      ) : action ? (
        <ThemedText type="small" themeColor="textSecondary">
          {action}
        </ThemedText>
      ) : null}
    </View>
  );
}

const AVATAR_COLORS = ['#FF8FA3', '#FFB37A', '#7CC6FE', '#8BD3A8', '#B79CFF', '#FFD36E'];

/** 이름 첫 글자를 넣은 동그란 프로필 */
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{name.trim().charAt(0) || '?'}</Text>
    </View>
  );
}

export function Pill({ label, strong }: { label: string; strong?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: strong ? theme.primary : theme.accentSoft }]}>
      <Text style={[styles.pillText, { color: strong ? theme.onPrimary : theme.accent }]}>{label}</Text>
    </View>
  );
}

/** 생일 한 줄: 프로필, 이름, 날짜, D-day. 누르면 수정 화면으로 간다. */
export function BirthdayRow({
  birthday,
  occurrence,
  last,
}: {
  birthday: Birthday;
  occurrence: Occurrence;
  last?: boolean;
}) {
  const theme = useTheme();
  const date =
    birthday.calendar === 'lunar'
      ? `${formatSolarDate(occurrence.date)} · ${formatBirthday(birthday).replace(/ \d+년/, '')}`
      : formatSolarDate(occurrence.date);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/birthday', params: { id: birthday.id } })}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.border },
        { opacity: pressed ? 0.6 : 1 },
      ]}>
      <Avatar name={birthday.name} />
      <View style={styles.flex}>
        <View style={styles.nameLine}>
          <Text style={[styles.rowName, { color: theme.text }]} numberOfLines={1}>
            {birthday.name}
          </Text>
          {birthday.relation ? (
            <ThemedText type="small" themeColor="textSecondary">
              {birthday.relation}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {date}
          {occurrence.age !== undefined ? ` · ${occurrence.age}번째` : ''}
        </ThemedText>
      </View>
      <Pill label={dDayLabel(occurrence.daysLeft)} strong={occurrence.daysLeft === 0} />
    </Pressable>
  );
}

export function BirthdayList({ items }: { items: { birthday: Birthday; occurrence: Occurrence }[] }) {
  return (
    <Card style={styles.listCard}>
      {items.map(({ birthday, occurrence }, i) => (
        <BirthdayRow key={birthday.id} birthday={birthday} occurrence={occurrence} last={i === items.length - 1} />
      ))}
    </Card>
  );
}

export function EmptyState({
  ios,
  md,
  title,
  description,
  action,
  onAction,
}: {
  ios: string;
  md: string;
  title: string;
  description?: string;
  action?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <Card style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.accentSoft }]}>
        <Icon ios={ios} md={md} size={28} color={theme.accent} />
      </View>
      <Text style={[styles.sectionTitle, { color: theme.text, textAlign: 'center' }]}>{title}</Text>
      {description ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          {description}
        </ThemedText>
      ) : null}
      {action && onAction ? (
        <View style={styles.emptyAction}>
          <Button label={action} onPress={onAction} />
        </View>
      ) : null}
    </Card>
  );
}

export const textStyles = StyleSheet.create({
  heroLabel: { color: 'rgba(20,32,10,0.7)', fontSize: 14, fontWeight: '700' },
  heroBig: { color: '#14200A', fontSize: 48, fontWeight: '900', letterSpacing: -1.5 },
  heroTitle: { color: '#14200A', fontSize: 22, fontWeight: '800' },
  heroSub: { color: 'rgba(20,32,10,0.78)', fontSize: 15, fontWeight: '600' },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: BottomTabInset + Spacing.six, alignItems: 'center' },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four - 4,
    // 웹은 탭 막대가 화면 위에 떠 있어서 그만큼 띄운다.
    paddingTop: Platform.OS === 'web' ? Spacing.six + Spacing.three : Spacing.three,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.one },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  body: { marginTop: Spacing.four, gap: Spacing.three },
  card: { borderRadius: Radius.card, padding: Spacing.four - 4, gap: Spacing.two },
  gradientCard: { padding: Spacing.four, gap: Spacing.one, overflow: 'hidden' },
  deco: { position: 'absolute', right: -4, top: -2, fontSize: 68, opacity: 0.9, transform: [{ rotate: '12deg' }] },
  listCard: { paddingVertical: Spacing.one, gap: 0 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  button: { borderRadius: Radius.input, paddingVertical: 15, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontWeight: '700' },
  pill: { borderRadius: Radius.pill, paddingVertical: 5, paddingHorizontal: 10 },
  pillText: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 14 },
  nameLine: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  rowName: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
  empty: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.one },
  emptyAction: { alignSelf: 'stretch', marginTop: Spacing.two },
});
