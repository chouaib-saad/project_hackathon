import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import {
    Appbar,
    TextInput,
    Button,
    Divider,
    List,
    useTheme,
    Dialog,
    Portal,
    Text,
} from 'react-native-paper';
import { ref, set, push } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { AvatarUploader } from '../components/AvatarUploader';
import { spacing } from '../theme';

export function ProfileScreen() {
    const theme = useTheme();
    const { user, logout, updateUserProfile } = useAuth();
    const [editing, setEditing] = useState(false);
    const [showAddContact, setShowAddContact] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        pseudo: user?.pseudo || '',
        phone: user?.phone || '',
    });
    const [newContact, setNewContact] = useState({
        name: '',
        surname: '',
        pseudo: '',
        email: '',
        phone: '',
    });

    const handleSave = async () => {
        if (!user) return;

        try {
            await updateUserProfile(user.id, formData);
            setEditing(false);
            Alert.alert('Success', 'Profile updated successfully!');
        } catch (error) {
            console.error('Error updating profile:', error);
            Alert.alert('Error', 'Failed to update profile');
        }
    };

    const handleCancel = () => {
        setFormData({
            name: user?.name || '',
            pseudo: user?.pseudo || '',
            phone: user?.phone || '',
        });
        setEditing(false);
    };

    const handleAvatarUpload = async (url: string) => {
        if (!user) return;
        try {
            await updateUserProfile(user.id, { avatarUrl: url });
        } catch (error) {
            console.error('Error updating avatar:', error);
        }
    };

    const handleAddContact = async () => {
        const { name, surname, pseudo, email, phone } = newContact;

        if (!name || !surname || !email || !phone) {
            Alert.alert('Error', 'Please fill in all required fields');
            return;
        }

        try {
            const usersRef = ref(database, DB_PATHS.USERS);
            const newUserRef = push(usersRef);

            await set(newUserRef, {
                id: newUserRef.key,
                name: `${name} ${surname}`,
                pseudo,
                email,
                phone,
                status: 'Hey there! I am using WhatsApp',
                lastSeen: Date.now(),
                presence: 'offline',
            });

            setShowAddContact(false);
            setNewContact({ name: '', surname: '', pseudo: '', email: '', phone: '' });
            Alert.alert('Success', 'Contact added successfully!');
        } catch (error) {
            console.error('Error adding contact:', error);
            Alert.alert('Error', 'Failed to add contact');
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Sign Out',
            'Are you sure you want to sign out?',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: logout },
            ]
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                <Appbar.Content title="Profile" titleStyle={{ color: '#FFFFFF' }} />
                {editing ? (
                    <>
                        <Appbar.Action icon="close" iconColor="#FFFFFF" onPress={handleCancel} />
                        <Appbar.Action icon="check" iconColor="#FFFFFF" onPress={handleSave} />
                    </>
                ) : (
                    <Appbar.Action icon="pencil" iconColor="#FFFFFF" onPress={() => setEditing(true)} />
                )}
            </Appbar.Header>

            <ScrollView>
                <View style={styles.avatarSection}>
                    <AvatarUploader
                        currentAvatarUrl={user?.avatarUrl}
                        userId={user?.id || ''}
                        onUploadComplete={handleAvatarUpload}
                        size={120}
                    />
                </View>

                <Divider />

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account Information</Text>

                    <TextInput
                        mode="outlined"
                        label="Full Name"
                        value={formData.name}
                        onChangeText={(value) => setFormData({ ...formData, name: value })}
                        disabled={!editing}
                        style={styles.input}
                    />

                    <TextInput
                        mode="outlined"
                        label="Pseudo"
                        value={formData.pseudo}
                        onChangeText={(value) => setFormData({ ...formData, pseudo: value })}
                        disabled={!editing}
                        style={styles.input}
                    />

                    <TextInput
                        mode="outlined"
                        label="Phone"
                        value={formData.phone}
                        onChangeText={(value) => setFormData({ ...formData, phone: value })}
                        disabled={!editing}
                        keyboardType="phone-pad"
                        style={styles.input}
                    />

                    <TextInput
                        mode="outlined"
                        label="Email"
                        value={user?.email || ''}
                        disabled
                        style={styles.input}
                    />
                </View>

                <Divider />

                <View style={styles.section}>
                    <List.Item
                        title="Add New Contact"
                        description="Add a contact manually"
                        left={(props) => <List.Icon {...props} icon="account-plus" />}
                        onPress={() => setShowAddContact(true)}
                    />

                    <List.Item
                        title="Theme"
                        description="Dark mode"
                        left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
                    />
                </View>

                <Divider />

                <View style={styles.section}>
                    <Button
                        mode="contained"
                        onPress={handleLogout}
                        style={[styles.logoutButton, { backgroundColor: theme.colors.error }]}
                    >
                        Sign Out
                    </Button>
                </View>
            </ScrollView>

            {/* Add Contact Dialog */}
            <Portal>
                <Dialog visible={showAddContact} onDismiss={() => setShowAddContact(false)}>
                    <Dialog.Title>Add New Contact</Dialog.Title>
                    <Dialog.Content>
                        <TextInput
                            mode="outlined"
                            label="First Name *"
                            value={newContact.name}
                            onChangeText={(value) => setNewContact({ ...newContact, name: value })}
                            style={styles.dialogInput}
                        />
                        <TextInput
                            mode="outlined"
                            label="Last Name *"
                            value={newContact.surname}
                            onChangeText={(value) => setNewContact({ ...newContact, surname: value })}
                            style={styles.dialogInput}
                        />
                        <TextInput
                            mode="outlined"
                            label="Pseudo"
                            value={newContact.pseudo}
                            onChangeText={(value) => setNewContact({ ...newContact, pseudo: value })}
                            style={styles.dialogInput}
                        />
                        <TextInput
                            mode="outlined"
                            label="Email *"
                            value={newContact.email}
                            onChangeText={(value) => setNewContact({ ...newContact, email: value })}
                            keyboardType="email-address"
                            style={styles.dialogInput}
                        />
                        <TextInput
                            mode="outlined"
                            label="Phone *"
                            value={newContact.phone}
                            onChangeText={(value) => setNewContact({ ...newContact, phone: value })}
                            keyboardType="phone-pad"
                            style={styles.dialogInput}
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setShowAddContact(false)}>Cancel</Button>
                        <Button onPress={handleAddContact}>Add</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    avatarSection: {
        alignItems: 'center',
        padding: spacing.xl,
    },
    section: {
        padding: spacing.md,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: spacing.md,
    },
    input: {
        marginBottom: spacing.md,
    },
    dialogInput: {
        marginBottom: spacing.sm,
    },
    logoutButton: {
        marginTop: spacing.md,
        paddingVertical: spacing.xs,
    },
});
