/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#191F28',
    background: '#F2F4F6',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E5E8EB',
    textSecondary: '#8B95A1',
    accent: '#FF4D6D',
    accentSoft: '#FFF0F3',
    onAccent: '#FFFFFF',
    border: '#EEF0F3',
    gradientStart: '#FF4D6D',
    gradientEnd: '#FF8E53',
  },
  dark: {
    text: '#F2F4F6',
    background: '#101013',
    backgroundElement: '#1C1C21',
    backgroundSelected: '#2C2C35',
    textSecondary: '#8B95A1',
    accent: '#FF5C7A',
    accentSoft: '#3A1A22',
    onAccent: '#FFFFFF',
    border: '#2C2C35',
    gradientStart: '#E8435F',
    gradientEnd: '#F07A45',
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
