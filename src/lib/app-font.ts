import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { Archivo_800ExtraBold } from '@expo-google-fonts/archivo/800ExtraBold';
import { Archivo_400Regular_Italic } from '@expo-google-fonts/archivo/400Regular_Italic';
import { Archivo_500Medium_Italic } from '@expo-google-fonts/archivo/500Medium_Italic';
import { Archivo_600SemiBold_Italic } from '@expo-google-fonts/archivo/600SemiBold_Italic';
import { Archivo_700Bold_Italic } from '@expo-google-fonts/archivo/700Bold_Italic';
import { Archivo_800ExtraBold_Italic } from '@expo-google-fonts/archivo/800ExtraBold_Italic';
import { StyleSheet, Text, TextInput, type TextStyle } from 'react-native';

/** Every file of the app's typeface, by the name it is registered under. One file per weight: the family is chosen by weight, never faked. */
export const APP_FONT_FILES = {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
  Archivo_400Regular_Italic,
  Archivo_500Medium_Italic,
  Archivo_600SemiBold_Italic,
  Archivo_700Bold_Italic,
  Archivo_800ExtraBold_Italic,
};

/** The registered family for a CSS-style weight (900 and 800 share the heaviest file). */
export function familyFor(weight: TextStyle['fontWeight'], italic = false): string {
  const w = weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : Number(weight);
  const name = w >= 800 ? '800ExtraBold' : w >= 700 ? '700Bold' : w >= 600 ? '600SemiBold' : w >= 500 ? '500Medium' : '400Regular';
  return `Archivo_${name}${italic ? '_Italic' : ''}`;
}

/** The style with Archivo applied: left alone when it names its own font (the wordmark, code, the headline weights). */
export function withAppFont<T>(style: T): T | TextStyle[] {
  const flat = (StyleSheet.flatten(style as never) ?? {}) as TextStyle;
  if (flat.fontFamily) return style;
  // The family carries the weight and the slant, so asking for it again would make Android draw it twice.
  return [style as TextStyle, { fontFamily: familyFor(flat.fontWeight, flat.fontStyle === 'italic'), fontWeight: '400', fontStyle: 'normal' }];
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
