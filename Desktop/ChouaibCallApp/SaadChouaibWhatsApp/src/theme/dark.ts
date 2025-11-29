import { MD3DarkTheme } from 'react-native-paper';

export const darkTheme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: '#075E54', // Deep green
        primaryContainer: '#0A7E6F',
        secondary: '#25D366', // Teal accent
        secondaryContainer: '#1EAB52',
        background: '#0B141A', // Dark gray background
        surface: '#131A22', // Card gray for bubbles and tiles
        surfaceVariant: '#1F2933',
        error: '#D32F2F',
        onPrimary: '#FFFFFF',
        onSecondary: '#FFFFFF',
        onBackground: '#E1E3E6',
        onSurface: '#E1E3E6',
        outline: '#3D4852',
        // Custom colors
        success: '#25D366',
        info: '#34B7F1',
        warning: '#FFC107',
        // Message bubbles
        sentBubble: '#056162',
        receivedBubble: '#1F2933',
        // Status
        online: '#25D366',
        offline: '#8696A0',
    },
    roundness: 12,
};
