'use client';

import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface ImpactCardProps {
    title: string;
    value: number;
    icon: LucideIcon;
    suffix?: string;
    variant: 'tree' | 'animal' | 'co2' | 'recycle';
}

const variantStyles = {
    tree: {
        bg: 'bg-gradient-to-br from-impact-tree/20 to-impact-tree/5',
        border: 'border-impact-tree/30',
        iconBg: 'bg-impact-tree/20',
        iconColor: 'text-impact-tree',
        valueColor: 'text-impact-tree',
    },
    animal: {
        bg: 'bg-gradient-to-br from-impact-animal/20 to-impact-animal/5',
        border: 'border-impact-animal/30',
        iconBg: 'bg-impact-animal/20',
        iconColor: 'text-impact-animal',
        valueColor: 'text-impact-animal',
    },
    co2: {
        bg: 'bg-gradient-to-br from-impact-co2/20 to-impact-co2/5',
        border: 'border-impact-co2/30',
        iconBg: 'bg-impact-co2/20',
        iconColor: 'text-impact-co2',
        valueColor: 'text-impact-co2',
    },
    recycle: {
        bg: 'bg-gradient-to-br from-accent-green/20 to-accent-green/5',
        border: 'border-accent-green/30',
        iconBg: 'bg-accent-green/20',
        iconColor: 'text-accent-green',
        valueColor: 'text-accent-green',
    },
};

export function ImpactCard({ title, value, icon: Icon, suffix, variant }: ImpactCardProps) {
    const styles = variantStyles[variant];

    return (
        <div
            className={cn(
                'relative overflow-hidden rounded-xl border p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
                styles.bg,
                styles.border
            )}
        >
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-text-muted font-medium">{title}</p>
                    <p className={cn('text-2xl font-bold mt-1', styles.valueColor)}>
                        {value.toLocaleString()}
                        {suffix && <span className="text-base ml-1">{suffix}</span>}
                    </p>
                </div>
                <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', styles.iconBg)}>
                    <Icon className={cn('w-6 h-6', styles.iconColor)} />
                </div>
            </div>
        </div>
    );
}
