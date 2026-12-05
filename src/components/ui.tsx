import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dDayLabel, formatBirthday, formatSolarDate, type Birthday, type Occurrence } from '@/lib/birthday';

/** 탭 화면 공통 틀: 안전 영역 + 스크롤 + 제목 */
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <ThemedText type="subtitle">{title}</ThemedText>
          {subtitle ? <ThemedText themeColor="textSecondary">{subtitle}</ThemedText> : null}
          <View style={styles.body}>{children}</View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style, accent }: { children: ReactNode; style?: StyleProp<ViewStyle>; accent?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: accent ? theme.accentSoft : theme.backgroundElement },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  const theme = useTheme();
  const bg = variant === 'primary' ? theme.accent : 'transparent';
  const fg = variant === 'primary' ? theme.onAccent : variant === 'danger' ? theme.accent : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: variant === 'primary' ? bg : theme.border, opacity: pressed ? 0.7 : 1 },
      ]}>
      <ThemedText type="smallBold" style={{ color: fg }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** 생일 한 줄: 이름, 날짜, D-day. 누르면 수정 화면으로 간다. */
export function BirthdayRow({ birthday, occurrence }: { birthday: Birthday; occurrence: Occurrence }) {
  const theme = useTheme();
  const isToday = occurrence.daysLeft === 0;
  const lunarNote = birthday.calendar === 'lunar' ? ` · 올해 ${formatSolarDate(occurrence.date)}` : '';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/birthday', params: { id: birthday.id } })}
      style={({ pressed }) => [styles.row, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}>
      <View style={styles.flex}>
        <ThemedText type="default">
          {birthday.name}
          {birthday.relation ? <ThemedText themeColor="textSecondary" type="small">{`  ${birthday.relation}`}</ThemedText> : null}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {birthday.calendar === 'lunar' ? formatBirthday(birthday) + lunarNote : formatSolarDate(occurrence.date)}
          {occurrence.age !== undefined ? ` · ${occurrence.age}번째 생일` : ''}
        </ThemedText>
      </View>
      <View style={[styles.badge, { backgroundColor: isToday ? theme.accent : theme.accentSoft }]}>
        <ThemedText type="smallBold" style={{ color: isToday ? theme.onAccent : theme.accent }}>
          {dDayLabel(occurrence.daysLeft)}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: BottomTabInset + Spacing.six, alignItems: 'center' },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: Spacing.four,
    // 웹은 탭 막대가 화면 위에 떠 있어서 그만큼 띄운다.
    paddingTop: Platform.OS === 'web' ? Spacing.six + Spacing.three : Spacing.four,
    gap: Spacing.one,
  },
  body: { marginTop: Spacing.four, gap: Spacing.three },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  button: {
    borderRadius: Spacing.three,
    borderWidth: 1,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  badge: { borderRadius: Spacing.two, paddingVertical: Spacing.one, paddingHorizontal: Spacing.two },
});
