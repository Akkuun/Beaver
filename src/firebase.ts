// Version navigateur : réservée à la démo locale (`npm run demo`), toujours branchée sur l'émulateur.
// Sur Android, Metro prend firebase.native.ts, qui doit exporter les mêmes noms.
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const app = initializeApp({ apiKey: 'demo', projectId: 'demo-beaver', appId: 'demo' });
export const auth = getAuth(app);
export const db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
// L'émulateur est sur la machine qui sert la page (utile depuis un téléphone).
const host = window.location.hostname;
connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
connectFirestoreEmulator(db, host, 8080);

/** Démo : un faux compte Google, accepté seulement par l'émulateur. */
export const askGoogle = async () => ({
  name: 'Robin',
  credential: GoogleAuthProvider.credential(JSON.stringify({ sub: 'demo-google', email: 'robin@demo.fr', email_verified: true })),
});

export { createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail, signInWithCredential, signInWithEmailAndPassword, signOut, updatePassword } from 'firebase/auth';
export { addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
