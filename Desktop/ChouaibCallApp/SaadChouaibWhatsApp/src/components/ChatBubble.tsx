import React from 'react';
import { View, StyleSheet, Image, Pressable } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { Message } from '../types';
import { spacing, typography } from '../theme';

interface ChatBubbleProps {
    message: Message;
    isSent: boolean;
    onLongPress?: () => void;
}

export function ChatBubble({ message, isSent, onLongPress }: ChatBubbleProps) {
    const theme = useTheme();

    const formatTime = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusIcon = (status: Message['status']) => {
        switch (status) {
            case 'sent':
                return '✓';
            case 'delivered':
                return '✓✓';
            case 'read':
                return '✓✓';
            default:
                return '';
        }
    };

    const bubbleColor = isSent
        ? theme.colors.sentBubble
        : theme.colors.receivedBubble;

    return (
        <Pressable onLongPress={onLongPress}>
            <View style={[styles.container, isSent ? styles.sentContainer : styles.receivedContainer]}>
                <View style={[styles.bubble, { backgroundColor: bubbleColor }]}>
                    {!isSent && (
                        <Text style={[styles.senderName, { color: theme.colors.primary }]}>
                            {message.senderName}
                        </Text>
                    )}

                    {message.type === 'image' ? (
                        <Image source={{ uri: message.content }} style={styles.image} resizeMode="cover" />
                    ) : (
                        <Text style={[styles.content, { color: theme.colors.onSurface }]}>
                            {message.content}
                        </Text>
                    )}

                    <View style={styles.footer}>
                        {(message as any).edited && (
                            <Text style={[styles.timestamp, { color: theme.colors.outline, marginRight: 4 }]}>
                                edited
                            </Text>
                        )}
                        <Text style={[styles.timestamp, { color: theme.colors.outline }]}>
                            {formatTime(message.timestamp)}
                        </Text>
                        {isSent && (
                            <Text
                                style={[
                                    styles.status,
                                    {
                                        color: message.status === 'read' ? theme.colors.info : theme.colors.outline,
                                    },
                                ]}
                            >
                                {getStatusIcon(message.status)}
                            </Text>
                        )}
                    </View>
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        marginVertical: spacing.xs,
        marginHorizontal: spacing.md,
    },
    sentContainer: {
        alignItems: 'flex-end',
    },
    receivedContainer: {
        alignItems: 'flex-start',
    },
    bubble: {
        maxWidth: '75%',
        borderRadius: 12,
        padding: spacing.sm,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    senderName: {
        ...typography.caption,
        fontWeight: '600',
        marginBottom: spacing.xs,
    },
    content: {
        ...typography.body,
        marginBottom: spacing.xs,
    },
    image: {
        width: 200,
        height: 200,
        borderRadius: 8,
        marginBottom: spacing.xs,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    timestamp: {
        ...typography.timestamp,
        marginRight: spacing.xs,
    },
    status: {
        ...typography.timestamp,
        fontWeight: '600',
    },
});
