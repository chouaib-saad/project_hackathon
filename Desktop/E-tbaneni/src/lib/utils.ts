import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
    const currency = process.env.NEXT_PUBLIC_CURRENCY || 'TND';
    return `${amount.toFixed(2)} ${currency}`;
}

export function timeAgo(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const weeks = Math.floor(days / 7);
    const months = Math.floor(days / 30);

    if (months > 0) return `${months}mo ago`;
    if (weeks > 0) return `${weeks}w ago`;
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
}

export function calculateImpact(natureFund: number) {
    const treeCost = Number(process.env.NEXT_PUBLIC_TREE_COST) || 10;
    const animalCost = Number(process.env.NEXT_PUBLIC_ANIMAL_COST) || 5;
    const co2PerDollar = Number(process.env.NEXT_PUBLIC_CO2_PER_DOLLAR) || 0.5;

    return {
        trees: Math.floor(natureFund / treeCost),
        animals: Math.floor(natureFund / animalCost),
        co2: natureFund * co2PerDollar,
    };
}

export function getProgressPercentage(current: number, goal: number): number {
    if (goal === 0) return 0;
    return Math.min(100, Math.round((current / goal) * 100));
}
