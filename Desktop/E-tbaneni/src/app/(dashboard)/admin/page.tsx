'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { getAllUsers, getMarketplaceItems, getCampaigns, getEvents, getAllFeedback } from '@/lib/services/ecoService';
import { User, EcoUser } from '@/types/user';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency, cn } from '@/lib/utils';
import {
    Users,
    Package,
    Heart,
    Calendar,
    TreePine,
    PawPrint,
    Globe,
    Recycle,
    Star,
    TrendingUp,
    Loader2,
    ArrowRight,
    Shield,
} from 'lucide-react';
import Link from 'next/link';

export default function AdminPage() {
    const { isAdmin, loading: authLoading } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalItems: 0,
        pendingItems: 0,
        totalCampaigns: 0,
        activeCampaigns: 0,
        totalEvents: 0,
        totalFeedback: 0,
        avgRating: 0,
        totalTrees: 0,
        totalAnimals: 0,
        totalCO2: 0,
        totalRecycled: 0,
    });

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push('/');
        }
    }, [isAdmin, authLoading, router]);

    useEffect(() => {
        const loadStats = async () => {
            try {
                const [users, items, campaigns, events, feedback] = await Promise.all([
                    getAllUsers(),
                    getMarketplaceItems(),
                    getCampaigns(),
                    getEvents(),
                    getAllFeedback(),
                ]);

                const avgRating = feedback.length > 0
                    ? feedback.reduce((acc, f) => acc + f.rating, 0) / feedback.length
                    : 0;

                setStats({
                    totalUsers: users.length,
                    totalItems: items.length,
                    pendingItems: items.filter(i => i.status === 'SCANNED').length,
                    totalCampaigns: campaigns.length,
                    activeCampaigns: campaigns.filter(c => c.status === 'ACTIVE').length,
                    totalEvents: events.length,
                    totalFeedback: feedback.length,
                    avgRating,
                    totalTrees: 0, // Would need to aggregate from eco_users
                    totalAnimals: 0,
                    totalCO2: 0,
                    totalRecycled: items.filter(i => ['sold', 'LISTED'].includes(i.status)).length,
                });
            } catch (error) {
                console.error('Error loading admin stats:', error);
            } finally {
                setLoading(false);
            }
        };

        if (isAdmin) {
            loadStats();
        }
    }, [isAdmin]);

    if (authLoading || !isAdmin) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
            </div>
        );
    }

    const statCards = [
        { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-impact-co2' },
        { label: 'Total Items', value: stats.totalItems, icon: Package, color: 'text-accent-green' },
        { label: 'Pending Approvals', value: stats.pendingItems, icon: Package, color: 'text-status-warning' },
        { label: 'Active Campaigns', value: stats.activeCampaigns, icon: Heart, color: 'text-impact-animal' },
        { label: 'Total Events', value: stats.totalEvents, icon: Calendar, color: 'text-status-info' },
        { label: 'Avg Rating', value: stats.avgRating.toFixed(1), icon: Star, color: 'text-status-warning', suffix: '⭐' },
    ];

    const quickLinks = [
        { href: '/admin/users', label: 'Manage Users', icon: Users, description: 'View and manage all users' },
        { href: '/admin/approvals', label: 'Item Approvals', icon: Package, description: `${stats.pendingItems} items pending` },
        { href: '/admin/feedback', label: 'Feedback', icon: Star, description: 'View user feedback' },
    ];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-navy to-accent-green flex items-center justify-center">
                    <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Admin Dashboard</h1>
                    <p className="text-text-muted">System overview and management</p>
                </div>
            </div>

            {/* Stats Grid */}
            {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {[...Array(6)].map((_, i) => (
                        <Card key={i} className="glass-card animate-pulse">
                            <CardContent className="p-4 h-24" />
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {statCards.map((stat) => {
                        const Icon = stat.icon;
                        return (
                            <Card key={stat.label} className="glass-card">
                                <CardContent className="p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <Icon className={cn('w-5 h-5', stat.color)} />
                                        <TrendingUp className="w-4 h-4 text-text-muted" />
                                    </div>
                                    <p className="text-2xl font-bold text-text-primary">
                                        {stat.value}{stat.suffix || ''}
                                    </p>
                                    <p className="text-xs text-text-muted truncate">{stat.label}</p>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Quick Actions */}
            <section>
                <h2 className="text-lg font-semibold text-text-primary mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {quickLinks.map((link) => {
                        const Icon = link.icon;
                        return (
                            <Link key={link.href} href={link.href}>
                                <Card className="glass-card hover:border-accent-green/50 transition-colors cursor-pointer group">
                                    <CardContent className="p-4 flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-lg bg-accent-green/20 flex items-center justify-center">
                                            <Icon className="w-6 h-6 text-accent-green" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold text-text-primary">{link.label}</p>
                                            <p className="text-sm text-text-muted">{link.description}</p>
                                        </div>
                                        <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-green group-hover:translate-x-1 transition-all" />
                                    </CardContent>
                                </Card>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* Impact Overview */}
            <section>
                <h2 className="text-lg font-semibold text-text-primary mb-4">Platform Impact</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="glass-card bg-gradient-to-br from-impact-tree/20 to-impact-tree/5 border-impact-tree/30">
                        <CardContent className="p-4 text-center">
                            <TreePine className="w-8 h-8 mx-auto text-impact-tree mb-2" />
                            <p className="text-2xl font-bold text-impact-tree">{stats.totalTrees}</p>
                            <p className="text-sm text-text-muted">Trees Planted</p>
                        </CardContent>
                    </Card>
                    <Card className="glass-card bg-gradient-to-br from-impact-animal/20 to-impact-animal/5 border-impact-animal/30">
                        <CardContent className="p-4 text-center">
                            <PawPrint className="w-8 h-8 mx-auto text-impact-animal mb-2" />
                            <p className="text-2xl font-bold text-impact-animal">{stats.totalAnimals}</p>
                            <p className="text-sm text-text-muted">Animals Saved</p>
                        </CardContent>
                    </Card>
                    <Card className="glass-card bg-gradient-to-br from-impact-co2/20 to-impact-co2/5 border-impact-co2/30">
                        <CardContent className="p-4 text-center">
                            <Globe className="w-8 h-8 mx-auto text-impact-co2 mb-2" />
                            <p className="text-2xl font-bold text-impact-co2">{stats.totalCO2}kg</p>
                            <p className="text-sm text-text-muted">CO₂ Offset</p>
                        </CardContent>
                    </Card>
                    <Card className="glass-card bg-gradient-to-br from-accent-green/20 to-accent-green/5 border-accent-green/30">
                        <CardContent className="p-4 text-center">
                            <Recycle className="w-8 h-8 mx-auto text-accent-green mb-2" />
                            <p className="text-2xl font-bold text-accent-green">{stats.totalRecycled}</p>
                            <p className="text-sm text-text-muted">Items Recycled</p>
                        </CardContent>
                    </Card>
                </div>
            </section>
        </div>
    );
}
