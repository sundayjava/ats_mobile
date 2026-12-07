import { familyFor } from '../app-font';

describe('familyFor', () => {
  it('picks the file for the weight', () => {
    expect(familyFor(undefined)).toBe('Archivo_400Regular');
    expect(familyFor('500')).toBe('Archivo_500Medium');
    expect(familyFor(600)).toBe('Archivo_600SemiBold');
    expect(familyFor('bold')).toBe('Archivo_700Bold');
    expect(familyFor('900')).toBe('Archivo_800ExtraBold');
    expect(familyFor('700', true)).toBe('Archivo_700Bold_Italic');
    expect(familyFor(undefined, true)).toBe('Archivo_400Regular_Italic');
  });
});
