// Navigateur (démo) : simule le téléchargement. Sur Android : install.native.ts.
export const canInstall = true;
export async function installApk(_url: string, onProgress: (percent: number) => void) {
  for (let p = 0; p <= 100; p += 20) { onProgress(p); await new Promise(r => setTimeout(r, 150)); }
}
export const cleanDownloads = async () => {};
