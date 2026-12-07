import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth } from "../firebase";

export interface AuthErrorDetails {
  message: string;
  requiresEmailProviderSetup: boolean;
}

export function mapFirebaseAuthError(error: unknown): AuthErrorDetails {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const rawMessage = error instanceof Error ? error.message : String(error);

  switch (code) {
    case "auth/operation-not-allowed":
      return {
        message:
          "Email/Password sign-in is not enabled in Firebase Authentication yet. Enable the Email/Password provider in Firebase Console (Authentication → Sign-in method), or use Google Sign-In below.",
        requiresEmailProviderSetup: true,
      };
    case "auth/email-already-in-use":
      return {
        message: "An account with this email already exists. Please sign in instead.",
        requiresEmailProviderSetup: false,
      };
    case "auth/invalid-email":
      return {
        message: "Please enter a valid email address.",
        requiresEmailProviderSetup: false,
      };
    case "auth/weak-password":
      return {
        message: "Password must be at least 6 characters long.",
        requiresEmailProviderSetup: false,
      };
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return {
        message: "Incorrect email or password. Please check your credentials and try again.",
        requiresEmailProviderSetup: false,
      };
    case "auth/too-many-requests":
      return {
        message: "Too many failed attempts. Please wait a few minutes or reset your password.",
        requiresEmailProviderSetup: false,
      };
    case "auth/popup-closed-by-user":
      return {
        message: "Sign-in popup was closed before completing authentication.",
        requiresEmailProviderSetup: false,
      };
    case "auth/unauthorized-domain":
      return {
        message:
          "This app domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.",
        requiresEmailProviderSetup: false,
      };
    default:
      return {
        message: rawMessage || "Authentication could not be completed. Please try again.",
        requiresEmailProviderSetup: false,
      };
  }
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  displayName: string;
  registerWithEmail: (params: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<User>;
  signInWithEmail: (params: { email: string; password: string }) => Promise<User>;
  signInWithGoogle: () => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateAccountDisplayName: (fullName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const registerWithEmail = useCallback(
    async ({ fullName, email, password }: { fullName: string; email: string; password: string }) => {
      const cleanName = fullName.trim();
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (cleanName) {
        await updateProfile(credential.user, { displayName: cleanName });
        await credential.user.reload().catch(() => undefined);
      }
      setUser(auth.currentUser ?? credential.user);
      return auth.currentUser ?? credential.user;
    },
    []
  );

  const signInWithEmail = useCallback(
    async ({ email, password }: { email: string; password: string }) => {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(credential.user);
      return credential.user;
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const credential = await signInWithPopup(auth, provider);
    setUser(credential.user);
    return credential.user;
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const updateAccountDisplayName = useCallback(async (fullName: string) => {
    if (!auth.currentUser) return;
    const clean = fullName.trim();
    if (!clean) return;
    await updateProfile(auth.currentUser, { displayName: clean });
    await auth.currentUser.reload().catch(() => undefined);
    setUser(auth.currentUser);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
  }, []);

  const displayName =
    user?.displayName?.trim() ||
    (user?.email ? user.email.split("@")[0] : "") ||
    "Student";

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        displayName,
        registerWithEmail,
        signInWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        updateAccountDisplayName,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
