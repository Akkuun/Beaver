import * as N from 'expo-notifications';
import type { Notice } from './notify';

// Rappels programmés sur l'appareil : aucun serveur, aucune donnée envoyée, et ça marche hors connexion.
const ID = 'reminder';
const channel = (name: string) => N.setNotificationChannelAsync(ID, { name, importance: N.AndroidImportance.DEFAULT });
/** Le téléphone autorise-t-il les notifications ? `ask` : poser la question si elle ne l'a pas encore été. */
export async function allowed(name: string, ask: boolean) {
  await channel(name); // Android ne pose la question que si un canal existe
  const p = await N.getPermissionsAsync();
  return p.granted || (ask && p.canAskAgain && (await N.requestPermissionsAsync()).granted);
}
let last: Promise<unknown> = Promise.resolve();
/** Remplace tous les rappels prévus. Les appels passent l'un après l'autre, pour ne jamais en programmer deux fois. */
export function schedule(name: string, list: Notice[]) {
  const run = async () => {
    await N.cancelAllScheduledNotificationsAsync();
    if (list.length) await channel(name);
    for (const { at, title, body } of list) await N.scheduleNotificationAsync({ content: { title, body }, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at, channelId: ID } });
  };
  return (last = last.then(run, run));
}
