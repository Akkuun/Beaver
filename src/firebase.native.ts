// Version Android : la configuration vient de google-services.json. Firestore garde les données et
// les écritures en attente sur l'appareil, même si l'app est fermée sans réseau.
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';

export const auth = getAuth();
export const db = getFirestore();

export { createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updatePassword } from '@react-native-firebase/auth';
export { addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, setDoc, updateDoc, writeBatch } from '@react-native-firebase/firestore';
