import { ItemCondition, ClassificationResult } from '@/types/item';

interface ElectronicsPattern {
    aspectRatioMin: number;
    aspectRatioMax: number;
    keywords: string[];
    baseValue: number;
    valueRange: [number, number];
}

const ELECTRONICS_PATTERNS: Record<string, ElectronicsPattern> = {
    Phone: {
        aspectRatioMin: 0.4,
        aspectRatioMax: 0.6,
        keywords: ['phone', 'mobile', 'iphone', 'samsung', 'smartphone'],
        baseValue: 120,
        valueRange: [80, 200],
    },
    Laptop: {
        aspectRatioMin: 1.2,
        aspectRatioMax: 1.8,
        keywords: ['laptop', 'notebook', 'macbook', 'computer', 'pc'],
        baseValue: 150,
        valueRange: [100, 250],
    },
    Smartwatch: {
        aspectRatioMin: 0.8,
        aspectRatioMax: 1.2,
        keywords: ['watch', 'smartwatch', 'wearable', 'fitbit'],
        baseValue: 80,
        valueRange: [50, 150],
    },
    Cable: {
        aspectRatioMin: 0.1,
        aspectRatioMax: 10,
        keywords: ['cable', 'charger', 'usb', 'cord', 'adapter'],
        baseValue: 5,
        valueRange: [2, 15],
    },
};

const ELECTRONICS_TIPS: Record<string, string[]> = {
    Phone: [
        'Remove SIM card and memory card before recycling',
        'Factory reset to protect your data',
        'Keep charger and accessories for better value',
        'Working phones get 30% higher prices',
    ],
    Laptop: [
        'Remove hard drive or wipe data securely',
        'Include power adapter if available',
        'Screen condition affects value significantly',
        'Battery health impacts final price',
    ],
    Smartwatch: [
        'Include charging cable for better value',
        'Factory reset before recycling',
        'Battery condition affects price',
        'Keep original band if available',
    ],
    Cable: [
        'Bundle similar cables together',
        'Separate by connector type',
        'Working cables get premium prices',
        'Include any adapters',
    ],
    Other: [
        'Ensure item is clean and dry',
        'Separate different materials',
        'Include any accessories',
        'Working items get better prices',
    ],
};

const PLASTICS_TIPS: Record<string, string[]> = {
    'PET (Type 1)': [
        'Rinse bottles before recycling',
        'Remove caps (different plastic type)',
        'Crush bottles to save space',
        'Check for recycling symbols',
    ],
    'HDPE (Type 2)': [
        'Clean containers thoroughly',
        'Remove pump mechanisms',
        'Keep colored and clear plastics separate',
        'Check local guidelines',
    ],
    'PVC (Type 3)': [
        'Separate from other plastics',
        'Not always recyclable locally',
        'Check with recycling center',
        'Keep pipes separate from film',
    ],
    default: [
        'Rinse all containers',
        'Remove labels if possible',
        'Separate by plastic type',
        'Check local recycling rules',
    ],
};

function getConditionFromConfidence(confidence: number): ItemCondition {
    if (confidence >= 0.93) return 'EXCELLENT';
    if (confidence >= 0.90) return 'GOOD';
    if (confidence >= 0.85) return 'FAIR';
    return 'POOR';
}

export function classifyElectronics(
    width: number,
    height: number,
    filename?: string
): ClassificationResult {
    const aspectRatio = width / height;
    let type = 'Other';
    let confidence = 0.85;
    let baseValue = 50;

    // Check filename keywords first
    if (filename) {
        const lowerFilename = filename.toLowerCase();
        for (const [deviceType, pattern] of Object.entries(ELECTRONICS_PATTERNS)) {
            if (pattern.keywords.some(kw => lowerFilename.includes(kw))) {
                type = deviceType;
                confidence = 0.92;
                baseValue = pattern.baseValue;
                break;
            }
        }
    }

    // If no keyword match, use aspect ratio
    if (type === 'Other') {
        if (aspectRatio > 1.2 && aspectRatio < 1.8) {
            type = 'Laptop';
            confidence = 0.90;
            baseValue = 150;
        } else if (aspectRatio > 0.4 && aspectRatio < 0.6) {
            type = 'Phone';
            confidence = 0.90;
            baseValue = 120;
        } else if (aspectRatio > 0.8 && aspectRatio < 1.2) {
            type = 'Smartwatch';
            confidence = 0.88;
            baseValue = 80;
        }
    }

    const condition = getConditionFromConfidence(confidence);
    const tips = ELECTRONICS_TIPS[type] || ELECTRONICS_TIPS['Other'];

    return {
        type,
        subType: type,
        category: 'Electronics',
        confidence,
        estimatedValue: baseValue,
        condition,
        tips,
    };
}

export function classifyPlastics(
    width: number,
    height: number
): ClassificationResult {
    const area = width * height;
    const count = Math.min(20, Math.max(1, Math.floor(area / 90000)));
    const pricePerUnit = 0.10;
    const plasticType = 'PET (Type 1)';
    const confidence = 0.86;

    const condition = getConditionFromConfidence(confidence);
    const tips = PLASTICS_TIPS[plasticType] || PLASTICS_TIPS['default'];

    return {
        type: 'Bottle',
        subType: `${count} Bottles - ${plasticType}`,
        category: 'Plastics',
        confidence,
        estimatedValue: count * pricePerUnit,
        condition,
        tips,
        count,
        plasticType,
        pricePerUnit,
    };
}
