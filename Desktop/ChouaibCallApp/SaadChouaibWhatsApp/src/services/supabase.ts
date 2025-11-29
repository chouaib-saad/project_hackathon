import { createClient } from '@supabase/supabase-js';
import * as ImageManipulator from 'expo-image-manipulator';

const supabaseUrl = 'https://poragfjzktnjdgtqbuko.supabase.co';
const supabaseKey = 'sb_publishable_VwP2YskF5UBGWK3Yx1z0gA_pT88v1g5';

export const supabase = createClient(supabaseUrl, supabaseKey);

// Storage bucket names
export const BUCKETS = {
    AVATARS: 'profileImages', // Your Supabase bucket name
    CHAT_IMAGES: 'descussions_pictures', // Chat discussion images
};

/**
 * Upload an image to Supabase storage using ArrayBuffer (Pro Developer's Method)
 * More robust for React Native than blob upload
 */
export async function uploadImage(
    uri: string,
    bucket: string,
    fileName: string
): Promise<{ url: string | null; error: Error | null }> {
    try {
        // 1. Extract file extension
        const ext = uri.split(".").pop()?.toLowerCase() || 'jpg';
        const fileNameWithExt = fileName.includes('.') ? fileName : `${fileName}.${ext}`;

        // 2. Compress image first (recommended for performance)
        const compressedImage = await ImageManipulator.manipulateAsync(
            uri,
            [{ resize: { width: 800 } }],
            { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
        );

        // 3. Fetch the local file and convert to ArrayBuffer
        // This 'new Response' step is crucial for React Native
        const response = await fetch(compressedImage.uri);
        const blob = await response.blob();
        const arraybuffer = await new Response(blob).arrayBuffer();

        // 4. Upload arraybuffer to Supabase storage
        const { error: uploadError } = await supabase.storage
            .from(bucket)
            .upload(fileNameWithExt, arraybuffer, {
                contentType: 'image/jpeg',
                upsert: true, // Allow overwriting existing files
            });

        if (uploadError) {
            throw uploadError;
        }

        // 5. Get public URL with timestamp for cache busting
        const { data } = supabase.storage
            .from(bucket)
            .getPublicUrl(fileNameWithExt);

        const timestamp = Date.now();
        const publicUrl = `${data.publicUrl}?t=${timestamp}`;

        return { url: publicUrl, error: null };
    } catch (error) {
        console.error('Error uploading image:', error);
        return { url: null, error: error as Error };
    }
}

/**
 * Delete an image from Supabase storage
 */
export async function deleteImage(
    bucket: string,
    fileName: string
): Promise<{ success: boolean; error: Error | null }> {
    try {
        const { error } = await supabase.storage.from(bucket).remove([fileName]);

        if (error) {
            throw error;
        }

        return { success: true, error: null };
    } catch (error) {
        console.error('Error deleting image:', error);
        return { success: false, error: error as Error };
    }
}

/**
 * Get a signed URL for private images (valid for 1 hour)
 */
export async function getSignedUrl(
    bucket: string,
    fileName: string
): Promise<{ url: string | null; error: Error | null }> {
    try {
        const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrl(fileName, 3600); // 1 hour

        if (error) {
            throw error;
        }

        return { url: data.signedUrl, error: null };
    } catch (error) {
        console.error('Error getting signed URL:', error);
        return { url: null, error: error as Error };
    }
}
