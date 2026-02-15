export interface User {
    id: string;
    email: string;
    username: string;
    name: string;
    phone: string;
    status: 'online' | 'offline';
    image: string;
    createdAt: number;
    lastSeen: number;
}

export interface EcoUser {
    firebase_uid: string;
    email: string;
    city: string;
    address: string;
    wallet_balance: number;
    total_donated: number;
    trees_planted: number;
    animals_saved: number;
    co2_offset_kg: number;
    responsibility_score: number;
    total_recycled_items: number;
    sale_user_share: number;
    created_at: number;
    updated_at: number;
}

export interface CombinedUser extends User {
    eco: EcoUser | null;
}
