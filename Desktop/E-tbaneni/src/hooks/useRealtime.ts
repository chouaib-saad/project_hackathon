'use client';

import { useEffect, useState, useCallback } from 'react';
import { ref, onValue, off } from 'firebase/database';
import { firebaseDatabase } from '@/lib/firebase/config';

export function useRealtime<T>(path: string, initialValue: T): { data: T; loading: boolean; error: Error | null } {
    const [data, setData] = useState<T>(initialValue);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        const dbRef = ref(firebaseDatabase, path);

        const unsubscribe = onValue(
            dbRef,
            (snapshot) => {
                if (snapshot.exists()) {
                    setData(snapshot.val());
                }
                setLoading(false);
            },
            (err) => {
                setError(err);
                setLoading(false);
            }
        );

        return () => {
            off(dbRef);
        };
    }, [path]);

    return { data, loading, error };
}

export function useRealtimeList<T>(
    path: string
): { data: T[]; loading: boolean; error: Error | null } {
    const [data, setData] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        const dbRef = ref(firebaseDatabase, path);

        const unsubscribe = onValue(
            dbRef,
            (snapshot) => {
                if (snapshot.exists()) {
                    const items: T[] = [];
                    snapshot.forEach((child) => {
                        items.push({ id: child.key, ...child.val() } as T);
                    });
                    setData(items);
                } else {
                    setData([]);
                }
                setLoading(false);
            },
            (err) => {
                setError(err);
                setLoading(false);
            }
        );

        return () => {
            off(dbRef);
        };
    }, [path]);

    return { data, loading, error };
}
