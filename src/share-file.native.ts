import * as FileSystem from 'expo-file-system/legacy';
import { shareAsync } from 'expo-sharing';
import { Platform } from 'react-native';
import { base64 } from './xlsx';

/** Ouvre le menu de partage d'Android : Drive, e-mail, Excel... Le fichier provisoire est remplacé à l'export suivant. */
export async function shareFile(name: string, type: string, data: Uint8Array) {
  const dir = `${FileSystem.cacheDirectory}export/`, file = dir + name;
  await FileSystem.deleteAsync(dir, { idempotent: true });
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  await FileSystem.writeAsStringAsync(file, base64(data), { encoding: FileSystem.EncodingType.Base64 });
  await shareAsync(file, { mimeType: type });
}

export const hasWidget = Platform.OS === 'android';
let writing: Promise<unknown> = Promise.resolve(); // une écriture à la fois : la dernière doit rester
/** Écrit le fichier que le widget dessine (plugins/quick-add.js) ; Android le redessine aussitôt. `null` : il redevient un simple bouton. */
export function showWidget(json: string | null) {
  if (!hasWidget) return Promise.resolve();
  const file = `${FileSystem.documentDirectory}widget.json`, next = writing.catch(() => {}).then(() => (json ? FileSystem.writeAsStringAsync(file, json) : FileSystem.deleteAsync(file, { idempotent: true })));
  writing = next;
  return next;
}
