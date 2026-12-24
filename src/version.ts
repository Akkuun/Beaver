export type Release = { version: string; notes: string[]; url: string };
const FILES = 'https://github.com/Akkuun/Beaver/releases/download/';

/** Compare deux versions X.Y.Z, nombre par nombre. */
export function isNewer(next: string, current: string) {
  const [a, b] = [next, current].map(v => v.split('.').map(Number));
  const i = [0, 1, 2].find(k => a[k] !== b[k]);
  return i !== undefined && a[i] > b[i];
}
/** Lit la réponse de GitHub. Rend null si ce n'est pas une version numérotée avec un APK de ce dépôt. */
export function readRelease(json: unknown): Release | null {
  const r = json as { tag_name?: string; body?: string; assets?: { name: string; browser_download_url: string }[] } | null;
  const version = /^v(\d+\.\d+\.\d+)$/.exec(r?.tag_name ?? '')?.[1], url = r?.assets?.find(x => x.name === 'beaver.apk')?.browser_download_url;
  if (!version || !url?.startsWith(FILES)) return null;
  return { version, url, notes: (r!.body ?? '').split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).trim()) };
}
