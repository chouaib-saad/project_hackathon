'use client';

import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { subscribeToNotifications, markNotificationRead } from '@/lib/services/ecoService';
import { Notification } from '@/types/transaction';
import { cn, timeAgo } from '@/lib/utils';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function NotificationBell() {
    const { firebaseUser } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [open, setOpen] = useState(false);

    const unreadCount = notifications.filter((n) => !n.read).length;

    useEffect(() => {
        if (!firebaseUser) return;

        const unsubscribe = subscribeToNotifications(firebaseUser.uid, setNotifications);
        return () => unsubscribe();
    }, [firebaseUser]);

    const handleMarkRead = async (notificationId: string) => {
        if (!firebaseUser) return;
        await markNotificationRead(firebaseUser.uid, notificationId);
    };

    const getNotificationIcon = (type: Notification['type']) => {
        switch (type) {
            case 'SALE':
                return '💰';
            case 'DONATION':
                return '❤️';
            case 'EVENT':
                return '📅';
            case 'CAMPAIGN':
                return '🌱';
            case 'MESSAGE':
                return '💬';
            default:
                return '🔔';
        }
    };

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-status-danger text-[10px] font-bold text-white animate-pulse">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 bg-background-card border-border">
                <DropdownMenuLabel className="text-text-primary">
                    Notifications
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border" />
                {notifications.length === 0 ? (
                    <div className="py-8 text-center text-text-muted">
                        <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>No notifications yet</p>
                    </div>
                ) : (
                    notifications.slice(0, 5).map((notification) => (
                        <DropdownMenuItem
                            key={notification.id}
                            className={cn(
                                "flex flex-col items-start gap-1 p-3 cursor-pointer",
                                !notification.read && "bg-accent-green/5"
                            )}
                            onClick={() => handleMarkRead(notification.id)}
                        >
                            <div className="flex items-center gap-2 w-full">
                                <span className="text-lg">
                                    {getNotificationIcon(notification.type)}
                                </span>
                                <span className="font-medium text-text-primary flex-1 truncate">
                                    {notification.title}
                                </span>
                                {!notification.read && (
                                    <span className="w-2 h-2 rounded-full bg-accent-green" />
                                )}
                            </div>
                            <p className="text-sm text-text-muted line-clamp-2 pl-7">
                                {notification.message}
                            </p>
                            <span className="text-xs text-text-muted pl-7">
                                {timeAgo(notification.created_at)}
                            </span>
                        </DropdownMenuItem>
                    ))
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
