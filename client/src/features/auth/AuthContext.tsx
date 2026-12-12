import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '@/lib/api';
import type { User, ApiResponse } from '@/types';
import {
  signInWithGoogle as firebaseGoogleSignIn,
  signUpWithFirebaseEmail,
  signInWithFirebaseEmail,
  checkCurrentEmailVerified,
  resendVerificationEmail as firebaseResendVerification,
  getFirebaseCurrentIdToken,
  firebaseSignOutUser,
  isFirebaseConfigured,
  isGmailAddress,
} from '@/lib/firebase';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isFirebaseReady: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (data: { name: string; email: string; password: string }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  registerWithFirebase: (data: {
    name: string;
    email: string;
    password: string;
  }) => Promise<{ needsVerification: boolean; email: string }>;
  completeFirebaseRegistration: (name?: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isFirebaseReady = isFirebaseConfigured();

  const refreshUser = async () => {
    try {
      const response = await api.get<ApiResponse<User>>('/auth/me');
      if (response.data.success && response.data.data) {
        setUser(response.data.data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  /**
   * One-click Google sign in / sign up using Firebase
   * Strictly enforces verified Gmail account
   */
  const loginWithGoogle = async () => {
    const { idToken, name } = await firebaseGoogleSignIn();
    const response = await api.post<ApiResponse<User>>('/auth/firebase', {
      idToken,
      name,
    });
    if (response.data.success && response.data.data) {
      setUser(response.data.data);
    }
  };

  /**
   * Sign up with Firebase using Gmail and Password.
   * Sends email verification to Gmail inbox.
   */
  const registerWithFirebase = async (data: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ needsVerification: boolean; email: string }> => {
    if (!isGmailAddress(data.email)) {
      throw new Error('Only Gmail accounts (@gmail.com) are allowed to create an account.');
    }
    await signUpWithFirebaseEmail(data.name, data.email, data.password);
    return { needsVerification: true, email: data.email };
  };

  /**
   * Finalizes Firebase registration after the user clicks the verification link in their Gmail
   */
  const completeFirebaseRegistration = async (name?: string) => {
    const isVerified = await checkCurrentEmailVerified();
    if (!isVerified) {
      throw new Error(
        'Your Gmail address has not been verified yet. Please click the link sent to your inbox, then try again.'
      );
    }
    const idToken = await getFirebaseCurrentIdToken();
    if (!idToken) {
      throw new Error('Firebase session not found. Please log in again.');
    }

    const response = await api.post<ApiResponse<User>>('/auth/firebase', {
      idToken,
      name,
    });
    if (response.data.success && response.data.data) {
      setUser(response.data.data);
    }
  };

  const resendVerification = async () => {
    await firebaseResendVerification();
  };

  /**
   * Standard or Firebase email/password login
   */
  const login = async (credentials: { email: string; password: string }) => {
    // If Firebase is configured, authenticate via Firebase
    if (isFirebaseReady) {
      try {
        const { idToken } = await signInWithFirebaseEmail(credentials.email, credentials.password);
        const response = await api.post<ApiResponse<User>>('/auth/firebase', { idToken });
        if (response.data.success && response.data.data) {
          setUser(response.data.data);
          return;
        }
      } catch (fbErr: any) {
        // If it's a verification or domain error, throw immediately
        if (
          fbErr.message?.includes('verified') ||
          fbErr.message?.includes('Only Gmail') ||
          fbErr.code === 'auth/wrong-password' ||
          fbErr.code === 'auth/user-not-found' ||
          fbErr.code === 'auth/invalid-credential'
        ) {
          throw fbErr;
        }
      }
    }

    // Fallback or legacy login endpoint
    const response = await api.post<ApiResponse<User>>('/auth/login', credentials);
    if (response.data.success && response.data.data) {
      setUser(response.data.data);
    }
  };

  /**
   * Standard registration fallback (enforces Gmail on server as well)
   */
  const register = async (data: { name: string; email: string; password: string }) => {
    if (!isGmailAddress(data.email)) {
      throw new Error('Only Gmail accounts (@gmail.com) are allowed to create an account.');
    }
    const response = await api.post<ApiResponse<User>>('/auth/register', data);
    if (response.data.success && response.data.data) {
      setUser(response.data.data);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      await firebaseSignOutUser();
      setUser(null);
    }
  };

  const updateUser = async (updates: Partial<User>) => {
    const response = await api.patch<ApiResponse<User>>('/users/me', updates);
    if (response.data.success && response.data.data) {
      setUser(response.data.data);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isFirebaseReady,
        login,
        register,
        loginWithGoogle,
        registerWithFirebase,
        completeFirebaseRegistration,
        resendVerification,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
