'use client';

import { cn } from '@/lib/utils';
import { LucideIcon, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface QuickActionCardProps {
    title: string;
    description: string;
    icon: LucideIcon;
    href: string;
    gradient?: string;
}

export function QuickActionCard({
    title,
    description,
    icon: Icon,
    href,
    gradient = 'from-accent-navy to-accent-green'
}: QuickActionCardProps) {
    return (
        <Link href={href}>
            <div className={cn(
                'group relative overflow-hidden rounded-xl p-5 transition-all duration-300',
                'hover:scale-[1.02] hover:shadow-xl cursor-pointer',
                'bg-gradient-to-br',
                gradient
            )}>
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/20" />
                    <div className="absolute -left-4 -bottom-4 w-16 h-16 rounded-full bg-white/10" />
                </div>

                <div className="relative flex items-start justify-between">
                    <div className="flex-1">
                        <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                            <Icon className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="text-lg font-semibold text-white mb-1">{title}</h3>
                        <p className="text-sm text-white/70">{description}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-white/50 group-hover:text-white group-hover:translate-x-1 transition-all" />
                </div>
            </div>
        </Link>
    );
}
