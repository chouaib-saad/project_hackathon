'use client';

import { useState, useEffect } from 'react';
import { subscribeToAnimals, createSponsorship, updateEcoUser } from '@/lib/services/ecoService';
import { Animal } from '@/types/animal';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency, cn } from '@/lib/utils';
import {
    PawPrint,
    Heart,
    Shield,
    Star,
    Award,
    Loader2,
    X,
    Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';

const statusColors = {
    available: 'bg-status-success/20 text-status-success',
    pending: 'bg-status-warning/20 text-status-warning',
    adopted: 'bg-impact-animal/20 text-impact-animal',
};

const levelIcons = {
    Sponsor: Heart,
    Guardian: Shield,
    Champion: Award,
};

export default function AnimalsPage() {
    const { user, firebaseUser, refreshUser } = useAuth();
    const [animals, setAnimals] = useState<Animal[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null);
    const [sponsoring, setSponsoring] = useState(false);

    useEffect(() => {
        const unsubscribe = subscribeToAnimals((allAnimals) => {
            setAnimals(allAnimals.filter(a => a.status !== 'adopted'));
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleSponsor = async () => {
        if (!firebaseUser || !selectedAnimal || !user?.eco) return;

        if (selectedAnimal.adoption_fee > user.eco.wallet_balance) {
            toast.error('Insufficient wallet balance');
            return;
        }

        setSponsoring(true);
        try {
            // Create sponsorship
            await createSponsorship({
                user_id: firebaseUser.uid,
                animal_id: selectedAnimal.id,
                animal_name: selectedAnimal.name,
                animal_species: selectedAnimal.species,
                monthly_fee: selectedAnimal.adoption_fee,
                impact_metric: selectedAnimal.impact_metric,
                adoption_level: selectedAnimal.adoption_level,
                status: 'active',
                created_at: Date.now(),
                next_charge_date: Date.now() + 30 * 24 * 60 * 60 * 1000,
                cancelled_at: null,
            });

            // Update user stats
            await updateEcoUser(firebaseUser.uid, {
                wallet_balance: user.eco.wallet_balance - selectedAnimal.adoption_fee,
                animals_saved: (user.eco.animals_saved || 0) + 1,
                total_donated: (user.eco.total_donated || 0) + selectedAnimal.adoption_fee,
            });

            await refreshUser();
            setSelectedAnimal(null);
            toast.success(`You're now sponsoring ${selectedAnimal.name}! 🐾`, {
                description: `Your monthly contribution helps protect wildlife.`,
            });
        } catch (error) {
            toast.error('Failed to complete sponsorship');
        } finally {
            setSponsoring(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-text-primary">Animal Adoption</h1>
                <p className="text-text-muted">Sponsor endangered species and protect wildlife</p>
            </div>

            {/* Animals Grid */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent-green" />
                </div>
            ) : animals.length === 0 ? (
                <div className="text-center py-12">
                    <PawPrint className="w-16 h-16 mx-auto text-text-muted/50 mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">No animals available</h3>
                    <p className="text-text-muted">Check back soon for animals to sponsor!</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {animals.map((animal) => {
                        const LevelIcon = levelIcons[animal.adoption_level as keyof typeof levelIcons] || Heart;

                        return (
                            <Card
                                key={animal.id}
                                className="glass-card overflow-hidden group hover:border-impact-animal/50 transition-colors cursor-pointer"
                                onClick={() => setSelectedAnimal(animal)}
                            >
                                {/* Photo */}
                                <div className="aspect-square relative bg-background-secondary">
                                    {animal.images?.[0] ? (
                                        <Image
                                            src={animal.images[0]}
                                            alt={animal.name}
                                            fill
                                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full bg-gradient-to-br from-impact-animal/30 to-impact-animal/10">
                                            <PawPrint className="w-16 h-16 text-impact-animal/50" />
                                        </div>
                                    )}
                                    <div className="absolute top-3 left-3">
                                        <span className={cn('px-2 py-1 text-xs font-medium rounded-full capitalize', statusColors[animal.status])}>
                                            {animal.status}
                                        </span>
                                    </div>
                                    <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-background-card/80 backdrop-blur-sm flex items-center gap-1">
                                        <LevelIcon className="w-3 h-3 text-impact-animal" />
                                        <span className="text-xs font-medium text-text-primary">{animal.adoption_level}</span>
                                    </div>
                                </div>

                                <CardContent className="p-4 space-y-3">
                                    <div>
                                        <h3 className="font-semibold text-text-primary text-lg">{animal.name}</h3>
                                        <p className="text-sm text-text-muted">{animal.species} • {animal.breed}</p>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-xs text-text-muted">Monthly Fee</p>
                                            <p className="text-lg font-bold text-impact-animal">
                                                {formatCurrency(animal.adoption_fee)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-text-muted">Impact</p>
                                            <p className="text-sm font-medium text-text-primary">{animal.impact_metric}</p>
                                        </div>
                                    </div>

                                    <Button className="w-full" variant="outline">
                                        <Heart className="w-4 h-4 mr-2" />
                                        Sponsor
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Sponsor Modal */}
            {selectedAnimal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <Card className="w-full max-w-lg glass-card animate-scale-in">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Sponsor {selectedAnimal.name}</CardTitle>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setSelectedAnimal(null)}
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Animal Image */}
                            <div className="aspect-video relative rounded-lg overflow-hidden bg-background-secondary">
                                {selectedAnimal.images?.[0] ? (
                                    <Image
                                        src={selectedAnimal.images[0]}
                                        alt={selectedAnimal.name}
                                        fill
                                        className="object-cover"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <PawPrint className="w-16 h-16 text-impact-animal/50" />
                                    </div>
                                )}
                            </div>

                            {/* Animal Details */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 rounded-lg bg-background-secondary">
                                    <p className="text-xs text-text-muted">Species</p>
                                    <p className="font-semibold text-text-primary">{selectedAnimal.species}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-background-secondary">
                                    <p className="text-xs text-text-muted">Age</p>
                                    <p className="font-semibold text-text-primary">
                                        {selectedAnimal.age_months < 12
                                            ? `${selectedAnimal.age_months} months`
                                            : `${Math.floor(selectedAnimal.age_months / 12)} years`}
                                    </p>
                                </div>
                            </div>

                            <p className="text-text-muted text-sm">{selectedAnimal.description}</p>

                            <div className="flex items-center justify-between p-4 rounded-lg bg-impact-animal/10 border border-impact-animal/30">
                                <div>
                                    <p className="text-sm text-text-muted">Monthly sponsorship</p>
                                    <p className="text-2xl font-bold text-impact-animal">
                                        {formatCurrency(selectedAnimal.adoption_fee)}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm text-text-muted">Your impact</p>
                                    <p className="font-semibold text-text-primary">{selectedAnimal.impact_metric}</p>
                                </div>
                            </div>

                            <p className="text-xs text-text-muted text-center">
                                Your wallet balance: {formatCurrency(user?.eco?.wallet_balance || 0)}
                            </p>

                            <Button
                                className="w-full"
                                variant="gradient"
                                onClick={handleSponsor}
                                disabled={sponsoring || (selectedAnimal.adoption_fee > (user?.eco?.wallet_balance || 0))}
                            >
                                {sponsoring ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <Heart className="w-4 h-4 mr-2" />
                                        Start Sponsorship
                                    </>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
