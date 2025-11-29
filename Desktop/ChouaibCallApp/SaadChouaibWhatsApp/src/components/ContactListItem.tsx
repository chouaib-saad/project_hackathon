import React from 'react';
import { View, StyleSheet, Linking, Alert, Image } from 'react-native';
import { List, Avatar, IconButton, useTheme } from 'react-native-paper';
import { User } from '../types';
import { spacing } from '../theme';

interface ContactListItemProps {
    contact: User;
    onDelete: (userId: string) => void;
    onPress?: () => void;
}

export function ContactListItem({ contact, onDelete, onPress }: ContactListItemProps) {
    const theme = useTheme();

    const handleCall = () => {
        const phoneUrl = `tel:${contact.phone}`;
        Linking.canOpenURL(phoneUrl)
            .then((supported) => {
                if (supported) {
                    Linking.openURL(phoneUrl);
                } else {
                    Alert.alert('Error', 'Cannot make phone call');
                }
            })
            .catch((err) => console.error('Error opening phone dialer:', err));
    };

    const handleMessage = () => {
        const smsUrl = `sms:${contact.phone}`;
        Linking.canOpenURL(smsUrl)
            .then((supported) => {
                if (supported) {
                    Linking.openURL(smsUrl);
                } else {
                    Alert.alert('Error', 'Cannot send SMS');
                }
            })
            .catch((err) => console.error('Error opening SMS app:', err));
    };

    const handleDelete = () => {
        Alert.alert(
            'Delete Contact',
            `Are you sure you want to delete ${contact.name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => onDelete(contact.id) },
            ]
        );
    };

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    return (
        <List.Item
            title={contact.name}
            description={`${contact.pseudo ? `@${contact.pseudo} • ` : ''}${contact.phone}`}
            onPress={onPress}
            left={(props) =>
                contact.avatarUrl ? (
                    <Avatar.Image {...props} source={{ uri: contact.avatarUrl }} size={48} />
                ) : (
                    <Avatar.Image
                        {...props}
                        source={require('../../assets/raws/default_user_profile_picture.png')}
                        size={48}
                    />
                )
            }
            right={() => (
                <View style={styles.actions}>
                    <IconButton
                        icon={() => (
                            <Image
                                source={require('../../assets/raws/phone_ic.png')}
                                style={[styles.iconImage, { tintColor: theme.colors.secondary }]}
                            />
                        )}
                        size={24}
                        onPress={handleCall}
                    />
                    <IconButton
                        icon={() => (
                            <Image
                                source={require('../../assets/raws/message_ic.png')}
                                style={[styles.iconImage, { tintColor: theme.colors.secondary }]}
                            />
                        )}
                        size={24}
                        onPress={handleMessage}
                    />
                    <IconButton
                        icon={() => (
                            <Image
                                source={require('../../assets/raws/delete_ic.png')}
                                style={[styles.iconImage, { tintColor: theme.colors.error }]}
                            />
                        )}
                        size={24}
                        onPress={handleDelete}
                    />
                </View>
            )}
            style={[styles.item, { backgroundColor: theme.colors.surface }]}
        />
    );
}

const styles = StyleSheet.create({
    item: {
        marginVertical: spacing.xs,
        marginHorizontal: spacing.md,
        borderRadius: 12,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconImage: {
        width: 24,
        height: 24,
    },
});
