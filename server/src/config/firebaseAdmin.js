import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import env from './env.js';
import logger from '../utils/logger.js';
import ApiError from '../utils/ApiError.js';
import fs from 'fs';

let firebaseAdminInitialized = false;

try {
  if (getApps().length === 0) {
    if (env.FIREBASE_SERVICE_ACCOUNT_PATH && fs.existsSync(env.FIREBASE_SERVICE_ACCOUNT_PATH)) {
      const serviceAccount = JSON.parse(fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8'));
      initializeApp({
        credential: cert(serviceAccount),
      });
      firebaseAdminInitialized = true;
      logger.info('Firebase Admin initialized with service account file.');
    } else if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
      initializeApp({
        credential: cert({
          projectId: env.FIREBASE_PROJECT_ID,
          clientEmail: env.FIREBASE_CLIENT_EMAIL,
          privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
      firebaseAdminInitialized = true;
      logger.info('Firebase Admin initialized with environment credentials.');
    } else if (env.FIREBASE_PROJECT_ID) {
      initializeApp({
        projectId: env.FIREBASE_PROJECT_ID,
      });
      firebaseAdminInitialized = true;
      logger.info(`Firebase Admin initialized with project ID: ${env.FIREBASE_PROJECT_ID}`);
    }
  } else {
    firebaseAdminInitialized = true;
  }
} catch (error) {
  logger.warn('Firebase Admin SDK initialization skipped or encountered error:', { error: error.message });
}

/**
 * Validates if an email is a Gmail address (@gmail.com or @googlemail.com)
 */
export const isGmailAddress = (email) => {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  return normalized.endsWith('@gmail.com') || normalized.endsWith('@googlemail.com');
};

/**
 * Verifies a Firebase ID token and strictly validates that:
 * 1. The account email is a valid Gmail address (@gmail.com)
 * 2. The Gmail account has been verified (email_verified === true)
 */
export const verifyFirebaseIdToken = async (idToken) => {
  if (!idToken || typeof idToken !== 'string') {
    throw ApiError.badRequest('Firebase ID token is required');
  }

  let decoded = null;

  // 1. Try Firebase Admin SDK first if initialized
  if (firebaseAdminInitialized) {
    try {
      const auth = getAuth();
      decoded = await auth.verifyIdToken(idToken);
    } catch (err) {
      logger.warn('Firebase Admin verifyIdToken error, attempting fallback verification:', { error: err.message });
    }
  }

  // 2. Fallback to Google OAuth2 tokeninfo verification
  if (!decoded) {
    try {
      const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
      if (response.ok) {
        const data = await response.json();
        decoded = {
          uid: data.sub || data.user_id,
          email: data.email,
          email_verified: data.email_verified === 'true' || data.email_verified === true,
          name: data.name,
          picture: data.picture,
        };
      } else {
        const errorText = await response.text();
        logger.error('Google tokeninfo validation failed:', { status: response.status, body: errorText });
        throw ApiError.unauthorized('Invalid or expired Firebase authentication token');
      }
    } catch (fetchErr) {
      if (fetchErr instanceof ApiError) throw fetchErr;
      logger.error('Token verification request failed:', { error: fetchErr.message });
      throw ApiError.unauthorized('Failed to verify authentication token. Please try again.');
    }
  }

  if (!decoded || !decoded.email) {
    throw ApiError.unauthorized('Invalid token payload: missing email address');
  }

  const email = decoded.email.trim().toLowerCase();

  // Strict Gmail check
  if (!isGmailAddress(email)) {
    throw ApiError.badRequest('Only Gmail accounts (@gmail.com) are allowed to create an account or sign in.');
  }

  // Strict email verification check
  const isVerified = decoded.email_verified === true || decoded.email_verified === 'true';
  if (!isVerified) {
    throw ApiError.badRequest('Your Gmail address has not been verified yet. Please verify your email before creating an account.');
  }

  return {
    uid: decoded.uid || decoded.sub,
    email,
    emailVerified: true,
    name: decoded.name || email.split('@')[0],
    picture: decoded.picture || '',
  };
};

export default {
  verifyFirebaseIdToken,
  isGmailAddress,
};
