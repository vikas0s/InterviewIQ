import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification as firebaseSendEmailVerification,
  signOut as firebaseSignOut,
  updateProfile,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

export const isFirebaseConfigured = (): boolean => {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes('your-')
  );
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (typeof window !== 'undefined') {
  try {
    if (firebaseConfig.apiKey && firebaseConfig.projectId) {
      app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
      auth = getAuth(app);
      googleProvider = new GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: 'select_account' });
    }
  } catch (err) {
    console.warn('Firebase initialization error:', err);
  }
}

/**
 * Checks if the email address belongs strictly to @gmail.com or @googlemail.com
 */
export const isGmailAddress = (email: string): boolean => {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  return normalized.endsWith('@gmail.com') || normalized.endsWith('@googlemail.com');
};

/**
 * Ensures Firebase auth instance is initialized
 */
const getEnsuredAuth = (): Auth => {
  if (!auth) {
    throw new Error(
      'Firebase is not configured. Please add your Firebase configuration in client/.env'
    );
  }
  return auth;
};

/**
 * Sign in or Sign up using Firebase Google Authentication
 * Strictly verifies the user has a verified Gmail account.
 */
export const signInWithGoogle = async (): Promise<{
  idToken: string;
  email: string;
  name: string;
  user: FirebaseUser;
}> => {
  const authInstance = getEnsuredAuth();
  if (!googleProvider) {
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  }

  const result = await signInWithPopup(authInstance, googleProvider);
  const user = result.user;
  const email = user.email || '';

  // 1. Strict domain check: Only @gmail.com accounts are permitted
  if (!isGmailAddress(email)) {
    await firebaseSignOut(authInstance);
    throw new Error('Only Gmail accounts (@gmail.com) are allowed to create an account or sign in.');
  }

  // 2. Strict verification check: Email must be verified
  if (!user.emailVerified) {
    await firebaseSignOut(authInstance);
    throw new Error('Your Gmail address has not been verified. Please verify your Google account.');
  }

  const idToken = await user.getIdToken();

  return {
    idToken,
    email,
    name: user.displayName || email.split('@')[0],
    user,
  };
};

/**
 * Sign up with Email and Password using Firebase
 * Sends an email verification link and strictly requires verification before allowing account creation.
 */
export const signUpWithFirebaseEmail = async (
  name: string,
  email: string,
  pass: string
): Promise<{ user: FirebaseUser; needsVerification: boolean }> => {
  const authInstance = getEnsuredAuth();

  if (!isGmailAddress(email)) {
    throw new Error('Only Gmail accounts (@gmail.com) are allowed to create an account.');
  }

  const userCredential = await createUserWithEmailAndPassword(authInstance, email, pass);
  const user = userCredential.user;

  // Set user's name
  if (name.trim()) {
    await updateProfile(user, { displayName: name.trim() });
  }

  // Send verification email to the Gmail address
  await firebaseSendEmailVerification(user);

  return {
    user,
    needsVerification: true,
  };
};

/**
 * Sign in with Email and Password using Firebase
 * Verifies that the email is verified and ends with @gmail.com
 */
export const signInWithFirebaseEmail = async (
  email: string,
  pass: string
): Promise<{ idToken: string; user: FirebaseUser }> => {
  const authInstance = getEnsuredAuth();

  if (!isGmailAddress(email)) {
    throw new Error('Only Gmail accounts (@gmail.com) are allowed.');
  }

  const userCredential = await signInWithEmailAndPassword(authInstance, email, pass);
  const user = userCredential.user;

  // Reload user to get latest emailVerified status
  await user.reload();

  if (!user.emailVerified) {
    throw new Error(
      'Your Gmail address has not been verified yet. Please check your inbox for the verification link.'
    );
  }

  const idToken = await user.getIdToken();
  return { idToken, user };
};

/**
 * Check if the current Firebase user's email has been verified
 */
export const checkCurrentEmailVerified = async (): Promise<boolean> => {
  const authInstance = auth;
  if (!authInstance || !authInstance.currentUser) return false;
  await authInstance.currentUser.reload();
  return authInstance.currentUser.emailVerified;
};

/**
 * Resend verification email to current user
 */
export const resendVerificationEmail = async (): Promise<void> => {
  const authInstance = getEnsuredAuth();
  if (!authInstance.currentUser) {
    throw new Error('No user is currently signed in to resend verification.');
  }
  await firebaseSendEmailVerification(authInstance.currentUser);
};

export const getFirebaseCurrentIdToken = async (): Promise<string | null> => {
  const authInstance = auth;
  if (!authInstance || !authInstance.currentUser) return null;
  return authInstance.currentUser.getIdToken(true);
};

export const firebaseSignOutUser = async (): Promise<void> => {
  if (auth) {
    await firebaseSignOut(auth);
  }
};

export { auth };

