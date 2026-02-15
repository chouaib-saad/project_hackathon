'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { getMarketplaceItems, updateMarketplaceItem, getUser } from '@/lib/services/ecoService';
import { MarketplaceItem } from '@/types/item';
import { User } from '@/types/user';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency, cn, timeAgo } from '@/lib/utils';
import {
    Package,
    CheckCircle,
    XCircle,
    Loader2,
    ArrowLeft,
    Eye,
    User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { toast } from 'sonner';

interface ItemWithSeller extends MarketplaceItem {
    seller?: User | null;
}

const conditionColors = {
    EXCELLENT: 'bg-status-success/20 text-status-success',
    GOOD: 'bg-accent-green/20 text-accent-green',
    FAIR: 'bg-status-warning/20 text-status-warning',
    POOR: 'bg-status-danger/20 text-status-danger',
};

export default function AdminApprovalsPage() {
    const { isAdmin, loading: authLoading } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<ItemWithSeller[]>([]);
    const [processing, setProcessing] = useState<string | null>(null);

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push('/');
        }
    }, [isAdmin, authLoading, router]);

    useEffect(() => {
        const loadItems = async () => {
            try {
                const allItems = await getMarketplaceItems();
                const pendingItems = allItems.filter((item) => item.status === 'SCANNED');

                // Load seller info for each item
                const itemsWithSellers = await Promise.all(
                    pendingItems.map(async (item) => {
                        const seller = await getUser(item.seller_id);
                        return { ...item, seller };
                    })
                );

                setItems(itemsWithSellers);
            } catch (error) {
                console.error('Error loading items:', error);
            } finally {
                setLoading(false);
            }
        };

        if (isAdmin) {
            loadItems();
        }
    }, [isAdmin]);

    const handleApprove = async (itemId: string) => {
        setProcessing(itemId);
        try {
            await updateMarketplaceItem(itemId, { status: 'LISTED' });
            setItems((prev) => prev.filter((item) => item.id !== itemId));
            toast.success('Item approved and listed!');
        } catch (error) {
            toast.error('Failed to approve item');
        } finally {
            setProcessing(null);
        }
    };

    const handleReject = async (itemId: string) => {
        setProcessing(itemId);
        try {
            await updateMarketplaceItem(itemId, { status: 'removed' });
            setItems((prev) => prev.filter((item) => item.id !== itemId));
            toast.success('Item rejected');
        } catch (error) {
            toast.error('Failed to reject item');
        } finally {
            setProcessing(null);
        }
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
            <div className="flex items-center gap-4">
                <Link href="/admin">
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Item Approvals</h1>
                    <p className="text-text-muted">{items.length} items pending review</p>
                </div>
            </div>

            {/* Items List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
                </div>
            ) : items.length === 0 ? (
                <div className="text-center py-12">
                    <CheckCircle className="w-16 h-16 mx-auto text-status-success/50 mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">All caught up!</h3>
                    <p className="text-text-muted">No items pending approval</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {items.map((item) => (
                        <Card key={item.id} className="glass-card border-status-warning/30 overflow-hidden">
                            <CardContent className="p-0">
                                <div className="flex flex-col sm:flex-row">
                                    {/* Image */}
                                    <div className="sm:w-48 h-48 sm:h-auto relative bg-background-secondary">
                                        {item.image_url ? (
                                            <Image
                                                src={item.image_url}
                                                alt={item.sub_type}
                                                fill
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="flex items-center justify-center h-full">
                                                <Package className="w-12 h-12 text-text-muted/50" />
                                            </div>
                                        )}
                                    </div>

                                    {/* Details */}
                                    <div className="flex-1 p-4 space-y-4">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <h3 className="text-lg font-semibold text-text-primary">
                                                    {item.sub_type}
                                                </h3>
                                                <p className="text-text-muted">{item.category}</p>
                                            </div>
                                            <span
                                                className={cn(
                                                    'px-2 py-1 text-xs font-medium rounded-full',
                                                    conditionColors[item.condition]
                                                )}
                                            >
                                                {item.condition}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                                            <div>
                                                <p className="text-text-muted">Value</p>
                                                <p className="font-semibold text-accent-green">
                                                    {formatCurrency(item.estimated_value)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-text-muted">Confidence</p>
                                                <p className="font-semibold text-text-primary">
                                                    {Math.round(item.confidence * 100)}%
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-text-muted">Seller</p>
                                                <div className="flex items-center gap-1">
                                                    <UserIcon className="w-3 h-3" />
                                                    <p className="font-semibold text-text-primary truncate">
                                                        {item.seller?.name || 'Unknown'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-text-muted">Submitted</p>
                                                <p className="font-semibold text-text-primary">
                                                    {timeAgo(item.created_at)}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex gap-3">
                                            <Button
                                                onClick={() => handleApprove(item.id)}
                                                disabled={processing === item.id}
                                                className="flex-1"
                                            >
                                                {processing === item.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <>
                                                        <CheckCircle className="w-4 h-4 mr-2" />
                                                        Approve
                                                    </>
                                                )}
                                            </Button>
                                            <Button
                                                variant="destructive"
                                                onClick={() => handleReject(item.id)}
                                                disabled={processing === item.id}
                                                className="flex-1"
                                            >
                                                {processing === item.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <>
                                                        <XCircle className="w-4 h-4 mr-2" />
                                                        Reject
                                                    </>
                                                )}
                                            </Button>
                                        </div>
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
