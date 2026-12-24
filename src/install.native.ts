import * as FileSystem from 'expo-file-system/legacy';
import { startActivityAsync } from 'expo-intent-launcher';
import { Platform } from 'react-native';

export const canInstall = Platform.OS === 'android';
const FILE = `${FileSystem.cacheDirectory}beaver-update.apk`, READ_PERMISSION = 1;

/** Télécharge l'APK puis ouvre l'installation d'Android, qui refuse tout fichier signé avec une autre clé. */
export async function installApk(url: string, onProgress: (percent: number) => void) {
  await cleanDownloads();
  const task = FileSystem.createDownloadResumable(url, FILE, {}, p => {
    if (p.totalBytesExpectedToWrite > 0) onProgress(Math.round((p.totalBytesWritten / p.totalBytesExpectedToWrite) * 100));
  });
  const done = await task.downloadAsync();
  if (done?.status !== 200) throw new Error('download-failed');
  await startActivityAsync('android.intent.action.VIEW', { data: await FileSystem.getContentUriAsync(FILE), type: 'application/vnd.android.package-archive', flags: READ_PERMISSION });
}
export const cleanDownloads = () => FileSystem.deleteAsync(FILE, { idempotent: true });
