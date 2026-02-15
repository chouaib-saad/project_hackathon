'use client';

import { useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { updateUser, createFeedback } from '@/lib/services/ecoService';
import { uploadImage } from '@/lib/services/uploadService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    User,
    Mail,
    Phone,
    Camera,
    LogOut,
    Star,
    Loader2,
    Check,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';

const ratingEmojis = ['😞', '😕', '😐', '🙂', '😍'];

export default function ProfilePage() {
    const { user, firebaseUser, signOut, refreshUser } = useAuth();
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submittingFeedback, setSubmittingFeedback] = useState(false);

    const [formData, setFormData] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
    });

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        if (!firebaseUser || acceptedFiles.length === 0) return;

        const file = acceptedFiles[0];
        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file');
            return;
        }

        setUploading(true);
        try {
            const imageUrl = await uploadImage(file, 'chat-assets', `profile-images/${firebaseUser.uid}`);
            await updateUser(firebaseUser.uid, { image: imageUrl });
            await refreshUser();
            toast.success('Profile photo updated!');
        } catch (error) {
            toast.error('Failed to upload image');
        } finally {
            setUploading(false);
        }
    }, [firebaseUser, refreshUser]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        maxFiles: 1,
        maxSize: 5 * 1024 * 1024, // 5MB
    });

    const handleSave = async () => {
        if (!firebaseUser) return;

        setSaving(true);
        try {
            await updateUser(firebaseUser.uid, {
                name: formData.name,
                phone: formData.phone,
            });
            await refreshUser();
            setEditing(false);
            toast.success('Profile updated!');
        } catch (error) {
            toast.error('Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    const handleSubmitFeedback = async () => {
        if (!firebaseUser || rating === 0) return;

        setSubmittingFeedback(true);
        try {
            await createFeedback({
                userId: firebaseUser.uid,
                rating,
                comment,
                timestamp: Date.now(),
            });
            setShowFeedback(false);
            setRating(0);
            setComment('');
            toast.success('Thank you for your feedback! 💚');
        } catch (error) {
            toast.error('Failed to submit feedback');
        } finally {
            setSubmittingFeedback(false);
        }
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
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
            {/* Profile Header */}
            <Card className="glass-card overflow-hidden">
                <div className="h-24 bg-gradient-to-r from-accent-navy to-accent-green" />
                <CardContent className="relative pt-0">
                    <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-12">
                        {/* Avatar with Upload */}
                        <div
                            {...getRootProps()}
                            className={cn(
                                'relative cursor-pointer group',
                                isDragActive && 'ring-4 ring-accent-green'
                            )}
                        >
                            <input {...getInputProps()} />
                            <Avatar className="w-24 h-24 border-4 border-background">
                                <AvatarImage src={user?.image} alt={user?.name || 'User'} />
                                <AvatarFallback className="text-2xl">
                                    {user?.name ? getInitials(user.name) : 'U'}
                                </AvatarFallback>
                            </Avatar>
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                {uploading ? (
                                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                                ) : (
                                    <Camera className="w-6 h-6 text-white" />
                                )}
                            </div>
                        </div>

                        <div className="flex-1 text-center sm:text-left pb-4">
                            <h2 className="text-xl font-bold text-text-primary">{user?.name || 'User'}</h2>
                            <p className="text-text-muted">@{user?.username || 'username'}</p>
                        </div>

                        <div className="pb-4">
                            <div className={cn(
                                'px-3 py-1 rounded-full text-sm font-medium',
                                user?.status === 'online'
                                    ? 'bg-status-success/20 text-status-success'
                                    : 'bg-muted text-text-muted'
                            )}>
                                <span className={cn(
                                    'inline-block w-2 h-2 rounded-full mr-2',
                                    user?.status === 'online' ? 'bg-status-success' : 'bg-text-muted'
                                )} />
                                {user?.status || 'offline'}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Profile Details */}
            <Card className="glass-card">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Profile Information</CardTitle>
                    {!editing && (
                        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                            Edit
                        </Button>
                    )}
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                            <User className="w-4 h-4" />
                            Full Name
                        </Label>
                        {editing ? (
                            <Input
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Enter your name"
                            />
                        ) : (
                            <p className="text-text-primary">{user?.name || 'Not set'}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            Email
                        </Label>
                        <p className="text-text-primary">{user?.email}</p>
                        <p className="text-xs text-text-muted">Email cannot be changed</p>
                    </div>

                    <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            Phone
                        </Label>
                        {editing ? (
                            <Input
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="Enter your phone number"
                            />
                        ) : (
                            <p className="text-text-primary">{user?.phone || 'Not set'}</p>
                        )}
                    </div>

                    {editing && (
                        <div className="flex gap-2 pt-4">
                            <Button onClick={handleSave} disabled={saving} className="flex-1">
                                {saving ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Check className="w-4 h-4 mr-2" />
                                        Save Changes
                                    </>
                                )}
                            </Button>
                            <Button variant="outline" onClick={() => setEditing(false)}>
                                Cancel
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Rate App */}
            <Card className="glass-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Star className="w-5 h-5 text-status-warning" />
                        Rate EcoTrace
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {showFeedback ? (
                        <div className="space-y-4">
                            <div className="flex justify-center gap-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        onClick={() => setRating(star)}
                                        className="text-4xl transition-transform hover:scale-110"
                                    >
                                        {rating >= star ? ratingEmojis[star - 1] : '⭐'}
                                    </button>
                                ))}
                            </div>
                            <Input
                                placeholder="Tell us what you think..."
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                            />
                            <div className="flex gap-2">
                                <Button
                                    onClick={handleSubmitFeedback}
                                    disabled={rating === 0 || submittingFeedback}
                                    className="flex-1"
                                >
                                    {submittingFeedback ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        'Submit Feedback'
                                    )}
                                </Button>
                                <Button variant="outline" onClick={() => setShowFeedback(false)}>
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <Button variant="outline" onClick={() => setShowFeedback(true)} className="w-full">
                            <Star className="w-4 h-4 mr-2" />
                            Give Feedback
                        </Button>
                    )}
                </CardContent>
            </Card>

            {/* Account Actions */}
            <Card className="glass-card">
                <CardHeader>
                    <CardTitle>Account Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Button
                        variant="outline"
                        className="w-full justify-start text-status-danger hover:bg-status-danger/10"
                        onClick={signOut}
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        Sign Out
                    </Button>
                    <Button
                        variant="outline"
                        className="w-full justify-start text-status-danger hover:bg-status-danger/10"
                        onClick={() => toast.info('Delete account coming soon')}
                    >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete Account
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
