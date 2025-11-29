import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    User as FirebaseUser,
} from 'firebase/auth';
import { ref, set, get, onValue, onDisconnect } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, database, DB_PATHS } from '../services/firebase';
import { User } from '../types';

interface AuthContextType {
    user: User | null;
    firebaseUser: FirebaseUser | null;
    loading: boolean;
    register: (email: string, password: string, userData: Partial<User>) => Promise<void>;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    updateUserProfile: (userId: string, updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Listen to auth state changes
        const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
            setFirebaseUser(fbUser);

            if (fbUser) {
                // Fetch user data from Realtime Database
                const userRef = ref(database, `${DB_PATHS.USERS}/${fbUser.uid}`);

                const unsubscribeUser = onValue(userRef, (snapshot) => {
                    if (snapshot.exists()) {
                        setUser(snapshot.val() as User);
                    }
                    setLoading(false);
                });

                // Set presence to online
                const presenceRef = ref(database, `${DB_PATHS.PRESENCE}/${fbUser.uid}`);
                await set(presenceRef, {
                    status: 'online',
                    lastSeen: Date.now(),
                });

                // Set offline on disconnect
                onDisconnect(presenceRef).set({
                    status: 'offline',
                    lastSeen: Date.now(),
                });

                return () => unsubscribeUser();
            } else {
                setUser(null);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const register = async (
        email: string,
        password: string,
        userData: Partial<User>
    ) => {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const { uid } = userCredential.user;

            // Create user profile in Realtime Database
            const newUser: User = {
                id: uid,
                email,
                name: userData.name || '',
                pseudo: userData.pseudo || '',
                phone: userData.phone || '',
                avatarUrl: userData.avatarUrl || '',
                status: 'Hey there! I am using WhatsApp',
                lastSeen: Date.now(),
                presence: 'online',
            };

            await set(ref(database, `${DB_PATHS.USERS}/${uid}`), newUser);
        } catch (error) {
            console.error('Registration error:', error);
            throw error;
        }
    };

    const login = async (email: string, password: string) => {
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    };

    const logout = async () => {
        try {
            if (firebaseUser) {
                // Set presence to offline
                const presenceRef = ref(database, `${DB_PATHS.PRESENCE}/${firebaseUser.uid}`);
                await set(presenceRef, {
                    status: 'offline',
                    lastSeen: Date.now(),
                });
            }

            await signOut(auth);
            await AsyncStorage.clear();
        } catch (error) {
            console.error('Logout error:', error);
            throw error;
        }
    };

    const updateUserProfile = async (userId: string, updates: Partial<User>) => {
        try {
            const userRef = ref(database, `${DB_PATHS.USERS}/${userId}`);
            const snapshot = await get(userRef);

            if (snapshot.exists()) {
                const currentData = snapshot.val();
                await set(userRef, { ...currentData, ...updates });
            }
        } catch (error) {
            console.error('Update profile error:', error);
            throw error;
        }
    };

    const value: AuthContextType = {
        user,
        firebaseUser,
        loading,
        register,
        login,
        logout,
        updateUserProfile,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
