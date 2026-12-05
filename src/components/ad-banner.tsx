import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** 샘플 광고. 실제 광고주가 생기면 서버에서 받아 온다. */
const SAMPLE_ADS = [
  {
    id: 'cake',
    emoji: '🎂',
    title: '생일 케이크 미리 예약하면\n20% 할인',
    sub: '우리 동네 베이커리',
    bg: '#FFF3BF',
    ink: '#3D3000',
  },
  {
    id: 'flower',
    emoji: '💐',
    title: '생일 꽃다발\n당일 배송',
    sub: '오후 2시 전 주문 시',
    bg: '#FFE0EA',
    ink: '#4A0F24',
  },
];

export function AdBanner() {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}>
        {SAMPLE_ADS.map((ad) => (
          <View key={ad.id} style={[styles.banner, { width: width || 1, backgroundColor: ad.bg }]}>
            <View style={styles.flex}>
              <Text style={[styles.title, { color: ad.ink }]}>{ad.title}</Text>
              <Text style={[styles.sub, { color: ad.ink }]}>{ad.sub}</Text>
            </View>
            <Text style={styles.emoji}>{ad.emoji}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>AD · 샘플</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {SAMPLE_ADS.map((ad, i) => (
          <View
            key={ad.id}
            style={[styles.dot, { backgroundColor: i === index ? theme.accent : theme.backgroundSelected, width: i === index ? 16 : 6 }]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.card,
    paddingVertical: Spacing.four - 4,
    paddingHorizontal: Spacing.four - 4,
    minHeight: 104,
  },
  title: { fontSize: 17, fontWeight: '800', lineHeight: 23 },
  sub: { fontSize: 13, fontWeight: '500', opacity: 0.7, marginTop: 4 },
  emoji: { fontSize: 52 },
  badge: {
    position: 'absolute',
    top: 10,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: Radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: 'rgba(0,0,0,0.55)' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: Spacing.two },
  dot: { height: 6, borderRadius: 3 },
});
