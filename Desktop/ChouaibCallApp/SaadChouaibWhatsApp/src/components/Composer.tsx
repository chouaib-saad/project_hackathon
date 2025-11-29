import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, TextInput as RNTextInput, Platform } from 'react-native';
import { IconButton, useTheme, TextInput } from 'react-native-paper';
import { spacing } from '../theme';

interface ComposerProps {
    onSend: (text: string) => void;
    onImagePick: () => void;
    onTypingStart: () => void;
    onTypingEnd: () => void;
    disabled?: boolean;
}

export function Composer({
    onSend,
    onImagePick,
    onTypingStart,
    onTypingEnd,
    disabled = false,
}: ComposerProps) {
    const theme = useTheme();
    const [text, setText] = useState('');
    const [height, setHeight] = useState(40);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        };
    }, []);

    const handleTextChange = (value: string) => {
        setText(value);

        // Trigger typing indicator
        if (value.length > 0) {
            onTypingStart();

            // Clear previous timeout
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            // Stop typing after 1.5s of inactivity
            typingTimeoutRef.current = setTimeout(() => {
                onTypingEnd();
            }, 1500);
        } else {
            onTypingEnd();
        }
    };

    const handleSend = () => {
        if (text.trim().length > 0) {
            onSend(text.trim());
            setText('');
            setHeight(40);
            onTypingEnd();
        }
    };

    const handleContentSizeChange = (event: any) => {
        const newHeight = event.nativeEvent.contentSize.height;
        // Max 4 lines (approx 100px)
        setHeight(Math.min(newHeight, 100));
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
            <IconButton
                icon="image"
                size={24}
                iconColor={theme.colors.primary}
                onPress={onImagePick}
                disabled={disabled}
            />

            <TextInput
                mode="outlined"
                placeholder="Type a message..."
                value={text}
                onChangeText={handleTextChange}
                multiline
                maxLength={1000}
                editable={!disabled}
                style={[styles.input, { height: Math.max(40, height) }]}
                outlineStyle={styles.outline}
                onContentSizeChange={handleContentSizeChange}
                theme={{ roundness: 24 }}
            />

            {text.trim().length > 0 ? (
                <IconButton
                    icon="send"
                    size={24}
                    iconColor={theme.colors.secondary}
                    onPress={handleSend}
                    disabled={disabled}
                    style={{ backgroundColor: theme.colors.primary }}
                />
            ) : (
                <IconButton
                    icon="microphone"
                    size={24}
                    iconColor={theme.colors.primary}
                    disabled={disabled}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: '#E0E0E0',
    },
    input: {
        flex: 1,
        marginHorizontal: spacing.xs,
        maxHeight: 100,
    },
    outline: {
        borderRadius: 24,
    },
});
