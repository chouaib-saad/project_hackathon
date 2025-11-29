// User type definition
export interface User {
    id: string;
    name: string;
    pseudo: string;
    email: string;
    phone: string;
    avatarUrl?: string;
    status?: string;
    lastSeen?: number;
    presence?: 'online' | 'offline';
}

// Message type definition
export interface Message {
    id: string;
    threadId: string;
    senderId: string;
    senderName: string;
    type: 'text' | 'image';
    content: string; // text content or image URL
    timestamp: number;
    status: 'sent' | 'delivered' | 'read';
}

// Thread type definition
export interface Thread {
    id: string;
    participants: string[]; // Array of user IDs
    lastMessage?: Message;
    unreadCount?: number;
    pinned?: boolean;
}

// Typing indicator
export interface TypingIndicator {
    userId: string;
    userName: string;
    isTyping: boolean;
    timestamp: number;
}
