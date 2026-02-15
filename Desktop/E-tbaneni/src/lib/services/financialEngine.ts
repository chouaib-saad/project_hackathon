import { calculateImpact } from '@/lib/utils';

export interface SaleResult {
    userCredited: number;
    natureFund: number;
    trees: number;
    animals: number;
    co2: number;
}

export function processSale(
    salePrice: number,
    userShare: number = 0.70
): SaleResult {
    const userCredited = salePrice * userShare;
    const natureFund = salePrice - userCredited;
    const impact = calculateImpact(natureFund);

    return {
        userCredited,
        natureFund,
        trees: impact.trees,
        animals: impact.animals,
        co2: impact.co2,
    };
}

export function processDonation(
    donationAmount: number
): Omit<SaleResult, 'userCredited'> {
    const impact = calculateImpact(donationAmount);

    return {
        natureFund: donationAmount,
        trees: impact.trees,
        animals: impact.animals,
        co2: impact.co2,
    };
}

export function calculateEventReward(
    baseReward: number,
    isEmergency: boolean = false,
    severityLevel: number = 1
): number {
    if (isEmergency) {
        return baseReward * (1 + (severityLevel / 10));
    }
    return baseReward;
}
