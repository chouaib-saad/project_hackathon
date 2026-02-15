'use client';

import { useState, useEffect } from 'react';
import { subscribeToMarketplace, updateMarketplaceItem } from '@/lib/services/ecoService';
import { MarketplaceItem, ItemCategory, ItemCondition } from '@/types/item';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency, cn } from '@/lib/utils';
import {
    Search,
    Filter,
    Grid,
    List,
    Smartphone,
    Package,
    Layers,
    Wine,
    FileText,
    Loader2,
    Eye,
    CheckCircle,
    XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';

const categories: { value: ItemCategory | 'all'; label: string; icon: React.ElementType }[] = [
    { value: 'all', label: 'All', icon: Layers },
    { value: 'Electronics', label: 'Electronics', icon: Smartphone },
    { value: 'Plastics', label: 'Plastics', icon: Package },
    { value: 'Metal', label: 'Metal', icon: Layers },
    { value: 'Glass', label: 'Glass', icon: Wine },
    { value: 'Paper', label: 'Paper', icon: FileText },
];

const conditions: ItemCondition[] = ['EXCELLENT', 'GOOD', 'FAIR', 'POOR'];

const conditionColors: Record<ItemCondition, string> = {
    EXCELLENT: 'bg-status-success/20 text-status-success',
    GOOD: 'bg-accent-green/20 text-accent-green',
    FAIR: 'bg-status-warning/20 text-status-warning',
    POOR: 'bg-status-danger/20 text-status-danger',
};

export default function MarketplacePage() {
    const { isAdmin } = useAuth();
    const [items, setItems] = useState<MarketplaceItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'all'>('all');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

    useEffect(() => {
        const unsubscribe = subscribeToMarketplace((marketplaceItems) => {
            // Filter out removed items and show only listed/active for non-admins
            const filteredItems = isAdmin
                ? marketplaceItems.filter(item => item.status !== 'removed')
                : marketplaceItems.filter(item => ['LISTED', 'active'].includes(item.status));
            setItems(filteredItems);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [isAdmin]);

    const handleApprove = async (itemId: string) => {
        try {
            await updateMarketplaceItem(itemId, { status: 'LISTED' });
            toast.success('Item approved and listed!');
        } catch (error) {
            toast.error('Failed to approve item');
        }
    };

    const handleReject = async (itemId: string) => {
        try {
            await updateMarketplaceItem(itemId, { status: 'removed' });
            toast.success('Item rejected');
        } catch (error) {
            toast.error('Failed to reject item');
        }
    };

    const filteredItems = items.filter((item) => {
        const matchesSearch = item.sub_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.category.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const pendingItems = filteredItems.filter(item => item.status === 'SCANNED');
    const listedItems = filteredItems.filter(item => item.status !== 'SCANNED');

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Marketplace</h1>
                    <p className="text-text-muted">Browse recycled items for sale</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant={viewMode === 'grid' ? 'default' : 'outline'}
                        size="icon"
                        onClick={() => setViewMode('grid')}
                    >
                        <Grid className="w-4 h-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'list' ? 'default' : 'outline'}
                        size="icon"
                        onClick={() => setViewMode('list')}
                    >
                        <List className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            {/* Search & Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <Input
                        placeholder="Search items..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {categories.map((cat) => {
                        const Icon = cat.icon;
                        return (
                            <Button
                                key={cat.value}
                                variant={selectedCategory === cat.value ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setSelectedCategory(cat.value)}
                                className="whitespace-nowrap"
                            >
                                <Icon className="w-4 h-4 mr-1" />
                                {cat.label}
                            </Button>
                        );
                    })}
                </div>
            </div>

            {/* Admin: Pending Approvals */}
            {isAdmin && pendingItems.length > 0 && (
                <section>
                    <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-status-warning animate-pulse" />
                        Pending Approvals ({pendingItems.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {pendingItems.map((item) => (
                            <Card key={item.id} className="glass-card border-status-warning/30 overflow-hidden">
                                <div className="aspect-video relative bg-background-secondary">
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
                                    <span className="absolute top-2 left-2 px-2 py-1 text-xs font-medium rounded-full bg-status-warning/90 text-white">
                                        PENDING
                                    </span>
                                </div>
                                <CardContent className="p-4">
                                    <div className="flex items-start justify-between mb-2">
                                        <div>
                                            <h4 className="font-semibold text-text-primary">{item.sub_type}</h4>
                                            <p className="text-sm text-text-muted">{item.category}</p>
                                        </div>
                                        <span className={cn('px-2 py-1 text-xs font-medium rounded-full', conditionColors[item.condition])}>
                                            {item.condition}
                                        </span>
                                    </div>
                                    <p className="text-lg font-bold text-accent-green mb-3">
                                        {formatCurrency(item.estimated_value)}
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            className="flex-1"
                                            onClick={() => handleApprove(item.id)}
                                        >
                                            <CheckCircle className="w-4 h-4 mr-1" />
                                            Approve
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            className="flex-1"
                                            onClick={() => handleReject(item.id)}
                                        >
                                            <XCircle className="w-4 h-4 mr-1" />
                                            Reject
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>
            )}

            {/* Items Grid/List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
                </div>
            ) : listedItems.length === 0 ? (
                <div className="text-center py-12">
                    <Package className="w-16 h-16 mx-auto text-text-muted/50 mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">No items found</h3>
                    <p className="text-text-muted">Try adjusting your search or filters</p>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {listedItems.map((item) => (
                        <Card key={item.id} className="glass-card overflow-hidden group hover:border-accent-green/50 transition-colors">
                            <div className="aspect-video relative bg-background-secondary">
                                {item.image_url ? (
                                    <Image
                                        src={item.image_url}
                                        alt={item.sub_type}
                                        fill
                                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <Package className="w-12 h-12 text-text-muted/50" />
                                    </div>
                                )}
                                <span className="absolute top-2 left-2 px-2 py-1 text-xs font-medium rounded-full bg-accent-navy/90 text-white">
                                    {item.category}
                                </span>
                            </div>
                            <CardContent className="p-4">
                                <div className="flex items-start justify-between mb-2">
                                    <h4 className="font-semibold text-text-primary truncate flex-1">{item.sub_type}</h4>
                                    <span className={cn('px-2 py-1 text-xs font-medium rounded-full ml-2', conditionColors[item.condition])}>
                                        {item.condition}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <p className="text-lg font-bold text-accent-green">
                                        {formatCurrency(item.estimated_value)}
                                    </p>
                                    <div className="flex items-center gap-1 text-text-muted text-sm">
                                        <Eye className="w-4 h-4" />
                                        {item.views || 0}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="space-y-3">
                    {listedItems.map((item) => (
                        <Card key={item.id} className="glass-card overflow-hidden">
                            <CardContent className="p-4 flex items-center gap-4">
                                <div className="w-20 h-20 rounded-lg overflow-hidden bg-background-secondary flex-shrink-0">
                                    {item.image_url ? (
                                        <Image
                                            src={item.image_url}
                                            alt={item.sub_type}
                                            width={80}
                                            height={80}
                                            className="object-cover w-full h-full"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full">
                                            <Package className="w-8 h-8 text-text-muted/50" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h4 className="font-semibold text-text-primary truncate">{item.sub_type}</h4>
                                        <span className={cn('px-2 py-0.5 text-xs font-medium rounded-full', conditionColors[item.condition])}>
                                            {item.condition}
                                        </span>
                                    </div>
                                    <p className="text-sm text-text-muted">{item.category}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-lg font-bold text-accent-green">
                                        {formatCurrency(item.estimated_value)}
                                    </p>
                                    <div className="flex items-center gap-1 text-text-muted text-sm justify-end">
                                        <Eye className="w-4 h-4" />
                                        {item.views || 0}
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
