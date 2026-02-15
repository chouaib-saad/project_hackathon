export type AnimalStatus = 'available' | 'adopted' | 'pending';

export interface Animal {
    id: string;
    name: string;
    species: string;
    breed: string;
    age_months: number;
    description: string;
    images: string[];
    adoption_fee: number;
    status: AnimalStatus;
    adopted_by: string | null;
    adoption_date: number | null;
    impact_metric: string;
    adoption_level: string;
}

export interface Sponsorship {
    id: string;
    user_id: string;
    animal_id: string;
    animal_name: string;
    animal_species: string;
    monthly_fee: number;
    impact_metric: string;
    adoption_level: string;
    status: 'active' | 'cancelled';
    created_at: number;
    next_charge_date: number;
    cancelled_at: number | null;
}
