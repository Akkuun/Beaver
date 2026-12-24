// Navigateur (démo) : télécharge le fichier. Sur Android : share-file.native.ts.
export async function shareFile(name: string, type: string, data: Uint8Array) {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type })), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
