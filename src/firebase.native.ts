// Version Android : la configuration vient de google-services.json. Firestore garde les données et
// les écritures en attente sur l'appareil, même si l'app est fermée sans réseau.
import { getAuth, GoogleAuthProvider } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const auth = getAuth();
export const db = getFirestore();

// Identifiant public du projet Firebase (« Web client ID » du fournisseur Google), pas un secret.
GoogleSignin.configure({ webClientId: '125948544420-phph6kpfnb3afpj06a38cgtpht7meg1h.apps.googleusercontent.com' });
/** Ouvre le choix du compte Google. Échoue avec « google-cancelled » si la personne referme la fenêtre. */
export async function askGoogle() {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  await GoogleSignin.signOut(); // sinon Google reprend le dernier compte sans demander
  const r = await GoogleSignin.signIn();
  if (r.type !== 'success') throw new Error('google-cancelled');
  return { name: r.data.user.givenName ?? '', credential: GoogleAuthProvider.credential(r.data.idToken) };
}

export { createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail, signInWithCredential, signInWithEmailAndPassword, signOut, updatePassword } from '@react-native-firebase/auth';
export { addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, setDoc, updateDoc, where, writeBatch } from '@react-native-firebase/firestore';
