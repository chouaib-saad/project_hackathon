'use client';

import { useState, useEffect } from 'react';
import { subscribeToEvents, registerForEvent, createEmergency, createEvent } from '@/lib/services/ecoService';
import { EcoEvent, EventCategory } from '@/types/event';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatCurrency, cn } from '@/lib/utils';
import {
    Calendar,
    MapPin,
    Users,
    Award,
    AlertTriangle,
    Loader2,
    X,
    Trash2,
    TreePine,
    GraduationCap,
    Leaf,
    Siren,
    Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';

const categoryIcons: Record<EventCategory, React.ElementType> = {
    CLEANUP: Trash2,
    PLANTING: TreePine,
    EDUCATION: GraduationCap,
    CONSERVATION: Leaf,
};

const categoryColors: Record<EventCategory, string> = {
    CLEANUP: 'bg-impact-co2/20 text-impact-co2',
    PLANTING: 'bg-impact-tree/20 text-impact-tree',
    EDUCATION: 'bg-status-warning/20 text-status-warning',
    CONSERVATION: 'bg-accent-green/20 text-accent-green',
};

export default function EventsPage() {
    const { firebaseUser } = useAuth();
    const [events, setEvents] = useState<EcoEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [showEmergencyModal, setShowEmergencyModal] = useState(false);
    const [registering, setRegistering] = useState<string | null>(null);

    useEffect(() => {
        const unsubscribe = subscribeToEvents((allEvents) => {
            // Sort: emergencies first, then by date
            const sorted = allEvents
                .filter(e => e.status === 'active')
                .sort((a, b) => {
                    if (a.is_emergency && !b.is_emergency) return -1;
                    if (!a.is_emergency && b.is_emergency) return 1;
                    return (a.event_date || 0) - (b.event_date || 0);
                });
            setEvents(sorted);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleRegister = async (eventId: string) => {
        if (!firebaseUser) return;

        setRegistering(eventId);
        try {
            await registerForEvent(eventId, firebaseUser.uid);
            toast.success('Successfully registered!', {
                description: 'You\'ll receive notifications about this event.',
            });
        } catch (error) {
            toast.error('Failed to register for event');
        } finally {
            setRegistering(null);
        }
    };

    const formatEventDate = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Events & Volunteering</h1>
                    <p className="text-text-muted">Join community environmental actions</p>
                </div>
                <Button
                    onClick={() => setShowEmergencyModal(true)}
                    variant="destructive"
                    className="bg-status-danger hover:bg-status-danger/90"
                >
                    <Siren className="w-4 h-4 mr-2" />
                    Report Emergency
                </Button>
            </div>

            {/* Category Filters */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {Object.entries(categoryIcons).map(([category, Icon]) => (
                    <Button
                        key={category}
                        variant="outline"
                        size="sm"
                        className="whitespace-nowrap"
                    >
                        <Icon className="w-4 h-4 mr-1" />
                        {category}
                    </Button>
                ))}
            </div>

            {/* Events List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
                </div>
            ) : events.length === 0 ? (
                <div className="text-center py-12">
                    <Calendar className="w-16 h-16 mx-auto text-text-muted/50 mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">No events scheduled</h3>
                    <p className="text-text-muted">Check back soon for upcoming events!</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {events.map((event) => {
                        const Icon = categoryIcons[event.category];
                        const isEmergency = event.is_emergency && event.severity_level >= 8;

                        return (
                            <Card
                                key={event.id}
                                className={cn(
                                    'glass-card overflow-hidden',
                                    isEmergency && 'border-status-danger/50 animate-pulse-glow'
                                )}
                            >
                                {/* Cover Image */}
                                <div className="aspect-video relative bg-background-secondary">
                                    {event.image_url ? (
                                        <Image
                                            src={event.image_url}
                                            alt={event.title}
                                            fill
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full bg-gradient-to-br from-accent-navy to-accent-green">
                                            <Icon className="w-16 h-16 text-white/50" />
                                        </div>
                                    )}
                                    <div className="absolute top-3 left-3 flex gap-2">
                                        <span className={cn('px-2 py-1 text-xs font-medium rounded-full', categoryColors[event.category])}>
                                            <Icon className="w-3 h-3 inline mr-1" />
                                            {event.category}
                                        </span>
                                        {isEmergency && (
                                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-status-danger/90 text-white flex items-center gap-1">
                                                <AlertTriangle className="w-3 h-3" />
                                                EMERGENCY
                                            </span>
                                        )}
                                    </div>
                                    {event.reward_amount > 0 && (
                                        <div className="absolute top-3 right-3 px-2 py-1 text-xs font-bold rounded-full bg-accent-green text-white flex items-center gap-1">
                                            <Award className="w-3 h-3" />
                                            {formatCurrency(event.reward_amount)}
                                        </div>
                                    )}
                                </div>

                                <CardContent className="p-4 space-y-4">
                                    <div>
                                        <h3 className="font-semibold text-text-primary text-lg line-clamp-1">
                                            {event.title}
                                        </h3>
                                        <p className="text-sm text-text-muted line-clamp-2 mt-1">
                                            {event.description}
                                        </p>
                                    </div>

                                    {/* Event Details */}
                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-center gap-2 text-text-muted">
                                            <Clock className="w-4 h-4" />
                                            <span>{event.event_date ? formatEventDate(event.event_date) : 'TBD'}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-text-muted">
                                            <MapPin className="w-4 h-4" />
                                            <span className="truncate">{event.location || 'Location TBD'}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-text-muted">
                                            <Users className="w-4 h-4" />
                                            <span>
                                                {event.attendees || 0}
                                                {event.max_attendees ? ` / ${event.max_attendees}` : ''} registered
                                            </span>
                                        </div>
                                    </div>

                                    {/* Register Button */}
                                    <Button
                                        className="w-full"
                                        variant={isEmergency ? 'destructive' : 'gradient'}
                                        onClick={() => handleRegister(event.id)}
                                        disabled={registering === event.id}
                                    >
                                        {registering === event.id ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                Registering...
                                            </>
                                        ) : (
                                            <>
                                                {isEmergency ? 'Respond Now' : 'Register'}
                                            </>
                                        )}
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Emergency Report Modal */}
            {showEmergencyModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <Card className="w-full max-w-md glass-card animate-scale-in border-status-danger/30">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2 text-status-danger">
                                <Siren className="w-5 h-5" />
                                Report Emergency
                            </CardTitle>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowEmergencyModal(false)}
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="text-center py-8">
                            <AlertTriangle className="w-12 h-12 mx-auto text-status-danger/50 mb-4" />
                            <p className="text-text-muted mb-4">
                                Emergency reporting feature coming soon!
                            </p>
                            <p className="text-sm text-text-muted">
                                Report pollution, illegal dumping, or wildlife threats.
                            </p>
                            <Button
                                variant="outline"
                                className="mt-4"
                                onClick={() => setShowEmergencyModal(false)}
                            >
                                Close
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
