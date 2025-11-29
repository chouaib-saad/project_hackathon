import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, FlatList, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Appbar, Avatar, useTheme } from 'react-native-paper';
import { ref, onValue, push, set, update, remove } from 'firebase/database';
import * as ImagePicker from 'expo-image-picker';
import { database, DB_PATHS } from '../services/firebase';
import { uploadImage, BUCKETS } from '../services/supabase';
import { useAuth } from '../context/AuthContext';
import { ChatBubble } from '../components/ChatBubble';
import { Composer } from '../components/Composer';
import { TypingIndicator } from '../components/TypingIndicator';
import { Message, User } from '../types';
import { spacing } from '../theme';

export function ChatThreadScreen({ route, navigation }: any) {
    const theme = useTheme();
    const { user } = useAuth();
    const { contact } = route.params as { contact: User };

    const [messages, setMessages] = useState<Message[]>([]);
    const [isContactTyping, setIsContactTyping] = useState(false);
    const flatListRef = useRef<FlatList>(null);
    const [realtimeContact, setRealtimeContact] = useState<User>(contact);

    const threadId = [user?.id, contact.id].sort().join('_');

    useEffect(() => {
        if (!user) return;

        // Listen to contact updates
        const contactRef = ref(database, `${DB_PATHS.USERS}/${contact.id}`);
        const unsubscribeContact = onValue(contactRef, (snapshot) => {
            if (snapshot.exists()) {
                setRealtimeContact(snapshot.val());
            }
        });

        // Listen to messages
        const messagesRef = ref(database, `${DB_PATHS.MESSAGES}/${threadId}`);
        const unsubscribeMessages = onValue(messagesRef, (snapshot) => {
            if (snapshot.exists()) {
                const messagesData = snapshot.val();
                const messagesList = Object.entries(messagesData).map(([id, data]: [string, any]) => ({
                    id,
                    ...data,
                })) as Message[];
                setMessages(messagesList.sort((a, b) => a.timestamp - b.timestamp));

                // Mark messages as read
                messagesList.forEach((msg) => {
                    if (msg.senderId !== user.id && msg.status !== 'read') {
                        update(ref(database, `${DB_PATHS.MESSAGES}/${threadId}/${msg.id}`), {
                            status: 'read',
                        });
                    }
                });
            } else {
                setMessages([]);
            }
        });

        // Listen to typing indicator
        const typingRef = ref(database, `${DB_PATHS.TYPING}/${threadId}/${contact.id}`);
        const unsubscribeTyping = onValue(typingRef, (snapshot) => {
            if (snapshot.exists()) {
                const typingData = snapshot.val();
                // Ensure isTyping is always a boolean
                const isTyping = (typingData.isTyping === true || typingData.isTyping === "true") && (Date.now() - typingData.timestamp < 3000);
                setIsContactTyping(isTyping);
            } else {
                setIsContactTyping(false);
            }
        });

        return () => {
            unsubscribeContact();
            unsubscribeMessages();
            unsubscribeTyping();
        };
    }, [user, contact.id, threadId]);

    const sendMessage = async (content: string, type: 'text' | 'image' = 'text') => {
        if (!user) return;

        try {
            const messagesRef = ref(database, `${DB_PATHS.MESSAGES}/${threadId}`);
            const newMessageRef = push(messagesRef);

            const message: Message = {
                id: newMessageRef.key!,
                threadId,
                senderId: user.id,
                senderName: user.name,
                type,
                content,
                timestamp: Date.now(),
                status: 'sent',
            };

            await set(newMessageRef, message);

            // Update thread last message
            await set(ref(database, `${DB_PATHS.THREADS}/${threadId}`), {
                id: threadId,
                participants: [user.id, contact.id],
                lastMessage: message,
                unreadCount: 0,
                pinned: false,
            });

            // Stop typing indicator
            await handleTypingEnd();
        } catch (error) {
            console.error('Error sending message:', error);
            Alert.alert('Error', 'Failed to send message');
        }
    };

    const handleTypingStart = async () => {
        if (!user) return;
        try {
            await set(ref(database, `${DB_PATHS.TYPING}/${threadId}/${user.id}`), {
                isTyping: true,
                timestamp: Date.now(),
                userId: user.id,
                userName: user.name,
            });
        } catch (error) {
            console.error('Error setting typing indicator:', error);
        }
    };

    const handleTypingEnd = async () => {
        if (!user) return;
        try {
            await remove(ref(database, `${DB_PATHS.TYPING}/${threadId}/${user.id}`));
        } catch (error) {
            console.error('Error clearing typing indicator:', error);
        }
    };

    const handleImagePick = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Please grant photo library access.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                const fileName = `chat_${threadId}_${Date.now()}.jpg`;
                const { url, error } = await uploadImage(result.assets[0].uri, BUCKETS.CHAT_IMAGES, fileName);

                if (error || !url) {
                    Alert.alert('Error', 'Failed to upload image');
                    return;
                }

                await sendMessage(url, 'image');
            }
        } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert('Error', 'Failed to pick image');
        }
    };

    const renderMessage = ({ item }: { item: Message }) => (
        <ChatBubble
            message={item}
            isSent={item.senderId === user?.id}
            onLongPress={() => {
                const actions: any[] = [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Copy', onPress: () => { } },
                ];

                // Only allow edit/delete for own messages and text messages
                if (item.senderId === user?.id) {
                    if (item.type === 'text') {
                        actions.push({
                            text: 'Edit',
                            onPress: () => editMessage(item.id, item.content),
                        });
                    }
                    actions.push({
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => deleteMessage(item.id),
                    });
                }

                Alert.alert('Message Actions', 'Choose an action', actions);
            }}
        />
    );

    const editMessage = async (messageId: string, currentContent: string) => {
        Alert.prompt(
            'Edit Message',
            'Enter new message content:',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Save',
                    onPress: async (newContent?: string) => {
                        if (!newContent || newContent.trim() === '') return;
                        try {
                            await update(ref(database, `${DB_PATHS.MESSAGES}/${threadId}/${messageId}`), {
                                content: newContent.trim(),
                                edited: true,
                                editedAt: Date.now(),
                            });
                        } catch (error) {
                            console.error('Error editing message:', error);
                            Alert.alert('Error', 'Failed to edit message');
                        }
                    },
                },
            ],
            'plain-text',
            currentContent
        );
    };

    const deleteMessage = async (messageId: string) => {
        try {
            await remove(ref(database, `${DB_PATHS.MESSAGES}/${threadId}/${messageId}`));
        } catch (error) {
            console.error('Error deleting message:', error);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                {realtimeContact.avatarUrl ? (
                    <Avatar.Image source={{ uri: realtimeContact.avatarUrl }} size={40} />
                ) : (
                    <Avatar.Text label={realtimeContact.name[0]} size={40} />
                )}
                <Appbar.Content
                    title={realtimeContact.name}
                    titleStyle={{ color: '#FFFFFF' }}
                    subtitle={isContactTyping ? 'typing...' : realtimeContact.presence === 'online' ? 'online' : 'offline'}
                    subtitleStyle={{ color: '#E0E0E0' }}
                />
            </Appbar.Header>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
            >
                <View style={styles.chatContainer}>
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(item) => item.id}
                        renderItem={renderMessage}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                        onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                        style={{ flex: 1 }}
                        contentContainerStyle={{ paddingVertical: spacing.sm }}
                        showsVerticalScrollIndicator={true}
                        nestedScrollEnabled={true}
                        removeClippedSubviews={false}
                        initialNumToRender={20}
                        maxToRenderPerBatch={10}
                        windowSize={10}
                    />

                    {isContactTyping && <TypingIndicator />}
                </View>

                <Composer
                    onSend={(text) => sendMessage(text, 'text')}
                    onImagePick={handleImagePick}
                    onTypingStart={handleTypingStart}
                    onTypingEnd={handleTypingEnd}
                />
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    chatContainer: {
        flex: 1,
        backgroundColor: '#ECE5DD', // WhatsApp-style chat background color
    },
});
