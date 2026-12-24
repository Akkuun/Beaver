import * as FileSystem from 'expo-file-system/legacy';
import { shareAsync } from 'expo-sharing';
import { base64 } from './xlsx';

/** Ouvre le menu de partage d'Android : Drive, e-mail, Excel... Le fichier provisoire est remplacé à l'export suivant. */
export async function shareFile(name: string, type: string, data: Uint8Array) {
  const dir = `${FileSystem.cacheDirectory}export/`, file = dir + name;
  await FileSystem.deleteAsync(dir, { idempotent: true });
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  await FileSystem.writeAsStringAsync(file, base64(data), { encoding: FileSystem.EncodingType.Base64 });
  await shareAsync(file, { mimeType: type });
}
