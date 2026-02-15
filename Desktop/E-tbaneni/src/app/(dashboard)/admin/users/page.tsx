'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { getAllUsers, getEcoUser } from '@/lib/services/ecoService';
import { User, EcoUser } from '@/types/user';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatCurrency, cn, timeAgo } from '@/lib/utils';
import {
    Users,
    Search,
    Loader2,
    ArrowLeft,
    Mail,
    TreePine,
    PawPrint,
    Wallet,
} from 'lucide-react';
import Link from 'next/link';

interface UserWithEco extends User {
    eco?: EcoUser | null;
}

export default function AdminUsersPage() {
    const { isAdmin, loading: authLoading } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState<UserWithEco[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push('/');
        }
    }, [isAdmin, authLoading, router]);

    useEffect(() => {
        const loadUsers = async () => {
            try {
                const allUsers = await getAllUsers();
                // Load eco data for each user
                const usersWithEco = await Promise.all(
                    allUsers.map(async (user) => {
                        const eco = await getEcoUser(user.id);
                        return { ...user, eco };
                    })
                );
                setUsers(usersWithEco);
            } catch (error) {
                console.error('Error loading users:', error);
            } finally {
                setLoading(false);
            }
        };

        if (isAdmin) {
            loadUsers();
        }
    }, [isAdmin]);

    const filteredUsers = users.filter(
        (user) =>
            user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.username?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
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
                    <h1 className="text-2xl font-bold text-text-primary">User Management</h1>
                    <p className="text-text-muted">{users.length} total users</p>
                </div>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <Input
                    placeholder="Search users by name, email, or username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* Users List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
                </div>
            ) : filteredUsers.length === 0 ? (
                <div className="text-center py-12">
                    <Users className="w-16 h-16 mx-auto text-text-muted/50 mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">No users found</h3>
                    <p className="text-text-muted">Try adjusting your search query</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredUsers.map((user) => (
                        <Card key={user.id} className="glass-card">
                            <CardContent className="p-4">
                                <div className="flex items-center gap-4">
                                    {/* Avatar */}
                                    <Avatar className="w-12 h-12">
                                        <AvatarImage src={user.image} alt={user.name} />
                                        <AvatarFallback>
                                            {user.name ? getInitials(user.name) : 'U'}
                                        </AvatarFallback>
                                    </Avatar>

                                    {/* User Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="font-semibold text-text-primary truncate">
                                                {user.name || 'Unnamed User'}
                                            </p>
                                            <span
                                                className={cn(
                                                    'w-2 h-2 rounded-full',
                                                    user.status === 'online' ? 'bg-status-success' : 'bg-text-muted'
                                                )}
                                            />
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-text-muted">
                                            <Mail className="w-3 h-3" />
                                            <span className="truncate">{user.email}</span>
                                        </div>
                                        <p className="text-xs text-text-muted mt-1">
                                            Last seen: {user.lastSeen ? timeAgo(user.lastSeen) : 'Never'}
                                        </p>
                                    </div>

                                    {/* Stats */}
                                    <div className="hidden sm:flex items-center gap-4">
                                        <div className="text-center">
                                            <div className="flex items-center gap-1 text-impact-tree">
                                                <TreePine className="w-4 h-4" />
                                                <span className="font-semibold">{user.eco?.trees_planted || 0}</span>
                                            </div>
                                            <p className="text-xs text-text-muted">Trees</p>
                                        </div>
                                        <div className="text-center">
                                            <div className="flex items-center gap-1 text-impact-animal">
                                                <PawPrint className="w-4 h-4" />
                                                <span className="font-semibold">{user.eco?.animals_saved || 0}</span>
                                            </div>
                                            <p className="text-xs text-text-muted">Animals</p>
                                        </div>
                                        <div className="text-center">
                                            <div className="flex items-center gap-1 text-accent-green">
                                                <Wallet className="w-4 h-4" />
                                                <span className="font-semibold">
                                                    {formatCurrency(user.eco?.wallet_balance || 0)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-text-muted">Balance</p>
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
