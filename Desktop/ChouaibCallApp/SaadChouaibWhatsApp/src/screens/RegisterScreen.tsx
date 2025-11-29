import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { TextInput, Button, Text, Headline, useTheme, Snackbar } from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { spacing } from '../theme';

export function RegisterScreen({ navigation }: any) {
    const theme = useTheme();
    const { register } = useAuth();
    const [formData, setFormData] = useState({
        name: '',
        pseudo: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleRegister = async () => {
        const { name, pseudo, email, phone, password, confirmPassword } = formData;

        if (!name || !email || !phone || !password) {
            setError('Please fill in all required fields');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        try {
            setLoading(true);
            setError('');
            await register(email, password, { name, pseudo, phone });
        } catch (err: any) {
            setError(err.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    const updateField = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    return (
        <KeyboardAvoidingView
            style={[styles.container, { backgroundColor: theme.colors.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <Headline style={[styles.title, { color: theme.colors.primary }]}>
                        Create Account
                    </Headline>
                    <Text style={{ color: theme.colors.onBackground }}>
                        Join SaadChouaibWhatsApp
                    </Text>
                </View>

                <View style={styles.form}>
                    <TextInput
                        mode="outlined"
                        label="Full Name *"
                        value={formData.name}
                        onChangeText={(value) => updateField('name', value)}
                        style={styles.input}
                        disabled={loading}
                    />

                    <TextInput
                        mode="outlined"
                        label="Pseudo"
                        value={formData.pseudo}
                        onChangeText={(value) => updateField('pseudo', value)}
                        style={styles.input}
                        disabled={loading}
                    />

                    <TextInput
                        mode="outlined"
                        label="Email *"
                        value={formData.email}
                        onChangeText={(value) => updateField('email', value)}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        style={styles.input}
                        disabled={loading}
                    />

                    <TextInput
                        mode="outlined"
                        label="Phone *"
                        value={formData.phone}
                        onChangeText={(value) => updateField('phone', value)}
                        keyboardType="phone-pad"
                        style={styles.input}
                        disabled={loading}
                    />

                    <TextInput
                        mode="outlined"
                        label="Password *"
                        value={formData.password}
                        onChangeText={(value) => updateField('password', value)}
                        secureTextEntry
                        style={styles.input}
                        disabled={loading}
                    />

                    <TextInput
                        mode="outlined"
                        label="Confirm Password *"
                        value={formData.confirmPassword}
                        onChangeText={(value) => updateField('confirmPassword', value)}
                        secureTextEntry
                        style={styles.input}
                        disabled={loading}
                    />

                    <Button
                        mode="contained"
                        onPress={handleRegister}
                        loading={loading}
                        disabled={loading}
                        style={styles.button}
                    >
                        Create Account
                    </Button>

                    <Button
                        mode="text"
                        onPress={() => navigation.goBack()}
                        disabled={loading}
                        style={styles.linkButton}
                    >
                        Already have an account? Sign In
                    </Button>
                </View>
            </ScrollView>

            <Snackbar
                visible={!!error}
                onDismiss={() => setError('')}
                duration={3000}
                style={{ backgroundColor: theme.colors.error }}
            >
                {error}
            </Snackbar>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: spacing.lg,
    },
    header: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: spacing.sm,
    },
    form: {
        width: '100%',
    },
    input: {
        marginBottom: spacing.md,
    },
    button: {
        marginTop: spacing.md,
        paddingVertical: spacing.xs,
    },
    linkButton: {
        marginTop: spacing.sm,
    },
});
