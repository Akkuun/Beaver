import { useEffect, useMemo, useRef, useState } from 'react';
import { type Expense, isOwn, type Month } from './calc';
import type { Face, ItemId, Owned, Project } from './lodge';
import {
  addDoc, arrayUnion, askGoogle, auth, collection, createUserWithEmailAndPassword, db, deleteDoc, deleteUser, doc, EmailAuthProvider, getDoc, getDocs,
  onAuthStateChanged, onSnapshot, query, reauthenticateWithCredential, setDoc, signInWithCredential, updateDoc, updatePassword, where, writeBatch,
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

/** Le couple dont on est déjà membre, d'après le serveur. À défaut d'un couple complet, celui qui attend encore. */
export async function findCouple(uid: string) {
  const q = await getDocs(query(collection(db, 'couples'), where('members', 'array-contains', uid)));
  if (q.metadata.fromCache) throw new Error('offline');
  const all = q.docs.map(d => ({ id: d.id, full: (d.data() as Couple).members.length === 2 }));
  return all.find(c => c.full) ?? all[0];
}
/** Remet la personne dans son couple complet si son profil l'a perdu ou en désigne un autre. */
export async function restoreCouple(uid: string, current?: string) {
  const c = await findCouple(uid);
  if (c?.full && c.id !== current) await saveProfile(uid, { coupleId: c.id });
}

// Le profil n'est relié au couple qu'une fois l'accès confirmé par le serveur : avant, ses données sont interdites.
export async function createCouple(uid: string, name: string) {
  const mine = await findCouple(uid);
  if (mine) return saveProfile(uid, { coupleId: mine.id }); // jamais deux couples pour une personne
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
  const own = await Promise.all(['vault', 'projects', 'expenses'].map(k => getDocs(collection(db, 'users', uid, k)))), b = writeBatch(db);
  own.forEach(q => q.docs.forEach((d: { ref: Parameters<typeof b.delete>[0] }) => b.delete(d.ref)));
  b.delete(user(uid));
  await b.commit();
  await deleteUser(auth.currentUser!);
}

export const saveMonth = (cid: string, id: string, m: Partial<Month>) => setDoc(doc(sub(cid, 'months'), id), m, { merge: true });
type Who = { uid: string; cid: string };
const expensesOf = (w: Who, mine?: boolean) => (mine ? collection(db, 'users', w.uid, 'expenses') : sub(w.cid, 'expenses'));
/** Une dépense perso va dans l'espace privé de la personne, les autres chez le couple. Si elle change de nature, elle change de place d'un seul coup. */
export function saveExpense(w: Who, { id, mine: _, pending: __, ...e }: Expense, old?: Expense) {
  const to = expensesOf(w, isOwn(e));
  if (!id) return addDoc(to, e);
  if (!old || !!old.mine === isOwn(e)) return setDoc(doc(to, id), e);
  const b = writeBatch(db);
  b.set(doc(to, id), e); b.delete(doc(expensesOf(w, old.mine), id));
  return b.commit();
}
export const patchExpense = (w: Who, old: Expense, e: Partial<Expense>) => updateDoc(doc(expensesOf(w, old.mine), old.id), e);
export const removeExpense = (w: Who, old: Expense) => deleteDoc(doc(expensesOf(w, old.mine), old.id));
export const addSource = (cid: string, s: Omit<Source, 'id'>) => addDoc(sub(cid, 'sources'), s);
export const saveVault = (uid: string, month: string, amount: number) => setDoc(doc(db, 'users', uid, 'vault', month), { amount });

const projects = (p: { uid: string; cid: string; shared: boolean }) => (p.shared ? sub(p.cid, 'projects') : collection(db, 'users', p.uid, 'projects'));
type Where = { uid: string; cid: string; shared: boolean };
/** Projet d'épargne : rangé chez le couple s'il est à deux, sinon dans l'espace privé de la personne. */
export const saveProject = (w: Where, id: string | undefined, p: Pick<Project, 'name' | 'icon' | 'goal'>) => (id ? setDoc(doc(projects(w), id), p, { merge: true }) : addDoc(projects(w), { ...p, saved: {} }));
export const saveInProject = (w: Where, id: string, month: string, amount: number) => setDoc(doc(projects(w), id), { saved: { [w.uid]: { [month]: amount } } }, { merge: true });
export const removeProject = (w: Where, id: string) => deleteDoc(doc(projects(w), id));
/** Achète un objet, ou choisit s'il est visible sur la hutte. */
export const setItem = (cid: string, id: ItemId, shown: boolean) => setDoc(doc(sub(cid, 'hut'), 'main'), { [id]: shown }, { merge: true });

/** L'icône de profil, rangée chez le couple pour que l'autre la voie. */
export const setFace = (cid: string, uid: string, face: Face) => setDoc(doc(sub(cid, 'hut'), 'main'), { faces: { [uid]: face } }, { merge: true });
/** Agrandit la hutte jusqu'à cette taille. */
export const setSize = (cid: string, level: number) => setDoc(doc(sub(cid, 'hut'), 'main'), { level }, { merge: true });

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
  profile?: Profile | null; couple?: Couple; months: Record<string, Month>; expenses: Expense[]; // celles du couple et les miennes, privées
  sources: Source[]; vault: Record<string, number>; mine: Project[]; ours: Project[]; owned: Owned; loaded: number; error?: string; slow?: boolean;
  waiting: Record<string, number>; // changements pas encore envoyés, par collection
};
type State = Store & { own: Expense[] };
const EMPTY: State = { own: [], months: {}, expenses: [], sources: [], vault: {}, mine: [], ours: [], owned: {}, loaded: 0, waiting: {} };
type Meta = { metadata: { hasPendingWrites: boolean } };
const LIVE = { includeMetadataChanges: true };

export function useStore(uid?: string): Store {
  const [s, set] = useState<State>(EMPTY);
  const put = (p: Partial<State>, done = false, wait?: [string, Meta[]]) => set(o => ({
    ...o, ...p, loaded: o.loaded + (done ? 1 : 0),
    waiting: wait ? { ...o.waiting, [wait[0]]: wait[1].filter(d => d.metadata.hasPendingWrites).length } : o.waiting,
  }));
  const fail = (e: Error) => { if (auth.currentUser) put({ error: e.message }); }; // à la déconnexion, les écoutes sont coupées : normal
  const minor = () => {}; // projets et hutte : un refus ne doit pas bloquer le reste de l'app
  const list = (q: { docs: { id: string; data: () => unknown }[] }, shared: boolean) => q.docs.map(d => ({ saved: {}, ...(d.data() as object), id: d.id, shared }) as unknown as Project);
  useEffect(() => {
    set(EMPTY);
    if (!uid) return;
    const stop = [
      onSnapshot(user(uid), LIVE, d => {
        // Absent de cet appareil ne veut pas dire inexistant : on attend la réponse du serveur.
        if (!d.exists() && d.metadata.fromCache) return put({ slow: true });
        put({ profile: d.exists() ? (d.data() as Profile) : null, slow: false }, false, ['p', [d]]);
      }, fail),
      onSnapshot(collection(db, 'users', uid, 'vault'), LIVE, q => put({ vault: Object.fromEntries(q.docs.map(d => [d.id, d.data().amount])) }, false, ['v', q.docs]), fail),
      onSnapshot(collection(db, 'users', uid, 'expenses'), LIVE, q => put({ own: q.docs.map(d => ({ id: d.id, ...d.data(), mine: true, pending: d.metadata.hasPendingWrites }) as Expense) }, false, ['x', q.docs]), minor),
      onSnapshot(collection(db, 'users', uid, 'projects'), LIVE, q => put({ mine: list(q, false) }, false, ['pm', q.docs]), minor),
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
      onSnapshot(sub(cid, 'projects'), LIVE, q => put({ ours: list(q, true) }, false, ['po', q.docs]), minor),
      onSnapshot(doc(sub(cid, 'hut'), 'main'), LIVE, d => put({ owned: d.exists() ? (d.data() as Owned) : {} }, false, ['h', [d]]), minor),
    ];
    return () => stop.forEach(f => f());
  }, [cid]);
  // Avant la 1.3, les dépenses perso étaient chez le couple : chacun déplace les siennes, et celles de l'autre sont masquées en attendant.
  const moved = useRef(new Set<string>());
  useEffect(() => {
    if (!uid || !cid) return;
    for (const e of s.expenses) if (isOwn(e) && e.paidBy === uid && !moved.current.has(e.id)) { moved.current.add(e.id); saveExpense({ uid, cid }, e, e).catch(() => {}); }
  }, [s.expenses, uid, cid]);
  const expenses = useMemo(() => {
    const ids = new Set(s.own.map(e => e.id));
    return [...s.own, ...s.expenses.filter(e => !ids.has(e.id) && (!isOwn(e) || e.paidBy === uid))].sort((a, b) => b.date.localeCompare(a.date));
  }, [s.own, s.expenses, uid]);
  return { ...s, expenses };
}
