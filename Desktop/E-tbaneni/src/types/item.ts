export type ItemCategory = 'Electronics' | 'Plastics' | 'Metal' | 'Glass' | 'Paper';
export type ItemCondition = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
export type ItemStatus = 'SCANNED' | 'LISTED' | 'active' | 'sold' | 'removed';

export interface MarketplaceItem {
    id: string;
    seller_id: string;
    category: ItemCategory;
    sub_type: string;
    condition: ItemCondition;
    estimated_value: number;
    confidence: number;
    description: string;
    image_url: string;
    status: ItemStatus;
    created_at: number;
    updated_at: number;
    views: number;
}

export interface ClassificationResult {
    type: string;
    subType: string;
    category: ItemCategory;
    confidence: number;
    estimatedValue: number;
    condition: ItemCondition;
    tips: string[];
    count?: number;
    plasticType?: string;
    pricePerUnit?: number;
}
