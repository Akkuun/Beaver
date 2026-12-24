// Version navigateur : pas de rappel dans la démo. Sur Android, Metro prend notify.native.ts, qui exporte les mêmes noms.
export type Notice = { at: Date; title: string; body: string };
export const allowed = async (_channel: string, _ask: boolean) => true;
export const schedule = async (_channel: string, _list: Notice[]) => {};
