import { supabase } from '@/lib/supabase/client';

export type StorageBucket =
    | 'chat-assets'
    | 'recycling-images'
    | 'event-images'
    | 'campaign-images'
    | 'animal-photos';

export async function uploadImage(
    file: File,
    bucket: StorageBucket,
    folder: string
): Promise<string> {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);
    const ext = file.name.split('.').pop();
    const fileName = `${folder}/${timestamp}_${random}.${ext}`;

    const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false,
        });

    if (error) {
        throw new Error(`Upload failed: ${error.message}`);
    }

    const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);

    return urlData.publicUrl;
}

export async function deleteImage(
    bucket: StorageBucket,
    filePath: string
): Promise<void> {
    const { error } = await supabase.storage
        .from(bucket)
        .remove([filePath]);

    if (error) {
        throw new Error(`Delete failed: ${error.message}`);
    }
}

export function getImageUrl(
    bucket: StorageBucket,
    filePath: string
): string {
    const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

    return data.publicUrl;
}
