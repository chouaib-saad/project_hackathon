import { MD3LightTheme } from 'react-native-paper';

export const lightTheme = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: '#075E54', // Deep green
        primaryContainer: '#E8F5F3',
        secondary: '#25D366', // Teal accent
        secondaryContainer: '#E3F8EC',
        background: '#F7F7F7', // Light variant
        surface: '#FFFFFF', // White surfaces
        surfaceVariant: '#F0F2F5',
        error: '#D32F2F',
        onPrimary: '#FFFFFF',
        onSecondary: '#000000',
        onBackground: '#1C1C1E',
        onSurface: '#1C1C1E',
        outline: '#C6C6C8',
        // Custom colors
        success: '#25D366',
        info: '#34B7F1',
        warning: '#FFC107',
        // Message bubbles
        sentBubble: '#DCF8C6',
        receivedBubble: '#FFFFFF',
        // Status
        online: '#25D366',
        offline: '#8696A0',
    },
    roundness: 12,
};
