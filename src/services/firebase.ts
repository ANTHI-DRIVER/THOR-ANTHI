import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Analytics, getAnalytics, isSupported } from 'firebase/analytics';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyAcp5QG6zkGgImucBo2jZ7sRS8VCxvusHs",
  authDomain: "thor-anthi.firebaseapp.com",
  projectId: "thor-anthi",
  storageBucket: "thor-anthi.firebasestorage.app",
  messagingSenderId: "867363043214",
  appId: "1:867363043214:web:d4db7e6f8d81111d4b56df",
  measurementId: "G-66S2GKHJ20",
};

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let analyticsInstance: Analytics | null = null;
let firebaseInitError: string | null = null;

try {
  appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  dbInstance = getFirestore(appInstance);
  authInstance = getAuth(appInstance);
} catch (err) {
  firebaseInitError = err instanceof Error ? err.message : String(err);
  console.warn('[THOR por ANTHI] Error inicializando Firebase (modo local activo):', firebaseInitError);
}

// Analytics protegido para no fallar si el navegador no lo soporta o hay bloqueadores
if (typeof window !== 'undefined' && appInstance) {
  isSupported()
    .then((supported) => {
      if (!supported || !appInstance) return;
      try {
        analyticsInstance = getAnalytics(appInstance);
      } catch (err) {
        console.warn('[THOR por ANTHI] Analytics no disponible:', err);
      }
    })
    .catch(() => {
      // Silencioso si el navegador/bloqueador rechaza Analytics
    });
}

export const app = appInstance;
export const db = dbInstance;
export const auth = authInstance;
export const getSafeAnalytics = (): Analytics | null => analyticsInstance;
export const getFirebaseInitError = (): string | null => firebaseInitError;
