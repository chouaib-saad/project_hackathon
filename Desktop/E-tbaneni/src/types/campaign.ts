export type CampaignCategory = 'ANIMAL_WELFARE' | 'TREE_PLANTING' | 'OCEAN_CLEANUP' | 'FOREST_CONSERVATION' | 'OTHER';
export type CampaignPriority = 'High' | 'Medium' | 'Normal';
export type CampaignStatus = 'ACTIVE' | 'FUNDED' | 'CLOSED';

export interface Campaign {
    id: string;
    creator_id: string;
    title: string;
    description: string;
    category: CampaignCategory;
    priority: CampaignPriority;
    goal_amount: number;
    current_amount: number;
    donor_count: number;
    status: CampaignStatus;
    image_url: string;
    latitude: number | null;
    longitude: number | null;
    location_label: string | null;
    created_at: number;
    updated_at: number;
}
