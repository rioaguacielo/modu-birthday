import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useBirthdays } from '@/context/birthdays';
import { useTheme } from '@/hooks/use-theme';
import { formatSolarDate, nextOccurrence, validateDate, type BirthdayInput, type CalendarType } from '@/lib/birthday';

const RELATIONS = ['가족', '친구', '동료', '연인', '기타'];

/** 이전 화면이 없으면(링크로 바로 들어온 경우) 홈으로 간다. */
function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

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
    close();
  };

  const onDelete = () => {
    if (!id) return;
    const doDelete = () => {
      removeBirthday(id);
      close();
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

  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.background }];

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.text,
        }}
      />

      <Card style={styles.group}>
        <Field label="이름">
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="예: 엄마, 김민수"
            placeholderTextColor={theme.textSecondary}
            style={inputStyle}
          />
        </Field>

        {!isMe ? (
          <Field label="관계">
            <View style={styles.chips}>
              {RELATIONS.map((r) => (
                <Chip key={r} label={r} selected={relation === r} onPress={() => setRelation(relation === r ? '' : r)} />
              ))}
            </View>
          </Field>
        ) : null}
      </Card>

      <Card style={styles.group}>
        <Field label="생일">
          <View style={[styles.segment, { backgroundColor: theme.background }]}>
            {(['solar', 'lunar'] as const).map((c) => {
              const on = calendar === c;
              return (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setCalendar(c)}
                  style={[styles.segmentItem, on && { backgroundColor: theme.backgroundElement }]}>
                  <Text style={[styles.segmentText, { color: on ? theme.text : theme.textSecondary }]}>
                    {c === 'solar' ? '양력' : '음력'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.dateRow}>
            <TextInput
              value={month}
              onChangeText={setMonth}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="월"
              placeholderTextColor={theme.textSecondary}
              style={[inputStyle, styles.dateInput]}
            />
            <Text style={[styles.unit, { color: theme.text }]}>월</Text>
            <TextInput
              value={day}
              onChangeText={setDay}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="일"
              placeholderTextColor={theme.textSecondary}
              style={[inputStyle, styles.dateInput]}
            />
            <Text style={[styles.unit, { color: theme.text }]}>일</Text>
          </View>
          {dateError ? (
            <ThemedText type="small" themeColor="accent">
              {dateError}
            </ThemedText>
          ) : null}
          {preview && calendar === 'lunar' ? (
            <View style={[styles.notice, { backgroundColor: theme.accentSoft }]}>
              <ThemedText type="small" themeColor="accent">
                다가오는 생일은 양력 {preview.date.getFullYear()}년 {formatSolarDate(preview.date)}이에요
              </ThemedText>
            </View>
          ) : null}
        </Field>

        <Field label="출생 연도" hint="선택 · 나이 계산용">
          <TextInput
            value={year}
            onChangeText={setYear}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="예: 1985"
            placeholderTextColor={theme.textSecondary}
            style={inputStyle}
          />
        </Field>
      </Card>

      <Card style={styles.group}>
        <Field label="메모" hint="선택">
          <TextInput
            value={memo}
            onChangeText={setMemo}
            placeholder="좋아하는 것, 선물 아이디어 등"
            placeholderTextColor={theme.textSecondary}
            style={[inputStyle, styles.memo]}
            multiline
          />
        </Field>
      </Card>

      {error ? (
        <ThemedText themeColor="accent" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}

      <Button label="저장" onPress={onSave} />
      {!isMe && id && existing ? <Button label="삭제" variant="danger" onPress={onDelete} /> : null}
    </ScrollView>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>
        {label}
        {hint ? <Text style={styles.hint}>{`  ${hint}`}</Text> : null}
      </Text>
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
      style={[styles.chip, { backgroundColor: selected ? theme.primary : theme.background }]}>
      <Text style={[styles.chipText, { color: selected ? theme.onPrimary : theme.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  group: { gap: Spacing.four, padding: Spacing.four - 4 },
  field: { gap: Spacing.two },
  label: { fontSize: 14, fontWeight: '600' },
  hint: { fontWeight: '400' },
  input: { borderRadius: Radius.input, paddingHorizontal: Spacing.three, paddingVertical: 14, fontSize: 17 },
  memo: { minHeight: 90, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderRadius: Radius.pill, paddingVertical: 8, paddingHorizontal: 16 },
  chipText: { fontSize: 15, fontWeight: '600' },
  segment: { flexDirection: 'row', borderRadius: Radius.input, padding: 4 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: Radius.input - 4 },
  segmentText: { fontSize: 15, fontWeight: '700' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dateInput: { width: 72, textAlign: 'center' },
  unit: { fontSize: 17, fontWeight: '600', marginRight: Spacing.two },
  notice: { borderRadius: Radius.input, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  error: { textAlign: 'center' },
});
