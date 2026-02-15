'use client';

import { useAuth } from '@/hooks/useAuth';
import { formatCurrency } from '@/lib/utils';
import { ImpactCard } from '@/components/dashboard/ImpactCard';
import { QuickActionCard } from '@/components/dashboard/QuickActionCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    TreePine,
    PawPrint,
    Globe,
    Recycle,
    Smartphone,
    Package,
    Users,
    Store,
    Heart,
    Dog,
    Wallet
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
    const { user } = useAuth();

    const ecoData = user?.eco || {
        trees_planted: 0,
        animals_saved: 0,
        co2_offset_kg: 0,
        total_recycled_items: 0,
        wallet_balance: 0,
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Welcome Section - Mobile */}
            <div className="sm:hidden">
                <h2 className="text-xl font-semibold text-text-primary">
                    👋 Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
                </h2>
                <p className="text-sm text-text-muted">Let's make an impact today</p>
            </div>

            {/* Wallet Card - Mobile */}
            <Link href="/wallet" className="sm:hidden block">
                <Card className="bg-gradient-to-r from-accent-navy to-accent-green border-0 overflow-hidden">
                    <CardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-sm text-white/70">Wallet Balance</p>
                            <p className="text-2xl font-bold text-white">
                                {formatCurrency(ecoData.wallet_balance)}
                            </p>
                        </div>
                        <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                            <Wallet className="w-6 h-6 text-white" />
                        </div>
                    </CardContent>
                </Card>
            </Link>

            {/* Impact Statistics */}
            <section>
                <h3 className="text-lg font-semibold text-text-primary mb-4">Your Impact</h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
                    <ImpactCard
                        title="Items Recycled"
                        value={ecoData.total_recycled_items}
                        icon={Recycle}
                        variant="recycle"
                    />
                </div>
            </section>

            {/* Quick Actions */}
            <section>
                <h3 className="text-lg font-semibold text-text-primary mb-4">Quick Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <QuickActionCard
                        title="Electronics Recycling"
                        description="Scan your old devices for rewards"
                        icon={Smartphone}
                        href="/recycle/identify"
                        gradient="from-blue-600 to-cyan-500"
                    />
                    <QuickActionCard
                        title="Plastics Recycling"
                        description="Turn plastic into profit"
                        icon={Package}
                        href="/recycle/identify"
                        gradient="from-emerald-600 to-teal-500"
                    />
                    <QuickActionCard
                        title="Volunteer & Act"
                        description="Join community events"
                        icon={Users}
                        href="/events"
                        gradient="from-orange-600 to-amber-500"
                    />
                    <QuickActionCard
                        title="Marketplace"
                        description="Browse available items"
                        icon={Store}
                        href="/marketplace"
                        gradient="from-purple-600 to-pink-500"
                    />
                    <QuickActionCard
                        title="Campaigns"
                        description="Support fundraising campaigns"
                        icon={Heart}
                        href="/campaigns"
                        gradient="from-rose-600 to-red-500"
                    />
                    <QuickActionCard
                        title="Animal Adoption"
                        description="Sponsor endangered species"
                        icon={Dog}
                        href="/animals"
                        gradient="from-violet-600 to-indigo-500"
                    />
                </div>
            </section>

            {/* 30% Nature Tax Info */}
            <Card className="glass-card border-accent-green/30">
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <span className="text-2xl">🌱</span>
                        30% Nature Tax
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-text-muted text-sm mb-4">
                        Every sale on EcoTrace contributes 30% to environmental causes. Your contribution helps plant trees,
                        save animals, and offset carbon emissions.
                    </p>
                    <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="p-3 rounded-lg bg-impact-tree/10">
                            <p className="text-2xl font-bold text-impact-tree">$10</p>
                            <p className="text-xs text-text-muted">= 1 Tree 🌳</p>
                        </div>
                        <div className="p-3 rounded-lg bg-impact-animal/10">
                            <p className="text-2xl font-bold text-impact-animal">$5</p>
                            <p className="text-xs text-text-muted">= 1 Animal 🐾</p>
                        </div>
                        <div className="p-3 rounded-lg bg-impact-co2/10">
                            <p className="text-2xl font-bold text-impact-co2">$1</p>
                            <p className="text-xs text-text-muted">= 0.5kg CO₂ 🌍</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
