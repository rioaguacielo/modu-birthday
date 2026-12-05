/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#17200F',
    background: '#F3F6EE',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E5EBDC',
    textSecondary: '#7A8770',
    /** 글자·아이콘용 진한 초록 */
    accent: '#4C8A0E',
    accentSoft: '#EDF7DB',
    /** 버튼·배지 바탕용 연두 */
    primary: '#A4E22F',
    onPrimary: '#17200F',
    border: '#EDF1E7',
    gradientStart: '#C9F25E',
    gradientEnd: '#7EDFA9',
    /** 그라데이션 카드 위 글자 */
    onGradient: '#14200A',
  },
  dark: {
    text: '#EEF4E6',
    background: '#0E120B',
    backgroundElement: '#1A2015',
    backgroundSelected: '#283222',
    textSecondary: '#8E9C82',
    accent: '#A4E22F',
    accentSoft: '#243014',
    primary: '#A4E22F',
    onPrimary: '#17200F',
    border: '#283222',
    gradientStart: '#A9DB45',
    gradientEnd: '#4DBF8B',
    onGradient: '#10180A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Radius = {
  card: 20,
  pill: 999,
  input: 14,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
