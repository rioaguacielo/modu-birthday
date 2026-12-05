import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useBirthdays } from '@/context/birthdays';
import { useTheme } from '@/hooks/use-theme';
import { formatSolarDate, nextOccurrence, validateDate, type BirthdayInput, type CalendarType } from '@/lib/birthday';

const RELATIONS = ['가족', '친구', '동료', '연인', '기타'];

/** 생일 추가·수정 화면. ?id= 이면 수정, ?me=1 이면 내 생일. */
export default function BirthdayEditScreen() {
  const theme = useTheme();
  const { id, me } = useLocalSearchParams<{ id?: string; me?: string }>();
  const { birthdays, profile, addBirthday, updateBirthday, removeBirthday, saveProfile } = useBirthdays();
  const isMe = me === '1';
  const existing: BirthdayInput | null | undefined = isMe ? profile : birthdays.find((b) => b.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [relation, setRelation] = useState(existing?.relation ?? '');
  const [calendar, setCalendar] = useState<CalendarType>(existing?.calendar ?? 'solar');
  const [month, setMonth] = useState(existing ? String(existing.month) : '');
  const [day, setDay] = useState(existing ? String(existing.day) : '');
  const [year, setYear] = useState(existing?.year ? String(existing.year) : '');
  const [memo, setMemo] = useState(existing?.memo ?? '');
  const [error, setError] = useState<string | null>(null);

  const m = Number(month);
  const d = Number(day);
  const dateError = month && day ? validateDate(calendar, m, d) : null;
  const preview = month && day && !dateError ? nextOccurrence({ calendar, month: m, day: d }) : null;

  const title = isMe ? '내 생일' : existing ? '생일 수정' : '생일 추가';

  const onSave = () => {
    if (!name.trim()) return setError('이름을 입력해 주세요.');
    const err = validateDate(calendar, m, d);
    if (err) return setError(err);
    const y = year ? Number(year) : undefined;
    const thisYear = new Date().getFullYear();
    if (y !== undefined && (!Number.isInteger(y) || y < 1900 || y > thisYear)) {
      return setError(`출생 연도는 1900~${thisYear} 사이로 입력해 주세요.`);
    }
    const input: BirthdayInput = {
      name: name.trim(),
      relation: isMe ? undefined : relation || undefined,
      calendar,
      month: m,
      day: d,
      year: y,
      memo: memo.trim() || undefined,
    };
    if (isMe) saveProfile(input);
    else if (id && existing) updateBirthday(id, input);
    else addBirthday(input);
    router.back();
  };

  const onDelete = () => {
    if (!id) return;
    const doDelete = () => {
      removeBirthday(id);
      router.back();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`${name} 님의 생일을 삭제할까요?`)) doDelete();
    } else {
      Alert.alert('생일 삭제', `${name} 님의 생일을 삭제할까요?`, [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundElement }];

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title }} />

      <Field label="이름">
        <TextInput value={name} onChangeText={setName} placeholder="예: 엄마, 김민수" placeholderTextColor={theme.textSecondary} style={inputStyle} />
      </Field>

      {!isMe ? (
        <Field label="관계 (선택)">
          <View style={styles.chips}>
            {RELATIONS.map((r) => (
              <Chip key={r} label={r} selected={relation === r} onPress={() => setRelation(relation === r ? '' : r)} />
            ))}
          </View>
        </Field>
      ) : null}

      <Field label="양력 / 음력">
        <View style={styles.chips}>
          <Chip label="양력" selected={calendar === 'solar'} onPress={() => setCalendar('solar')} />
          <Chip label="음력" selected={calendar === 'lunar'} onPress={() => setCalendar('lunar')} />
        </View>
      </Field>

      <Field label="생일">
        <View style={styles.dateRow}>
          <TextInput value={month} onChangeText={setMonth} keyboardType="number-pad" maxLength={2} placeholder="월" placeholderTextColor={theme.textSecondary} style={[inputStyle, styles.dateInput]} />
          <ThemedText>월</ThemedText>
          <TextInput value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} placeholder="일" placeholderTextColor={theme.textSecondary} style={[inputStyle, styles.dateInput]} />
          <ThemedText>일</ThemedText>
        </View>
        {dateError ? <ThemedText type="small" themeColor="accent">{dateError}</ThemedText> : null}
        {preview && calendar === 'lunar' ? (
          <ThemedText type="small" themeColor="textSecondary">
            다가오는 생일은 양력 {preview.date.getFullYear()}년 {formatSolarDate(preview.date)}이에요.
          </ThemedText>
        ) : null}
      </Field>

      <Field label="출생 연도 (선택, 나이 계산용)">
        <TextInput value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} placeholder="예: 1985" placeholderTextColor={theme.textSecondary} style={inputStyle} />
      </Field>

      <Field label="메모 (선택)">
        <TextInput value={memo} onChangeText={setMemo} placeholder="좋아하는 것, 선물 아이디어 등" placeholderTextColor={theme.textSecondary} style={[inputStyle, styles.memo]} multiline />
      </Field>

      {error ? <ThemedText themeColor="accent">{error}</ThemedText> : null}

      <Button label="저장" onPress={onSave} />
      {!isMe && id && existing ? <Button label="삭제" variant="danger" onPress={onDelete} /> : null}
    </ScrollView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      {children}
    </View>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { borderColor: selected ? theme.accent : theme.border, backgroundColor: selected ? theme.accentSoft : 'transparent' }]}>
      <ThemedText type="small" style={{ color: selected ? theme.accent : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four, paddingBottom: Spacing.six },
  field: { gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  memo: { minHeight: 80, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: Spacing.four, paddingVertical: Spacing.one, paddingHorizontal: Spacing.three },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dateInput: { width: 64, textAlign: 'center' },
});
