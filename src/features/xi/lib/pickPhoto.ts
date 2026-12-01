import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { MAX_PHOTO_CHARS } from './customPhotos';

/** The side of the square picture kept with a player: sharp on the board and the shared poster, small to keep. */
const SIDE = 256;

/**
 * Opens the phone's gallery, lets the person crop a square from the picture they
 * choose (the phone's own cropper), and returns it shrunk as an image data address.
 * null: they backed out, or the picture could not be read. No permission is asked
 * for: the system gallery picker hands over only the one picture chosen.
 */
export async function pickPlayerPhoto(): Promise<string | null> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return null;

    const context = ImageManipulator.manipulate(asset.uri);
    context.resize({ width: SIDE, height: SIDE });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (!saved.base64) return null;
    const dataUrl = `data:image/jpeg;base64,${saved.base64}`;
    return dataUrl.length <= MAX_PHOTO_CHARS ? dataUrl : null;
  } catch {
    return null;
  }
}
