'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency } from '@/lib/utils';
import { getTransactions, updateEcoUser } from '@/lib/services/ecoService';
import { Transaction } from '@/types/transaction';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ImpactCard } from '@/components/dashboard/ImpactCard';
import {
    Wallet,
    TreePine,
    PawPrint,
    Globe,
    ArrowUpRight,
    ArrowDownLeft,
    Heart,
    Star,
    DollarSign,
    TrendingUp,
    Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

export default function WalletPage() {
    const { user, firebaseUser, refreshUser } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [userShare, setUserShare] = useState(70);

    const ecoData = user?.eco || {
        wallet_balance: 0,
        trees_planted: 0,
        animals_saved: 0,
        co2_offset_kg: 0,
        total_donated: 0,
        sale_user_share: 0.70,
    };

    useEffect(() => {
        setUserShare((ecoData.sale_user_share || 0.70) * 100);
    }, [ecoData.sale_user_share]);

    useEffect(() => {
        const loadTransactions = async () => {
            if (!firebaseUser) return;
            try {
                const txs = await getTransactions(firebaseUser.uid, 10);
                setTransactions(txs);
            } catch (error) {
                console.error('Error loading transactions:', error);
            } finally {
                setLoading(false);
            }
        };

        loadTransactions();
    }, [firebaseUser]);

    const handleShareChange = async (newShare: number) => {
        setUserShare(newShare);
    };

    const handleShareSave = async () => {
        if (!firebaseUser) return;
        try {
            await updateEcoUser(firebaseUser.uid, { sale_user_share: userShare / 100 });
            await refreshUser();
            toast.success('Sale split updated!', {
                description: `Your wallet: ${userShare}% • Nature fund: ${100 - userShare}%`,
            });
        } catch (error) {
            toast.error('Failed to update sale split');
        }
    };

    const getTransactionIcon = (type: Transaction['type']) => {
        switch (type) {
            case 'SALE':
                return <DollarSign className="w-4 h-4 text-accent-green" />;
            case 'DONATION':
                return <Heart className="w-4 h-4 text-impact-animal" />;
            case 'EVENT_REWARD':
                return <Star className="w-4 h-4 text-status-warning" />;
            default:
                return <TrendingUp className="w-4 h-4 text-text-muted" />;
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Wallet Balance Card */}
            <Card className="bg-gradient-to-br from-accent-navy via-accent-navy/80 to-accent-green border-0 overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="text-sm text-white/70">Available Balance</p>
                            <p className="text-4xl font-bold text-white mt-1">
                                {formatCurrency(ecoData.wallet_balance)}
                            </p>
                        </div>
                        <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
                            <Wallet className="w-8 h-8 text-white" />
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <Link href="/campaigns" className="flex-1">
                            <Button variant="secondary" className="w-full bg-white/20 hover:bg-white/30 text-white border-0">
                                <Heart className="w-4 h-4 mr-2" />
                                Donate
                            </Button>
                        </Link>
                        <Button
                            variant="secondary"
                            className="flex-1 bg-white/20 hover:bg-white/30 text-white border-0"
                            onClick={() => toast.info('Cash out coming soon!')}
                        >
                            <ArrowUpRight className="w-4 h-4 mr-2" />
                            Cash Out
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Sale Split Adjuster */}
            <Card className="glass-card">
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Sale Split Adjuster</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm text-text-muted">
                        Adjust how your sales are split between your wallet and the nature fund.
                    </p>

                    <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                            <span className="text-accent-green">Your Wallet: {userShare}%</span>
                            <span className="text-impact-tree">Nature Fund: {100 - userShare}%</span>
                        </div>

                        <input
                            type="range"
                            min="50"
                            max="100"
                            value={userShare}
                            onChange={(e) => handleShareChange(Number(e.target.value))}
                            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-accent-green"
                        />

                        <div className="flex gap-2">
                            <div className="flex-1 h-3 rounded-full overflow-hidden bg-muted">
                                <div
                                    className="h-full bg-gradient-to-r from-accent-green to-accent-green/70 transition-all duration-300"
                                    style={{ width: `${userShare}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    <Button onClick={handleShareSave} className="w-full" variant="outline">
                        Save Split Settings
                    </Button>
                </CardContent>
            </Card>

            {/* Impact Stats */}
            <section>
                <h3 className="text-lg font-semibold text-text-primary mb-4">Your Impact</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <ImpactCard
                        title="Trees Planted"
                        value={ecoData.trees_planted}
                        icon={TreePine}
                        variant="tree"
                    />
                    <ImpactCard
                        title="Animals Saved"
                        value={ecoData.animals_saved}
                        icon={PawPrint}
                        variant="animal"
                    />
                    <ImpactCard
                        title="CO₂ Offset"
                        value={ecoData.co2_offset_kg}
                        icon={Globe}
                        suffix="kg"
                        variant="co2"
                    />
                </div>
            </section>

            {/* Transaction History */}
            <Card className="glass-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-lg">Recent Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-6 h-6 animate-spin text-text-muted" />
                        </div>
                    ) : transactions.length === 0 ? (
                        <div className="text-center py-8">
                            <Wallet className="w-12 h-12 mx-auto text-text-muted/50 mb-3" />
                            <p className="text-text-muted">No transactions yet</p>
                            <p className="text-sm text-text-muted/70">Start recycling to earn rewards!</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {transactions.map((tx) => (
                                <div
                                    key={tx.id}
                                    className="flex items-center justify-between p-3 rounded-lg bg-background-secondary/50"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                                            {getTransactionIcon(tx.type)}
                                        </div>
                                        <div>
                                            <p className="font-medium text-text-primary">{tx.type}</p>
                                            <p className="text-sm text-text-muted truncate max-w-[150px] sm:max-w-none">
                                                {tx.description}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className={tx.user_credited > 0 ? 'text-accent-green font-semibold' : 'text-text-muted'}>
                                            {tx.user_credited > 0 ? '+' : ''}{formatCurrency(tx.user_credited)}
                                        </p>
                                        <p className="text-xs text-text-muted">
                                            {new Date(tx.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
