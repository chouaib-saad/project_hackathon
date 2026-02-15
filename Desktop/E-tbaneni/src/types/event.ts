export type EventCategory = 'CLEANUP' | 'PLANTING' | 'EDUCATION' | 'CONSERVATION';
export type EventStatus = 'active' | 'completed' | 'cancelled';
export type EmergencyCategory = 'POLLUTION' | 'ILLEGAL_DUMPING' | 'DEFORESTATION' | 'WILDLIFE_THREAT' | 'OTHER';
export type EmergencyStatus = 'pending' | 'investigating' | 'resolved' | 'rejected';

export interface EcoEvent {
    id: string;
    title: string;
    description: string;
    category: EventCategory;
    location: string;
    latitude: number;
    longitude: number;
    image_url: string;
    attendees: number;
    max_attendees: number;
    reward_amount: number;
    status: EventStatus;
    event_date: number;
    created_at: number;
    is_emergency: boolean;
    severity_level: number;
}

export interface EventRegistration {
    status: 'registered' | 'attended' | 'cancelled';
    registered_at: number;
    points_earned: number;
}

export interface Emergency {
    id: string;
    reporter_id: string;
    title: string;
    description: string;
    category: EmergencyCategory;
    severity_level: number;
    image_url: string;
    latitude: number;
    longitude: number;
    location_label: string;
    status: EmergencyStatus;
    created_at: number;
    resolved_at: number | null;
}
