import { ref, get, set, update, push, onValue, off, remove, query, orderByChild, limitToLast } from 'firebase/database';
import { firebaseDatabase } from '@/lib/firebase/config';
import { User, EcoUser } from '@/types/user';
import { MarketplaceItem } from '@/types/item';
import { Campaign } from '@/types/campaign';
import { EcoEvent, Emergency } from '@/types/event';
import { Animal, Sponsorship } from '@/types/animal';
import { Transaction, Notification, AppFeedback } from '@/types/transaction';

// ============= USER OPERATIONS =============

export async function getUser(uid: string): Promise<User | null> {
    const userRef = ref(firebaseDatabase, `users/${uid}`);
    const snapshot = await get(userRef);
    return snapshot.exists() ? snapshot.val() : null;
}

export async function getEcoUser(uid: string): Promise<EcoUser | null> {
    const ecoUserRef = ref(firebaseDatabase, `eco_users/${uid}`);
    const snapshot = await get(ecoUserRef);
    return snapshot.exists() ? snapshot.val() : null;
}

export async function createUser(uid: string, userData: Partial<User>): Promise<void> {
    const userRef = ref(firebaseDatabase, `users/${uid}`);
    await set(userRef, {
        id: uid,
        createdAt: Date.now(),
        lastSeen: Date.now(),
        status: 'online',
        image: '',
        ...userData,
    });
}

export async function createEcoUser(uid: string, email: string): Promise<void> {
    const ecoUserRef = ref(firebaseDatabase, `eco_users/${uid}`);
    await set(ecoUserRef, {
        firebase_uid: uid,
        email,
        city: '',
        address: '',
        wallet_balance: 0,
        total_donated: 0,
        trees_planted: 0,
        animals_saved: 0,
        co2_offset_kg: 0,
        responsibility_score: 0,
        total_recycled_items: 0,
        sale_user_share: 0.70,
        created_at: Date.now(),
        updated_at: Date.now(),
    });
}

export async function updateUser(uid: string, updates: Partial<User>): Promise<void> {
    const userRef = ref(firebaseDatabase, `users/${uid}`);
    await update(userRef, updates);
}

export async function updateEcoUser(uid: string, updates: Partial<EcoUser>): Promise<void> {
    const ecoUserRef = ref(firebaseDatabase, `eco_users/${uid}`);
    await update(ecoUserRef, { ...updates, updated_at: Date.now() });
}

export function subscribeToUser(uid: string, callback: (user: User | null) => void) {
    const userRef = ref(firebaseDatabase, `users/${uid}`);
    onValue(userRef, (snapshot) => {
        callback(snapshot.exists() ? snapshot.val() : null);
    });
    return () => off(userRef);
}

export function subscribeToEcoUser(uid: string, callback: (ecoUser: EcoUser | null) => void) {
    const ecoUserRef = ref(firebaseDatabase, `eco_users/${uid}`);
    onValue(ecoUserRef, (snapshot) => {
        callback(snapshot.exists() ? snapshot.val() : null);
    });
    return () => off(ecoUserRef);
}

// ============= MARKETPLACE OPERATIONS =============

export async function getMarketplaceItems(): Promise<MarketplaceItem[]> {
    const itemsRef = ref(firebaseDatabase, 'eco_marketplace');
    const snapshot = await get(itemsRef);
    if (!snapshot.exists()) return [];

    const items: MarketplaceItem[] = [];
    snapshot.forEach((child) => {
        items.push({ id: child.key!, ...child.val() });
    });
    return items;
}

export async function getMarketplaceItem(itemId: string): Promise<MarketplaceItem | null> {
    const itemRef = ref(firebaseDatabase, `eco_marketplace/${itemId}`);
    const snapshot = await get(itemRef);
    return snapshot.exists() ? { id: itemId, ...snapshot.val() } : null;
}

export async function createMarketplaceItem(item: Omit<MarketplaceItem, 'id'>): Promise<string> {
    const itemsRef = ref(firebaseDatabase, 'eco_marketplace');
    const newItemRef = push(itemsRef);
    await set(newItemRef, {
        ...item,
        created_at: Date.now(),
        updated_at: Date.now(),
        views: 0,
    });
    return newItemRef.key!;
}

export async function updateMarketplaceItem(itemId: string, updates: Partial<MarketplaceItem>): Promise<void> {
    const itemRef = ref(firebaseDatabase, `eco_marketplace/${itemId}`);
    await update(itemRef, { ...updates, updated_at: Date.now() });
}

export function subscribeToMarketplace(callback: (items: MarketplaceItem[]) => void) {
    const itemsRef = ref(firebaseDatabase, 'eco_marketplace');
    onValue(itemsRef, (snapshot) => {
        if (!snapshot.exists()) {
            callback([]);
            return;
        }
        const items: MarketplaceItem[] = [];
        snapshot.forEach((child) => {
            items.push({ id: child.key!, ...child.val() });
        });
        callback(items);
    });
    return () => off(itemsRef);
}

// ============= CAMPAIGN OPERATIONS =============

export async function getCampaigns(): Promise<Campaign[]> {
    const campaignsRef = ref(firebaseDatabase, 'eco_campaigns');
    const snapshot = await get(campaignsRef);
    if (!snapshot.exists()) return [];

    const campaigns: Campaign[] = [];
    snapshot.forEach((child) => {
        campaigns.push({ id: child.key!, ...child.val() });
    });
    return campaigns;
}

export async function getCampaign(campaignId: string): Promise<Campaign | null> {
    const campaignRef = ref(firebaseDatabase, `eco_campaigns/${campaignId}`);
    const snapshot = await get(campaignRef);
    return snapshot.exists() ? { id: campaignId, ...snapshot.val() } : null;
}

export async function createCampaign(campaign: Omit<Campaign, 'id'>): Promise<string> {
    const campaignsRef = ref(firebaseDatabase, 'eco_campaigns');
    const newCampaignRef = push(campaignsRef);
    await set(newCampaignRef, {
        ...campaign,
        current_amount: 0,
        donor_count: 0,
        status: 'ACTIVE',
        created_at: Date.now(),
        updated_at: Date.now(),
    });
    return newCampaignRef.key!;
}

export async function updateCampaign(campaignId: string, updates: Partial<Campaign>): Promise<void> {
    const campaignRef = ref(firebaseDatabase, `eco_campaigns/${campaignId}`);
    await update(campaignRef, { ...updates, updated_at: Date.now() });
}

export function subscribeToCampaigns(callback: (campaigns: Campaign[]) => void) {
    const campaignsRef = ref(firebaseDatabase, 'eco_campaigns');
    onValue(campaignsRef, (snapshot) => {
        if (!snapshot.exists()) {
            callback([]);
            return;
        }
        const campaigns: Campaign[] = [];
        snapshot.forEach((child) => {
            campaigns.push({ id: child.key!, ...child.val() });
        });
        callback(campaigns);
    });
    return () => off(campaignsRef);
}

// ============= EVENT OPERATIONS =============

export async function getEvents(): Promise<EcoEvent[]> {
    const eventsRef = ref(firebaseDatabase, 'eco_events');
    const snapshot = await get(eventsRef);
    if (!snapshot.exists()) return [];

    const events: EcoEvent[] = [];
    snapshot.forEach((child) => {
        events.push({ id: child.key!, ...child.val() });
    });
    return events;
}

export async function getEvent(eventId: string): Promise<EcoEvent | null> {
    const eventRef = ref(firebaseDatabase, `eco_events/${eventId}`);
    const snapshot = await get(eventRef);
    return snapshot.exists() ? { id: eventId, ...snapshot.val() } : null;
}

export async function createEvent(event: Omit<EcoEvent, 'id'>): Promise<string> {
    const eventsRef = ref(firebaseDatabase, 'eco_events');
    const newEventRef = push(eventsRef);
    await set(newEventRef, {
        ...event,
        attendees: 0,
        created_at: Date.now(),
    });
    return newEventRef.key!;
}

export async function registerForEvent(eventId: string, userId: string): Promise<void> {
    const registrationRef = ref(firebaseDatabase, `eco_event_registrations/${eventId}/${userId}`);
    await set(registrationRef, {
        status: 'registered',
        registered_at: Date.now(),
        points_earned: 0,
    });

    // Increment attendees count
    const eventRef = ref(firebaseDatabase, `eco_events/${eventId}`);
    const snapshot = await get(eventRef);
    if (snapshot.exists()) {
        const event = snapshot.val();
        await update(eventRef, { attendees: (event.attendees || 0) + 1 });
    }
}

export async function createEmergency(emergency: Omit<Emergency, 'id'>): Promise<string> {
    const emergenciesRef = ref(firebaseDatabase, 'eco_emergencies');
    const newEmergencyRef = push(emergenciesRef);
    await set(newEmergencyRef, {
        ...emergency,
        status: 'pending',
        created_at: Date.now(),
        resolved_at: null,
    });
    return newEmergencyRef.key!;
}

export function subscribeToEvents(callback: (events: EcoEvent[]) => void) {
    const eventsRef = ref(firebaseDatabase, 'eco_events');
    onValue(eventsRef, (snapshot) => {
        if (!snapshot.exists()) {
            callback([]);
            return;
        }
        const events: EcoEvent[] = [];
        snapshot.forEach((child) => {
            events.push({ id: child.key!, ...child.val() });
        });
        callback(events);
    });
    return () => off(eventsRef);
}

// ============= ANIMAL OPERATIONS =============

export async function getAnimals(): Promise<Animal[]> {
    const animalsRef = ref(firebaseDatabase, 'eco_animals');
    const snapshot = await get(animalsRef);
    if (!snapshot.exists()) return [];

    const animals: Animal[] = [];
    snapshot.forEach((child) => {
        animals.push({ id: child.key!, ...child.val() });
    });
    return animals;
}

export async function getAnimal(animalId: string): Promise<Animal | null> {
    const animalRef = ref(firebaseDatabase, `eco_animals/${animalId}`);
    const snapshot = await get(animalRef);
    return snapshot.exists() ? { id: animalId, ...snapshot.val() } : null;
}

export async function createSponsorship(sponsorship: Omit<Sponsorship, 'id'>): Promise<string> {
    const sponsorshipsRef = ref(firebaseDatabase, 'eco_sponsorships');
    const newSponsorshipRef = push(sponsorshipsRef);
    await set(newSponsorshipRef, {
        ...sponsorship,
        status: 'active',
        created_at: Date.now(),
        cancelled_at: null,
    });
    return newSponsorshipRef.key!;
}

export function subscribeToAnimals(callback: (animals: Animal[]) => void) {
    const animalsRef = ref(firebaseDatabase, 'eco_animals');
    onValue(animalsRef, (snapshot) => {
        if (!snapshot.exists()) {
            callback([]);
            return;
        }
        const animals: Animal[] = [];
        snapshot.forEach((child) => {
            animals.push({ id: child.key!, ...child.val() });
        });
        callback(animals);
    });
    return () => off(animalsRef);
}

// ============= TRANSACTION OPERATIONS =============

export async function createTransaction(userId: string, transaction: Omit<Transaction, 'id'>): Promise<string> {
    const transactionsRef = ref(firebaseDatabase, `eco_transactions/${userId}`);
    const newTransactionRef = push(transactionsRef);
    await set(newTransactionRef, {
        ...transaction,
        created_at: Date.now(),
        status: 'completed',
    });
    return newTransactionRef.key!;
}

export async function getTransactions(userId: string, limit: number = 10): Promise<Transaction[]> {
    const transactionsRef = query(
        ref(firebaseDatabase, `eco_transactions/${userId}`),
        orderByChild('created_at'),
        limitToLast(limit)
    );
    const snapshot = await get(transactionsRef);
    if (!snapshot.exists()) return [];

    const transactions: Transaction[] = [];
    snapshot.forEach((child) => {
        transactions.push({ id: child.key!, ...child.val() });
    });
    return transactions.reverse();
}

// ============= NOTIFICATION OPERATIONS =============

export async function getNotifications(userId: string): Promise<Notification[]> {
    const notificationsRef = ref(firebaseDatabase, `eco_notifications/${userId}`);
    const snapshot = await get(notificationsRef);
    if (!snapshot.exists()) return [];

    const notifications: Notification[] = [];
    snapshot.forEach((child) => {
        notifications.push({ id: child.key!, ...child.val() });
    });
    return notifications.sort((a, b) => b.created_at - a.created_at);
}

export async function createNotification(userId: string, notification: Omit<Notification, 'id'>): Promise<void> {
    const notificationsRef = ref(firebaseDatabase, `eco_notifications/${userId}`);
    const newNotificationRef = push(notificationsRef);
    await set(newNotificationRef, {
        ...notification,
        read: false,
        created_at: Date.now(),
    });
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<void> {
    const notificationRef = ref(firebaseDatabase, `eco_notifications/${userId}/${notificationId}`);
    await update(notificationRef, { read: true });
}

export function subscribeToNotifications(userId: string, callback: (notifications: Notification[]) => void) {
    const notificationsRef = ref(firebaseDatabase, `eco_notifications/${userId}`);
    onValue(notificationsRef, (snapshot) => {
        if (!snapshot.exists()) {
            callback([]);
            return;
        }
        const notifications: Notification[] = [];
        snapshot.forEach((child) => {
            notifications.push({ id: child.key!, ...child.val() });
        });
        callback(notifications.sort((a, b) => b.created_at - a.created_at));
    });
    return () => off(notificationsRef);
}

// ============= FEEDBACK OPERATIONS =============

export async function createFeedback(feedback: Omit<AppFeedback, 'id'>): Promise<string> {
    const feedbackRef = ref(firebaseDatabase, 'app_feedback');
    const newFeedbackRef = push(feedbackRef);
    await set(newFeedbackRef, {
        ...feedback,
        timestamp: Date.now(),
    });
    return newFeedbackRef.key!;
}

export async function getAllUsers(): Promise<User[]> {
    const usersRef = ref(firebaseDatabase, 'users');
    const snapshot = await get(usersRef);
    if (!snapshot.exists()) return [];

    const users: User[] = [];
    snapshot.forEach((child) => {
        users.push({ id: child.key!, ...child.val() });
    });
    return users;
}

export async function getAllFeedback(): Promise<AppFeedback[]> {
    const feedbackRef = ref(firebaseDatabase, 'app_feedback');
    const snapshot = await get(feedbackRef);
    if (!snapshot.exists()) return [];

    const feedback: AppFeedback[] = [];
    snapshot.forEach((child) => {
        feedback.push({ id: child.key!, ...child.val() });
    });
    return feedback.sort((a, b) => b.timestamp - a.timestamp);
}
