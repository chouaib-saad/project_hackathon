import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Text } from 'react-native';
import { Appbar, useTheme } from 'react-native-paper';

import { spacing } from '../theme';

export function SplashScreen() {
    const theme = useTheme();
    // const lottieRef = useRef<LottieView>(null);
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
        // lottieRef.current?.play();

        // Fade in and scale animation
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: false,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 50,
                friction: 7,
                useNativeDriver: false,
            }),
        ]).start();
    }, []);

    return (
        <Animated.View
            style={[
                styles.container,
                { backgroundColor: theme.colors.primary },
                { opacity: fadeAnim }
            ]}
        >
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' }}>Loading...</Text>
            </Animated.View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    animation: {
        width: 300,
        height: 300,
    },
});
