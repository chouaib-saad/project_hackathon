'use client';

import { useAuth } from '@/hooks/useAuth';
import { formatCurrency } from '@/lib/utils';
import { Bell, Menu, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';
import { NotificationBell } from './NotificationBell';

interface HeaderProps {
    onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
    const { user } = useAuth();

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    return (
        <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-xl">
            <div className="flex h-16 items-center justify-between px-4 md:px-6">
                {/* Left: Menu Button (mobile) & Welcome */}
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="md:hidden"
                        onClick={onMenuClick}
                    >
                        <Menu className="h-5 w-5" />
                    </Button>

                    <div className="hidden sm:block">
                        <h2 className="text-lg font-semibold text-text-primary">
                            👋 Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
                        </h2>
                        <p className="text-sm text-text-muted">
                            Let&apos;s make an impact today
                        </p>
                    </div>
                </div>

                {/* Right: Wallet, Notifications, Avatar */}
                <div className="flex items-center gap-3">
                    {/* Wallet Balance */}
                    <Link href="/wallet">
                        <Button
                            variant="outline"
                            className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-accent-navy/20 to-accent-green/20 border-accent-green/30 hover:border-accent-green"
                        >
                            <Wallet className="h-4 w-4 text-accent-green" />
                            <span className="font-semibold text-accent-green">
                                {formatCurrency(user?.eco?.wallet_balance || 0)}
                            </span>
                        </Button>
                    </Link>

                    {/* Notifications */}
                    <NotificationBell />

                    {/* User Avatar */}
                    <Link href="/profile">
                        <Avatar className="h-9 w-9 border-2 border-accent-green/50 hover:border-accent-green transition-colors cursor-pointer">
                            <AvatarImage src={user?.image} alt={user?.name || 'User'} />
                            <AvatarFallback>
                                {user?.name ? getInitials(user.name) : 'U'}
                            </AvatarFallback>
                        </Avatar>
                    </Link>
                </div>
            </div>
        </header>
    );
}
