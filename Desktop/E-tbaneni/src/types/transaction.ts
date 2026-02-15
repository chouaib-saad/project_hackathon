export type TransactionType = 'SALE' | 'DONATION' | 'EVENT_REWARD';
export type TransactionStatus = 'completed' | 'pending' | 'failed';

export interface Transaction {
    id: string;
    type: TransactionType;
    amount: number;
    user_credited: number;
    nature_fund: number;
    user_share: number;
    nature_share: number;
    trees_planted: number;
    animals_fed: number;
    co2_offset: number;
    description: string;
    reference_type: 'item' | 'event' | 'campaign';
    reference_id: string;
    created_at: number;
    status: TransactionStatus;
}

export type NotificationType = 'SALE' | 'DONATION' | 'EVENT' | 'CAMPAIGN' | 'MESSAGE';

export interface Notification {
    id: string;
    type: NotificationType;
    title: string;
    message: string;
    read: boolean;
    created_at: number;
    action_url: string | null;
}

export interface AppFeedback {
    id: string;
    userId: string;
    rating: number;
    comment: string;
    timestamp: number;
}
