export { darkTheme } from './dark';
export { lightTheme } from './light';

// Typography constants
export const typography = {
    title: {
        fontSize: 20,
        fontWeight: '600' as const,
    },
    subtitle: {
        fontSize: 16,
        fontWeight: '500' as const,
    },
    body: {
        fontSize: 15,
        fontWeight: '400' as const,
    },
    caption: {
        fontSize: 13,
        fontWeight: '400' as const,
    },
    timestamp: {
        fontSize: 12,
        fontWeight: '400' as const,
    },
};

// Spacing constants (8px baseline grid)
export const spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
};

// Touch target minimum
export const TOUCH_TARGET = 44;
