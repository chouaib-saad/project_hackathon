'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { createMarketplaceItem } from '@/lib/services/ecoService';
import { uploadImage } from '@/lib/services/uploadService';
import { classifyElectronics, classifyPlastics } from '@/lib/services/mlClassifier';
import { ClassificationResult, ItemCategory } from '@/types/item';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { formatCurrency, cn } from '@/lib/utils';
import {
    Upload,
    Smartphone,
    Package,
    Camera,
    Loader2,
    Check,
    AlertCircle,
    Sparkles,
    ArrowRight,
    Image as ImageIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useDropzone } from 'react-dropzone';
import Image from 'next/image';

const categories: { value: 'Electronics' | 'Plastics'; label: string; icon: React.ElementType; color: string }[] = [
    { value: 'Electronics', label: 'Electronics', icon: Smartphone, color: 'bg-impact-co2/20 text-impact-co2 border-impact-co2/30' },
    { value: 'Plastics', label: 'Plastics', icon: Package, color: 'bg-impact-tree/20 text-impact-tree border-impact-tree/30' },
];

export default function IdentifyPage() {
    const { firebaseUser } = useAuth();
    const router = useRouter();
    const [selectedCategory, setSelectedCategory] = useState<'Electronics' | 'Plastics' | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<ClassificationResult | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
            setResult(null);
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        maxFiles: 1,
        maxSize: 10 * 1024 * 1024, // 10MB
    });

    const handleAnalyze = async () => {
        if (!imageFile || !selectedCategory) return;

        setAnalyzing(true);
        try {
            // Get image dimensions
            const img = document.createElement('img');
            img.src = imagePreview!;
            await new Promise((resolve) => { img.onload = resolve; });

            const width = img.naturalWidth;
            const height = img.naturalHeight;

            let classification: ClassificationResult;
            if (selectedCategory === 'Electronics') {
                classification = classifyElectronics(width, height, imageFile.name);
            } else {
                classification = classifyPlastics(width, height);
            }

            setResult(classification);
            toast.success('Analysis complete!');
        } catch (error) {
            toast.error('Failed to analyze image');
        } finally {
            setAnalyzing(false);
        }
    };

    const handleSubmit = async () => {
        if (!firebaseUser || !imageFile || !result || !selectedCategory) return;

        setSubmitting(true);
        try {
            // Upload image to Supabase
            const imageUrl = await uploadImage(imageFile, 'recycling-images', 'scanned');

            // Create marketplace item
            await createMarketplaceItem({
                seller_id: firebaseUser.uid,
                category: selectedCategory as ItemCategory,
                sub_type: result.subType,
                condition: result.condition,
                estimated_value: result.estimatedValue,
                confidence: result.confidence,
                description: '',
                image_url: imageUrl,
                status: 'SCANNED',
                created_at: Date.now(),
                updated_at: Date.now(),
                views: 0,
            });

            toast.success('Item submitted for review!', {
                description: 'A factory will be in touch soon.',
            });
            router.push('/marketplace');
        } catch (error) {
            toast.error('Failed to submit item');
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setImageFile(null);
        setImagePreview(null);
        setResult(null);
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-text-primary">Identify & Recycle</h1>
                <p className="text-text-muted">Scan your items and get instant valuation</p>
            </div>

            {/* Step 1: Select Category */}
            <Card className="glass-card">
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-accent-green text-background flex items-center justify-center text-sm font-bold">1</span>
                        Select Category
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                        {categories.map((cat) => {
                            const Icon = cat.icon;
                            return (
                                <button
                                    key={cat.value}
                                    onClick={() => setSelectedCategory(cat.value)}
                                    className={cn(
                                        'p-4 rounded-xl border-2 transition-all',
                                        selectedCategory === cat.value
                                            ? cat.color + ' border-current'
                                            : 'border-border hover:border-accent-green/50 bg-background-secondary'
                                    )}
                                >
                                    <Icon className="w-8 h-8 mx-auto mb-2" />
                                    <p className="font-medium">{cat.label}</p>
                                </button>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Step 2: Upload Image */}
            {selectedCategory && (
                <Card className="glass-card animate-fade-in">
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-accent-green text-background flex items-center justify-center text-sm font-bold">2</span>
                            Upload Image
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {!imagePreview ? (
                            <div
                                {...getRootProps()}
                                className={cn(
                                    'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
                                    isDragActive
                                        ? 'border-accent-green bg-accent-green/10'
                                        : 'border-border hover:border-accent-green/50'
                                )}
                            >
                                <input {...getInputProps()} />
                                <Upload className="w-12 h-12 mx-auto text-text-muted mb-4" />
                                <p className="text-text-primary font-medium mb-2">
                                    {isDragActive ? 'Drop your image here' : 'Drag & drop or click to upload'}
                                </p>
                                <p className="text-sm text-text-muted">
                                    Supports JPG, PNG, WEBP up to 10MB
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="relative aspect-video rounded-xl overflow-hidden bg-background-secondary">
                                    <Image
                                        src={imagePreview}
                                        alt="Preview"
                                        fill
                                        className="object-contain"
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={resetForm}
                                        className="flex-1"
                                    >
                                        Change Image
                                    </Button>
                                    {!result && (
                                        <Button
                                            onClick={handleAnalyze}
                                            disabled={analyzing}
                                            variant="gradient"
                                            className="flex-1"
                                        >
                                            {analyzing ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                    Analyzing...
                                                </>
                                            ) : (
                                                <>
                                                    <Sparkles className="w-4 h-4 mr-2" />
                                                    Analyze
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* Step 3: Results */}
            {result && (
                <Card className="glass-card border-accent-green/30 animate-fade-in">
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-accent-green text-background flex items-center justify-center text-sm font-bold">3</span>
                            Analysis Results
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Classification */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 rounded-lg bg-background-secondary">
                                <p className="text-sm text-text-muted">Identified As</p>
                                <p className="text-xl font-bold text-text-primary">{result.subType}</p>
                            </div>
                            <div className="p-4 rounded-lg bg-background-secondary">
                                <p className="text-sm text-text-muted">Condition</p>
                                <p className={cn(
                                    'text-xl font-bold',
                                    result.condition === 'EXCELLENT' && 'text-status-success',
                                    result.condition === 'GOOD' && 'text-accent-green',
                                    result.condition === 'FAIR' && 'text-status-warning',
                                    result.condition === 'POOR' && 'text-status-danger'
                                )}>
                                    {result.condition}
                                </p>
                            </div>
                        </div>

                        {/* Confidence */}
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-text-muted">AI Confidence</span>
                                <span className="font-medium text-text-primary">{Math.round(result.confidence * 100)}%</span>
                            </div>
                            <Progress value={result.confidence * 100} />
                        </div>

                        {/* Value */}
                        <div className="p-4 rounded-lg bg-gradient-to-r from-accent-navy/30 to-accent-green/30 border border-accent-green/30">
                            <p className="text-sm text-text-muted">Estimated Value</p>
                            <p className="text-3xl font-bold text-accent-green">
                                {formatCurrency(result.estimatedValue)}
                            </p>
                        </div>

                        {/* Tips */}
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-text-primary">Recycling Tips</p>
                            <ul className="space-y-1">
                                {result.tips.map((tip, index) => (
                                    <li key={index} className="flex items-start gap-2 text-sm text-text-muted">
                                        <Check className="w-4 h-4 text-accent-green flex-shrink-0 mt-0.5" />
                                        {tip}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Submit Button */}
                        <Button
                            onClick={handleSubmit}
                            disabled={submitting}
                            variant="gradient"
                            className="w-full"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    Submit for Factory Bids
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
