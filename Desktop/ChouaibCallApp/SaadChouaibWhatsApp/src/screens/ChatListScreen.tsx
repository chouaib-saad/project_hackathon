import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Appbar, Avatar, List, useTheme, Text, FAB } from 'react-native-paper';
import { ref, onValue } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { Thread, User } from '../types';
import { spacing } from '../theme';
import { format } from 'date-fns';

export function ChatListScreen({ navigation }: any) {
    const theme = useTheme();
    const { user } = useAuth();
    const [threads, setThreads] = useState<Thread[]>([]);
    const [users, setUsers] = useState<Record<string, User>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        // Fetch all users to map IDs to names/avatars
        const usersRef = ref(database, DB_PATHS.USERS);
        const unsubscribeUsers = onValue(usersRef, (snapshot) => {
            if (snapshot.exists()) {
                setUsers(snapshot.val());
            }
        });

        // Fetch threads
        const threadsRef = ref(database, DB_PATHS.THREADS);
        const unsubscribeThreads = onValue(threadsRef, (snapshot) => {
            if (snapshot.exists()) {
                const allThreads = snapshot.val();
                const myThreads = Object.values(allThreads)
                    .filter((thread: any) => thread.participants && thread.participants.includes(user.id))
                    .sort((a: any, b: any) => {
                        const timeA = a.lastMessage?.timestamp || 0;
                        const timeB = b.lastMessage?.timestamp || 0;
                        return timeB - timeA;
                    }) as Thread[];
                setThreads(myThreads);
            } else {
                setThreads([]);
            }
            setLoading(false);
        });

        return () => {
            unsubscribeUsers();
            unsubscribeThreads();
        };
    }, [user]);

    const getOtherParticipant = (thread: Thread) => {
        const otherUserId = thread.participants.find((id) => id !== user?.id);
        return otherUserId ? users[otherUserId] : null;
    };

    const handleThreadPress = (thread: Thread) => {
        const otherUser = getOtherParticipant(thread);
        if (otherUser) {
            navigation.navigate('ChatThread', { contact: otherUser });
        }
    };

    const renderItem = ({ item }: { item: Thread }) => {
        const otherUser = getOtherParticipant(item);
        if (!otherUser) return null;

        const lastMessage = item.lastMessage;
        const isUnread = (item.unreadCount || 0) > 0 && lastMessage?.senderId !== user?.id;

        return (
            <List.Item
                title={otherUser.name}
                description={
                    lastMessage
                        ? (lastMessage.type === 'image' ? '📷 Image' : lastMessage.content)
                        : 'No messages yet'
                }
                titleStyle={[
                    styles.title,
                    isUnread && { fontWeight: 'bold' }
                ]}
                descriptionStyle={[
                    styles.description,
                    isUnread && { color: theme.colors.primary, fontWeight: 'bold' }
                ]}
                left={(props) =>
                    otherUser.avatarUrl ? (
                        <Avatar.Image {...props} source={{ uri: otherUser.avatarUrl }} size={50} />
                    ) : (
                        <Avatar.Text {...props} label={otherUser.name[0]} size={50} />
                    )
                }
                right={() => (
                    <View style={styles.metaContainer}>
                        {lastMessage && (
                            <Text style={[
                                styles.timestamp,
                                isUnread && { color: theme.colors.primary, fontWeight: 'bold' }
                            ]}>
                                {format(lastMessage.timestamp, 'HH:mm')}
                            </Text>
                        )}
                        {isUnread && (
                            <View style={[styles.badge, { backgroundColor: theme.colors.secondary }]}>
                                <Text style={styles.badgeText}>{item.unreadCount}</Text>
                            </View>
                        )}
                    </View>
                )}
                onPress={() => handleThreadPress(item)}
                style={styles.item}
            />
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                <Appbar.Content title="Chats" titleStyle={{ color: '#FFFFFF' }} />
                <Appbar.Action icon="magnify" iconColor="#FFFFFF" onPress={() => { }} />
                <Appbar.Action icon="dots-vertical" iconColor="#FFFFFF" onPress={() => { }} />
            </Appbar.Header>

            <FlatList
                data={threads}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    !loading ? (
                        <View style={styles.emptyContainer}>
                            <Text style={{ color: theme.colors.outline }}>
                                No chats yet. Start a conversation!
                            </Text>
                        </View>
                    ) : null
                }
            />

            <FAB
                icon="message-plus"
                style={[styles.fab, { backgroundColor: theme.colors.secondary }]}
                onPress={() => navigation.navigate('Contacts')}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContent: {
        paddingVertical: spacing.xs,
    },
    item: {
        paddingVertical: spacing.sm,
    },
    title: {
        fontSize: 16,
        marginBottom: 2,
    },
    description: {
        fontSize: 14,
    },
    metaContainer: {
        alignItems: 'flex-end',
        justifyContent: 'center',
        marginLeft: spacing.sm,
    },
    timestamp: {
        fontSize: 12,
        marginBottom: 4,
    },
    badge: {
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
    },
    fab: {
        position: 'absolute',
        right: spacing.md,
        bottom: spacing.md,
    },
});
