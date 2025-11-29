import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Image, Alert } from 'react-native';
import { Avatar, IconButton, useTheme, Text } from 'react-native-paper';

import * as ImagePicker from 'expo-image-picker';
import { uploadImage, BUCKETS } from '../services/supabase';
import { spacing } from '../theme';

interface AvatarUploaderProps {
    currentAvatarUrl?: string;
    userId: string;
    onUploadComplete: (url: string) => void;
    size?: number;
}

export function AvatarUploader({
    currentAvatarUrl,
    userId,
    onUploadComplete,
    size = 120,
}: AvatarUploaderProps) {
    const theme = useTheme();
    const [uploading, setUploading] = useState(false);
    // const lottieRef = useRef<LottieView>(null);

    useEffect(() => {
        if (uploading) {
            // lottieRef.current?.play();
        }
    }, [uploading]);

    const pickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Please grant photo library access to upload an avatar.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                await uploadAvatar(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert('Error', 'Failed to pick image');
        }
    };

    const uploadAvatar = async (uri: string) => {
        try {
            setUploading(true);

            const fileName = `avatar_${userId}_${Date.now()}.jpg`;
            const { url, error } = await uploadImage(uri, BUCKETS.AVATARS, fileName);

            if (error || !url) {
                throw new Error(error?.message || 'Upload failed');
            }

            onUploadComplete(url);
            Alert.alert('Success', 'Avatar uploaded successfully!');
        } catch (error) {
            console.error('Error uploading avatar:', error);
            Alert.alert('Error', 'Failed to upload avatar. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View>
                {currentAvatarUrl ? (
                    <Avatar.Image source={{ uri: currentAvatarUrl }} size={size} />
                ) : (
                    <Avatar.Image
                        source={require('../../assets/raws/default_user_profile_picture.png')}
                        size={size}
                    />
                )}

                <IconButton
                    icon="camera"
                    size={24}
                    iconColor="#FFFFFF"
                    style={[styles.cameraButton, { backgroundColor: theme.colors.secondary }]}
                    onPress={pickImage}
                    disabled={uploading}
                />
            </View>

            {uploading && (
                <View style={styles.progressContainer}>
                    <Text>Loading...</Text>
                    <Text style={styles.progressText}>Uploading...</Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
    },
    cameraButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        elevation: 4,
    },
    progressContainer: {
        marginTop: spacing.md,
        alignItems: 'center',
    },
    progressAnimation: {
        width: 100,
        height: 100,
    },
    progressText: {
        marginTop: spacing.xs,
        fontSize: 12,
    },
});
