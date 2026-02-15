'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import {
    Home,
    Recycle,
    Store,
    Heart,
    Calendar,
    PawPrint,
    User,
    Shield,
    LogOut,
    Wallet,
    Leaf,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

const navItems = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/recycle/identify', label: 'Recycle', icon: Recycle },
    { href: '/marketplace', label: 'Marketplace', icon: Store },
    { href: '/wallet', label: 'Wallet', icon: Wallet },
    { href: '/campaigns', label: 'Campaigns', icon: Heart },
    { href: '/events', label: 'Events', icon: Calendar },
    { href: '/animals', label: 'Animals', icon: PawPrint },
    { href: '/profile', label: 'Profile', icon: User },
];

const adminItems = [
    { href: '/admin', label: 'Admin', icon: Shield },
];

export function Sidebar() {
    const pathname = usePathname();
    const { isAdmin, signOut, user } = useAuth();
    const [collapsed, setCollapsed] = useState(false);

    const allNavItems = isAdmin ? [...navItems, ...adminItems] : navItems;

    return (
        <aside
            className={cn(
                "hidden md:flex flex-col h-screen bg-background-secondary border-r border-border transition-all duration-300",
                collapsed ? "w-20" : "w-64"
            )}
        >
            {/* Logo */}
            <div className={cn(
                "flex items-center gap-3 p-6 border-b border-border",
                collapsed && "justify-center px-4"
            )}>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-navy to-accent-green flex items-center justify-center">
                    <Leaf className="w-5 h-5 text-white" />
                </div>
                {!collapsed && (
                    <span className="text-xl font-bold bg-gradient-to-r from-accent-green to-accent-navy bg-clip-text text-transparent">
                        EcoTrace
                    </span>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
                {allNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href ||
                        (item.href !== '/' && pathname.startsWith(item.href));

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group",
                                isActive
                                    ? "bg-gradient-to-r from-accent-navy/50 to-accent-green/30 text-accent-green border-l-4 border-accent-green"
                                    : "text-text-secondary hover:bg-muted hover:text-text-primary",
                                collapsed && "justify-center px-3"
                            )}
                        >
                            <Icon className={cn(
                                "w-5 h-5 flex-shrink-0",
                                isActive ? "text-accent-green" : "group-hover:text-accent-green"
                            )} />
                            {!collapsed && (
                                <span className="font-medium">{item.label}</span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* User & Sign Out */}
            <div className="p-4 border-t border-border space-y-2">
                {user && !collapsed && (
                    <div className="px-4 py-2 text-sm text-text-muted truncate">
                        {user.email}
                    </div>
                )}
                <Button
                    variant="ghost"
                    onClick={signOut}
                    className={cn(
                        "w-full text-text-secondary hover:text-status-danger hover:bg-status-danger/10",
                        collapsed ? "justify-center" : "justify-start"
                    )}
                >
                    <LogOut className="w-5 h-5" />
                    {!collapsed && <span className="ml-3">Sign Out</span>}
                </Button>
            </div>

            {/* Collapse Toggle */}
            <button
                onClick={() => setCollapsed(!collapsed)}
                className="absolute top-1/2 -right-3 w-6 h-6 bg-background-card border border-border rounded-full flex items-center justify-center hover:bg-muted transition-colors"
            >
                {collapsed ? (
                    <ChevronRight className="w-4 h-4 text-text-muted" />
                ) : (
                    <ChevronLeft className="w-4 h-4 text-text-muted" />
                )}
            </button>
        </aside>
    );
}
