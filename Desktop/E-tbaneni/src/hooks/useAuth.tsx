'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
    User as FirebaseUser,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut as firebaseSignOut,
    sendPasswordResetEmail
} from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/config';
import { getUser, getEcoUser, createUser, createEcoUser, updateUser } from '@/lib/services/ecoService';
import { User, EcoUser, CombinedUser } from '@/types/user';

interface AuthContextType {
    user: CombinedUser | null;
    firebaseUser: FirebaseUser | null;
    loading: boolean;
    error: string | null;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, name: string, username: string) => Promise<void>;
    signOut: () => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    refreshUser: () => Promise<void>;
    isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<CombinedUser | null>(null);
    const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@email.com';
    const isAdmin = user?.email === adminEmail;

    const loadUserData = async (uid: string) => {
        try {
            const [userData, ecoData] = await Promise.all([
                getUser(uid),
                getEcoUser(uid)
            ]);

            if (userData) {
                setUser({
                    ...userData,
                    eco: ecoData
                });

                // Update last seen
                await updateUser(uid, { lastSeen: Date.now(), status: 'online' });
            }
        } catch (err) {
            console.error('Error loading user data:', err);
        }
    };

    const refreshUser = async () => {
        if (firebaseUser) {
            await loadUserData(firebaseUser.uid);
        }
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
            setFirebaseUser(fbUser);

            if (fbUser) {
                await loadUserData(fbUser.uid);
            } else {
                setUser(null);
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const signIn = async (email: string, password: string) => {
        try {
            setError(null);
            setLoading(true);
            await signInWithEmailAndPassword(firebaseAuth, email, password);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to sign in';
            setError(errorMessage);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const signUp = async (email: string, password: string, name: string, username: string) => {
        try {
            setError(null);
            setLoading(true);
            const { user: fbUser } = await createUserWithEmailAndPassword(firebaseAuth, email, password);

            // Create user records in Firebase Realtime Database
            await Promise.all([
                createUser(fbUser.uid, { email, name, username, phone: '' }),
                createEcoUser(fbUser.uid, email)
            ]);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to sign up';
            setError(errorMessage);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const signOut = async () => {
        try {
            if (firebaseUser) {
                await updateUser(firebaseUser.uid, { status: 'offline', lastSeen: Date.now() });
            }
            await firebaseSignOut(firebaseAuth);
            setUser(null);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to sign out';
            setError(errorMessage);
            throw err;
        }
    };

    const resetPassword = async (email: string) => {
        try {
            setError(null);
            await sendPasswordResetEmail(firebaseAuth, email);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to send reset email';
            setError(errorMessage);
            throw err;
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            firebaseUser,
            loading,
            error,
            signIn,
            signUp,
            signOut,
            resetPassword,
            refreshUser,
            isAdmin
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
