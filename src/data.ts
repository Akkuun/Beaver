import { useEffect, useState } from 'react';
import type { Expense, Month } from './calc';
import {
  addDoc, arrayUnion, askGoogle, auth, collection, createUserWithEmailAndPassword, db, deleteDoc, deleteUser, doc, EmailAuthProvider, getDoc, getDocs,
  onAuthStateChanged, onSnapshot, reauthenticateWithCredential, setDoc, signInWithCredential, updateDoc, updatePassword, writeBatch,
} from './firebase';

export type Profile = { name: string; coupleId?: string; palette?: string };
export type Couple = { members: string[]; names: Record<string, string>; inviteCode?: string };
export type Source = { id: string; name: string; icon: string };

const user = (uid: string) => doc(db, 'users', uid);
const couple = (cid: string) => doc(db, 'couples', cid);
const sub = (cid: string, k: string) => collection(db, 'couples', cid, k);

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => {
  const b = new Uint8Array(8);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(b);
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, x => ALPHABET[x % ALPHABET.length]).join('');
};

// Firebase connecte la personne dès la création du compte. On n'ouvre l'app qu'une fois le prénom
// enregistré : une écoute lancée pendant cette écriture peut rater la mise à jour.
let signingUp: Promise<void> | null = null;
export function signUp(name: string, email: string, password: string) {
  signingUp = (async () => {
    const { user: u } = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(user(u.uid), { name }, { merge: true });
  })();
  return signingUp;
}
/** Connexion ou inscription avec Google : le prénom n'est repris que si le profil n'en a pas encore. */
export async function signInGoogle() {
  const { name, credential } = await askGoogle();
  signingUp = (async () => {
    const { user: u } = await signInWithCredential(auth, credential);
    if (name && !(await getDoc(user(u.uid))).data()?.name) await setDoc(user(u.uid), { name: name.slice(0, 30) }, { merge: true });
  })();
  return signingUp;
}
export const saveProfile = (uid: string, p: Partial<Profile>) => setDoc(user(uid), p, { merge: true });

// Le profil n'est relié au couple qu'une fois l'accès confirmé par le serveur : avant, ses données sont interdites.
export async function createCouple(uid: string, name: string) {
  const ref = doc(collection(db, 'couples')), code = newCode(), b = writeBatch(db);
  b.set(ref, { members: [uid], names: { [uid]: name }, inviteCode: code });
  b.set(doc(db, 'invites', code), { coupleId: ref.id });
  await b.commit();
  await saveProfile(uid, { coupleId: ref.id });
}
export async function joinCouple(uid: string, name: string, raw: string) {
  const code = raw.trim().toUpperCase();
  const inv = code.length === 8 ? await getDoc(doc(db, 'invites', code)) : null;
  if (!inv?.exists()) throw new Error('bad-code');
  const cid = inv.data()!.coupleId as string;
  try {
    await updateDoc(couple(cid), { members: arrayUnion(uid), [`names.${uid}`]: name, joinCode: code });
  } catch (e) {
    await getDoc(couple(cid)).catch(() => { throw e; }); // lisible : on avait déjà rejoint, l'essai précédent a été coupé
  }
  await saveProfile(uid, { coupleId: cid });
  await deleteDoc(inv.ref).catch(() => {});
}
export const rename = (cid: string, uid: string, name: string) => Promise.all([updateDoc(couple(cid), { [`names.${uid}`]: name }), saveProfile(uid, { name })]);

const confirmIdentity = (email: string, password: string) => reauthenticateWithCredential(auth.currentUser!, EmailAuthProvider.credential(email, password));
export async function changePassword(email: string, old: string, next: string) {
  await confirmIdentity(email, old);
  await updatePassword(auth.currentUser!, next);
}
/** Sans mot de passe (compte Google), l'identité est confirmée par Google. */
export async function deleteAccount(uid: string, email: string, password?: string) {
  if (password === undefined) await reauthenticateWithCredential(auth.currentUser!, (await askGoogle()).credential);
  else await confirmIdentity(email, password);
  const vault = await getDocs(collection(db, 'users', uid, 'vault')), b = writeBatch(db);
  vault.docs.forEach((d: { ref: Parameters<typeof b.delete>[0] }) => b.delete(d.ref));
  b.delete(user(uid));
  await b.commit();
  await deleteUser(auth.currentUser!);
}
export const sendBug = (uid: string, text: string, version: string, device: string) => addDoc(collection(db, 'bugs'), { uid, text, version, device, at: Date.now() });

export const saveMonth = (cid: string, id: string, m: Partial<Month>) => setDoc(doc(sub(cid, 'months'), id), m, { merge: true });
export const saveExpense = ({ id, ...e }: Expense, cid: string) => (id ? setDoc(doc(sub(cid, 'expenses'), id), e) : addDoc(sub(cid, 'expenses'), e));
export const patchExpense = (cid: string, id: string, e: Partial<Expense>) => updateDoc(doc(sub(cid, 'expenses'), id), e);
export const removeExpense = (cid: string, id: string) => deleteDoc(doc(sub(cid, 'expenses'), id));
export const addSource = (cid: string, s: Omit<Source, 'id'>) => addDoc(sub(cid, 'sources'), s);
export const saveVault = (uid: string, month: string, amount: number) => setDoc(doc(db, 'users', uid, 'vault', month), { amount });

type Account = { uid: string; email: string | null; hasPassword: boolean };
export function useUser() {
  const [u, set] = useState<Account | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, async () => {
    await signingUp?.catch(() => {});
    const c = auth.currentUser;
    set(c ? { uid: c.uid, email: c.email, hasPassword: c.providerData.some(p => p.providerId === 'password') } : null);
  }), []);
  return u;
}

export type Store = {
  profile?: Profile | null; couple?: Couple; months: Record<string, Month>; expenses: Expense[];
  sources: Source[]; vault: Record<string, number>; loaded: number; error?: string;
  waiting: Record<string, number>; // changements pas encore envoyés, par collection
};
const EMPTY: Store = { months: {}, expenses: [], sources: [], vault: {}, loaded: 0, waiting: {} };
type Meta = { metadata: { hasPendingWrites: boolean } };
const LIVE = { includeMetadataChanges: true };

export function useStore(uid?: string): Store {
  const [s, set] = useState<Store>(EMPTY);
  const put = (p: Partial<Store>, done = false, wait?: [string, Meta[]]) => set(o => ({
    ...o, ...p, loaded: o.loaded + (done ? 1 : 0),
    waiting: wait ? { ...o.waiting, [wait[0]]: wait[1].filter(d => d.metadata.hasPendingWrites).length } : o.waiting,
  }));
  const fail = (e: Error) => { if (auth.currentUser) put({ error: e.message }); }; // à la déconnexion, les écoutes sont coupées : normal
  useEffect(() => {
    set(EMPTY);
    if (!uid) return;
    const stop = [
      onSnapshot(user(uid), LIVE, d => put({ profile: d.exists() ? (d.data() as Profile) : null }, false, ['p', [d]]), fail),
      onSnapshot(collection(db, 'users', uid, 'vault'), LIVE, q => put({ vault: Object.fromEntries(q.docs.map(d => [d.id, d.data().amount])) }, false, ['v', q.docs]), fail),
    ];
    return () => stop.forEach(f => f());
  }, [uid]);
  const cid = s.profile?.coupleId;
  useEffect(() => {
    if (!cid) return;
    const seen = new Set<string>();
    const first = (k: string) => !seen.has(k) && !!seen.add(k);
    const stop = [
      onSnapshot(couple(cid), LIVE, d => { if (d.exists()) put({ couple: d.data() as Couple }, first('c'), ['c', [d]]); }, fail),
      onSnapshot(sub(cid, 'months'), LIVE, q => put({ months: Object.fromEntries(q.docs.map(d => [d.id, { salaries: {}, fixed: [], ...d.data() } as Month])) }, first('m'), ['m', q.docs]), fail),
      onSnapshot(sub(cid, 'expenses'), LIVE, q => put({ expenses: q.docs.map(d => ({ id: d.id, ...d.data(), pending: d.metadata.hasPendingWrites }) as Expense).sort((a, b) => b.date.localeCompare(a.date)) }, first('e'), ['e', q.docs]), fail),
      onSnapshot(sub(cid, 'sources'), LIVE, q => put({ sources: q.docs.map(d => ({ id: d.id, ...d.data() }) as Source) }, false, ['s', q.docs]), fail),
    ];
    return () => stop.forEach(f => f());
  }, [cid]);
  return s;
}
