'use client';

import { useState, useEffect } from 'react';
import { subscribeToCampaigns, updateCampaign, createCampaign } from '@/lib/services/ecoService';
import { updateEcoUser, createTransaction, createNotification } from '@/lib/services/ecoService';
import { Campaign, CampaignCategory } from '@/types/campaign';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { formatCurrency, getProgressPercentage, cn } from '@/lib/utils';
import { processDonation } from '@/lib/services/financialEngine';
import {
    Heart,
    TreePine,
    Waves,
    PinIcon as Pine,
    Leaf,
    MapPin,
    Users,
    Plus,
    Loader2,
    X,
    PawPrint,
} from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';

const categoryIcons: Record<CampaignCategory, React.ElementType> = {
    ANIMAL_WELFARE: PawPrint,
    TREE_PLANTING: TreePine,
    OCEAN_CLEANUP: Waves,
    FOREST_CONSERVATION: Pine,
    OTHER: Leaf,
};

const categoryColors: Record<CampaignCategory, string> = {
    ANIMAL_WELFARE: 'bg-impact-animal/20 text-impact-animal',
    TREE_PLANTING: 'bg-impact-tree/20 text-impact-tree',
    OCEAN_CLEANUP: 'bg-impact-co2/20 text-impact-co2',
    FOREST_CONSERVATION: 'bg-emerald-500/20 text-emerald-500',
    OTHER: 'bg-accent-green/20 text-accent-green',
};

export default function CampaignsPage() {
    const { user, firebaseUser, refreshUser } = useAuth();
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showDonateModal, setShowDonateModal] = useState<Campaign | null>(null);
    const [donateAmount, setDonateAmount] = useState('');
    const [donating, setDonating] = useState(false);

    useEffect(() => {
        const unsubscribe = subscribeToCampaigns((allCampaigns) => {
            setCampaigns(allCampaigns.filter(c => c.status !== 'CLOSED'));
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleDonate = async () => {
        if (!firebaseUser || !showDonateModal || !user?.eco) return;

        const amount = parseFloat(donateAmount);
        if (isNaN(amount) || amount <= 0) {
            toast.error('Please enter a valid amount');
            return;
        }

        if (amount > user.eco.wallet_balance) {
            toast.error('Insufficient wallet balance');
            return;
        }

        setDonating(true);
        try {
            const impact = processDonation(amount);

            // Update campaign
            const newAmount = (showDonateModal.current_amount || 0) + amount;
            const newStatus = newAmount >= showDonateModal.goal_amount ? 'FUNDED' : 'ACTIVE';
            await updateCampaign(showDonateModal.id, {
                current_amount: newAmount,
                donor_count: (showDonateModal.donor_count || 0) + 1,
                status: newStatus,
            });

            // Update user wallet and stats
            await updateEcoUser(firebaseUser.uid, {
                wallet_balance: user.eco.wallet_balance - amount,
                total_donated: (user.eco.total_donated || 0) + amount,
                trees_planted: (user.eco.trees_planted || 0) + impact.trees,
                animals_saved: (user.eco.animals_saved || 0) + impact.animals,
                co2_offset_kg: (user.eco.co2_offset_kg || 0) + impact.co2,
            });

            // Create transaction
            await createTransaction(firebaseUser.uid, {
                type: 'DONATION',
                amount,
                user_credited: 0,
                nature_fund: amount,
                user_share: 0,
                nature_share: 1,
                trees_planted: impact.trees,
                animals_fed: impact.animals,
                co2_offset: impact.co2,
                description: `Donation to "${showDonateModal.title}"`,
                reference_type: 'campaign',
                reference_id: showDonateModal.id,
                status: 'completed',
                created_at: Date.now(),
            });

            await refreshUser();
            setShowDonateModal(null);
            setDonateAmount('');

            toast.success('Donation successful! 🎉', {
                description: `You donated ${formatCurrency(amount)} to ${showDonateModal.title}`,
            });
        } catch (error) {
            toast.error('Failed to process donation');
        } finally {
            setDonating(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Campaigns</h1>
                    <p className="text-text-muted">Support environmental fundraising</p>
                </div>
                <Button onClick={() => setShowCreateModal(true)} variant="gradient">
                    <Plus className="w-4 h-4 mr-2" />
                    New Campaign
                </Button>
            </div>

            {/* Campaigns Grid */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
                </div>
            ) : campaigns.length === 0 ? (
                <div className="text-center py-12">
                    <Heart className="w-16 h-16 mx-auto text-text-muted/50 mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">No campaigns yet</h3>
                    <p className="text-text-muted mb-4">Be the first to start a campaign!</p>
                    <Button onClick={() => setShowCreateModal(true)} variant="gradient">
                        Create Campaign
                    </Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {campaigns.map((campaign) => {
                        const Icon = categoryIcons[campaign.category];
                        const progress = getProgressPercentage(campaign.current_amount, campaign.goal_amount);
                        const isFunded = campaign.status === 'FUNDED';

                        return (
                            <Card key={campaign.id} className="glass-card overflow-hidden group">
                                {/* Cover Image */}
                                <div className="aspect-video relative bg-background-secondary">
                                    {campaign.image_url ? (
                                        <Image
                                            src={campaign.image_url}
                                            alt={campaign.title}
                                            fill
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full bg-gradient-to-br from-accent-navy to-accent-green">
                                            <Icon className="w-16 h-16 text-white/50" />
                                        </div>
                                    )}
                                    <div className="absolute top-3 left-3 flex gap-2">
                                        <span className={cn('px-2 py-1 text-xs font-medium rounded-full', categoryColors[campaign.category])}>
                                            <Icon className="w-3 h-3 inline mr-1" />
                                            {campaign.category.replace('_', ' ')}
                                        </span>
                                        {isFunded && (
                                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-status-success/90 text-white">
                                                FUNDED ✓
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <CardContent className="p-4 space-y-4">
                                    <div>
                                        <h3 className="font-semibold text-text-primary text-lg line-clamp-1">
                                            {campaign.title}
                                        </h3>
                                        <p className="text-sm text-text-muted line-clamp-2 mt-1">
                                            {campaign.description}
                                        </p>
                                    </div>

                                    {/* Progress */}
                                    <div className="space-y-2">
                                        <Progress value={progress} className="h-2" />
                                        <div className="flex justify-between text-sm">
                                            <span className="font-semibold text-accent-green">
                                                {formatCurrency(campaign.current_amount)}
                                            </span>
                                            <span className="text-text-muted">
                                                of {formatCurrency(campaign.goal_amount)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Stats */}
                                    <div className="flex items-center justify-between text-sm text-text-muted">
                                        <div className="flex items-center gap-1">
                                            <Users className="w-4 h-4" />
                                            {campaign.donor_count || 0} donors
                                        </div>
                                        {campaign.location_label && (
                                            <div className="flex items-center gap-1">
                                                <MapPin className="w-4 h-4" />
                                                <span className="truncate max-w-[100px]">{campaign.location_label}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Donate Button */}
                                    <Button
                                        className="w-full"
                                        variant={isFunded ? 'outline' : 'gradient'}
                                        disabled={isFunded}
                                        onClick={() => setShowDonateModal(campaign)}
                                    >
                                        {isFunded ? 'Fully Funded' : 'Donate Now'}
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Donate Modal */}
            {showDonateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <Card className="w-full max-w-md glass-card animate-scale-in">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Donate to Campaign</CardTitle>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowDonateModal(null)}
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="p-4 rounded-lg bg-background-secondary">
                                <h4 className="font-semibold text-text-primary">{showDonateModal.title}</h4>
                                <p className="text-sm text-text-muted mt-1">
                                    {formatCurrency(showDonateModal.current_amount)} / {formatCurrency(showDonateModal.goal_amount)} raised
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label>Donation Amount ({process.env.NEXT_PUBLIC_CURRENCY || 'TND'})</Label>
                                <Input
                                    type="number"
                                    placeholder="Enter amount"
                                    value={donateAmount}
                                    onChange={(e) => setDonateAmount(e.target.value)}
                                    min="1"
                                    step="0.01"
                                />
                                <p className="text-xs text-text-muted">
                                    Available balance: {formatCurrency(user?.eco?.wallet_balance || 0)}
                                </p>
                            </div>

                            <div className="flex gap-2">
                                {[5, 10, 25, 50].map((amount) => (
                                    <Button
                                        key={amount}
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setDonateAmount(amount.toString())}
                                        className="flex-1"
                                    >
                                        {amount}
                                    </Button>
                                ))}
                            </div>

                            <Button
                                className="w-full"
                                variant="gradient"
                                onClick={handleDonate}
                                disabled={donating || !donateAmount}
                            >
                                {donating ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <Heart className="w-4 h-4 mr-2" />
                                        Donate {donateAmount ? formatCurrency(parseFloat(donateAmount)) : ''}
                                    </>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Create Campaign Modal - Placeholder */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <Card className="w-full max-w-md glass-card animate-scale-in">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Create Campaign</CardTitle>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowCreateModal(false)}
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="text-center py-8">
                            <Heart className="w-12 h-12 mx-auto text-text-muted/50 mb-4" />
                            <p className="text-text-muted">Campaign creation coming soon!</p>
                            <Button
                                variant="outline"
                                className="mt-4"
                                onClick={() => setShowCreateModal(false)}
                            >
                                Close
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
