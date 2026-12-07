import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { Archivo_800ExtraBold } from '@expo-google-fonts/archivo/800ExtraBold';
import { StyleSheet, Text, TextInput, type TextStyle } from 'react-native';

/** Every file of the app's typeface, by the name it is registered under. One file per weight: the family is chosen by weight, never faked. */
export const APP_FONT_FILES = {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
};

/** The registered family for a CSS-style weight (900 and 800 share the heaviest file). */
export function familyFor(weight: TextStyle['fontWeight']): string {
  const w = weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : Number(weight);
  if (w >= 800) return 'Archivo_800ExtraBold';
  if (w >= 700) return 'Archivo_700Bold';
  if (w >= 600) return 'Archivo_600SemiBold';
  if (w >= 500) return 'Archivo_500Medium';
  return 'Archivo_400Regular';
}

/** The style with Archivo applied: left alone when it names its own font (the wordmark, code, the headline weights). */
export function withAppFont<T>(style: T): T | TextStyle[] {
  const flat = (StyleSheet.flatten(style as never) ?? {}) as TextStyle;
  if (flat.fontFamily) return style;
  // The family carries the weight, so asking for it again would make Android draw it twice.
  return [style as TextStyle, { fontFamily: familyFor(flat.fontWeight), fontWeight: '400' }];
}

let applied = false;

/**
 * Makes Archivo the default for every Text and TextInput, once. Each draw picks the file for the text's weight,
 * so existing styles keep meaning what they meant. Call after the fonts are loaded.
 */
export function applyAppFont() {
  if (applied) return;
  applied = true;
  for (const Component of [Text, TextInput] as unknown as { render: (props: { style?: unknown }, ref: unknown) => unknown }[]) {
    const original = Component.render;
    if (typeof original !== 'function') continue;
    Component.render = function patched(this: unknown, props: { style?: unknown }, ref: unknown) {
      return original.call(this, { ...props, style: withAppFont(props.style) }, ref);
    };
  }
}
