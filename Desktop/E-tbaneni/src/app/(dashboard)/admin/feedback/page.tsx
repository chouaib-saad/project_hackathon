'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { getAllFeedback, getUser } from '@/lib/services/ecoService';
import { AppFeedback } from '@/types/transaction';
import { User } from '@/types/user';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn, timeAgo } from '@/lib/utils';
import {
    Star,
    Loader2,
    ArrowLeft,
    Download,
    Filter,
} from 'lucide-react';
import Link from 'next/link';

interface FeedbackWithUser extends AppFeedback {
    user?: User | null;
}

const ratingEmojis = ['', '😞', '😕', '😐', '🙂', '😍'];

export default function AdminFeedbackPage() {
    const { isAdmin, loading: authLoading } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState<FeedbackWithUser[]>([]);
    const [filterRating, setFilterRating] = useState<number | null>(null);

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push('/');
        }
    }, [isAdmin, authLoading, router]);

    useEffect(() => {
        const loadFeedback = async () => {
            try {
                const allFeedback = await getAllFeedback();

                // Load user info for each feedback
                const feedbackWithUsers = await Promise.all(
                    allFeedback.map(async (fb) => {
                        const user = await getUser(fb.userId);
                        return { ...fb, user };
                    })
                );

                setFeedback(feedbackWithUsers);
            } catch (error) {
                console.error('Error loading feedback:', error);
            } finally {
                setLoading(false);
            }
        };

        if (isAdmin) {
            loadFeedback();
        }
    }, [isAdmin]);

    const filteredFeedback = filterRating
        ? feedback.filter((fb) => fb.rating === filterRating)
        : feedback;

    const avgRating =
        feedback.length > 0
            ? feedback.reduce((acc, fb) => acc + fb.rating, 0) / feedback.length
            : 0;

    const ratingCounts = [1, 2, 3, 4, 5].map(
        (r) => feedback.filter((fb) => fb.rating === r).length
    );

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    const exportToCSV = () => {
        const headers = ['User', 'Email', 'Rating', 'Comment', 'Date'];
        const rows = feedback.map((fb) => [
            fb.user?.name || 'Unknown',
            fb.user?.email || 'Unknown',
            fb.rating.toString(),
            `"${fb.comment?.replace(/"/g, '""') || ''}"`,
            new Date(fb.timestamp).toISOString(),
        ]);

        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ecotrace-feedback-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    if (authLoading || !isAdmin) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/admin">
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-text-primary">User Feedback</h1>
                        <p className="text-text-muted">{feedback.length} total responses</p>
                    </div>
                </div>
                <Button variant="outline" onClick={exportToCSV}>
                    <Download className="w-4 h-4 mr-2" />
                    Export CSV
                </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                <Card className="glass-card col-span-2">
                    <CardContent className="p-4 text-center">
                        <p className="text-4xl font-bold text-status-warning mb-1">
                            {avgRating.toFixed(1)} ⭐
                        </p>
                        <p className="text-sm text-text-muted">Average Rating</p>
                    </CardContent>
                </Card>
                {[5, 4, 3, 2, 1].map((rating, index) => (
                    <Card
                        key={rating}
                        className={cn(
                            'glass-card cursor-pointer transition-all',
                            filterRating === rating && 'border-accent-green'
                        )}
                        onClick={() =>
                            setFilterRating(filterRating === rating ? null : rating)
                        }
                    >
                        <CardContent className="p-4 text-center">
                            <p className="text-2xl mb-1">{ratingEmojis[rating]}</p>
                            <p className="text-lg font-bold text-text-primary">
                                {ratingCounts[rating - 1]}
                            </p>
                            <p className="text-xs text-text-muted">{rating} star</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Filter indicator */}
            {filterRating && (
                <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-text-muted" />
                    <span className="text-sm text-text-muted">
                        Showing {filterRating}-star reviews
                    </span>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setFilterRating(null)}
                    >
                        Clear
                    </Button>
                </div>
            )}

            {/* Feedback List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
                </div>
            ) : filteredFeedback.length === 0 ? (
                <div className="text-center py-12">
                    <Star className="w-16 h-16 mx-auto text-text-muted/50 mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">
                        No feedback yet
                    </h3>
                    <p className="text-text-muted">User feedback will appear here</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredFeedback.map((fb) => (
                        <Card key={fb.id} className="glass-card">
                            <CardContent className="p-4">
                                <div className="flex items-start gap-4">
                                    <Avatar className="w-10 h-10">
                                        <AvatarImage src={fb.user?.image} alt={fb.user?.name} />
                                        <AvatarFallback>
                                            {fb.user?.name ? getInitials(fb.user.name) : 'U'}
                                        </AvatarFallback>
                                    </Avatar>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-2">
                                            <div>
                                                <p className="font-semibold text-text-primary">
                                                    {fb.user?.name || 'Unknown User'}
                                                </p>
                                                <p className="text-sm text-text-muted">
                                                    {fb.user?.email}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <div className="flex items-center gap-1">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={cn(
                                                                'w-4 h-4',
                                                                i < fb.rating
                                                                    ? 'text-status-warning fill-status-warning'
                                                                    : 'text-text-muted'
                                                            )}
                                                        />
                                                    ))}
                                                </div>
                                                <p className="text-xs text-text-muted mt-1">
                                                    {timeAgo(fb.timestamp)}
                                                </p>
                                            </div>
                                        </div>

                                        {fb.comment && (
                                            <p className="text-text-secondary">{fb.comment}</p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
