import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Appbar, FAB, useTheme, Text } from 'react-native-paper';

import { ref, onValue, remove } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { ContactListItem } from '../components/ContactListItem';
import { User } from '../types';
import { spacing } from '../theme';

export function ContactsScreen({ navigation }: any) {
    const theme = useTheme();
    const { user } = useAuth();
    const [contacts, setContacts] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        if (!user) return;

        const usersRef = ref(database, DB_PATHS.USERS);
        const unsubscribe = onValue(usersRef, (snapshot) => {
            if (snapshot.exists()) {
                const usersData = snapshot.val();
                const usersList = Object.values(usersData).filter(
                    (u: any) => u.id !== user.id
                ) as User[];
                setContacts(usersList);
            } else {
                setContacts([]);
            }
            setLoading(false);
            setRefreshing(false);
        });

        return () => unsubscribe();
    }, [user]);

    const handleDelete = async (userId: string) => {
        try {
            await remove(ref(database, `${DB_PATHS.USERS}/${userId}`));
        } catch (error) {
            console.error('Error deleting contact:', error);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
    };

    const handleContactPress = (contact: User) => {
        navigation.navigate('ChatThread', { contact });
    };

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Text>Loading animation...</Text>
            <Text style={[styles.emptyText, { color: theme.colors.outline }]}>
                No contacts yet. Add your first contact!
            </Text>
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                <Appbar.Content title="Contacts" titleStyle={{ color: '#FFFFFF' }} />
                <Appbar.Action icon="magnify" iconColor="#FFFFFF" onPress={() => { }} />
            </Appbar.Header>

            <FlatList
                data={contacts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <ContactListItem
                        contact={item}
                        onDelete={handleDelete}
                        onPress={() => handleContactPress(item)}
                    />
                )}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        colors={[theme.colors.primary]}
                    />
                }
                ListEmptyComponent={!loading ? renderEmpty : null}
                contentContainerStyle={contacts.length === 0 ? styles.emptyList : undefined}
            />

            <FAB
                icon="account-plus"
                style={[styles.fab, { backgroundColor: theme.colors.secondary }]}
                onPress={() => navigation.navigate('Profile')}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    emptyList: {
        flex: 1,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    emptyAnimation: {
        width: 200,
        height: 200,
    },
    emptyText: {
        fontSize: 16,
        textAlign: 'center',
        marginTop: spacing.md,
    },
    fab: {
        position: 'absolute',
        right: spacing.md,
        bottom: spacing.md,
    },
});
