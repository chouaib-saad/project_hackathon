import type { Config } from "tailwindcss";

const config: Config = {
    darkMode: ["class"],
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                // Background
                background: {
                    DEFAULT: "#050505",
                    main: "#050505",
                    card: "#1A2027",
                    secondary: "#0F1419",
                },
                // Text
                text: {
                    primary: "#E2E8F0",
                    secondary: "#94A3B8",
                    muted: "#64748B",
                },
                // Accents
                accent: {
                    navy: "#001F3F",
                    green: "#2ECC71",
                },
                // Impact Colors
                impact: {
                    tree: "#27AE60",
                    animal: "#9B59B6",
                    co2: "#3498DB",
                },
                // Status Colors
                status: {
                    success: "#22C55E",
                    danger: "#EF4444",
                    warning: "#F59E0B",
                    info: "#06B6D4",
                },
                // UI Colors
                border: "#1E293B",
                input: "#1E293B",
                ring: "#2ECC71",
                foreground: "#E2E8F0",
                primary: {
                    DEFAULT: "#2ECC71",
                    foreground: "#050505",
                },
                secondary: {
                    DEFAULT: "#1A2027",
                    foreground: "#E2E8F0",
                },
                destructive: {
                    DEFAULT: "#EF4444",
                    foreground: "#E2E8F0",
                },
                muted: {
                    DEFAULT: "#1E293B",
                    foreground: "#94A3B8",
                },
                popover: {
                    DEFAULT: "#1A2027",
                    foreground: "#E2E8F0",
                },
                card: {
                    DEFAULT: "#1A2027",
                    foreground: "#E2E8F0",
                },
            },
            borderRadius: {
                lg: "16px",
                md: "12px",
                sm: "8px",
            },
            fontFamily: {
                sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
            },
            keyframes: {
                "pulse-glow": {
                    "0%, 100%": { boxShadow: "0 0 20px rgba(46, 204, 113, 0.4)" },
                    "50%": { boxShadow: "0 0 40px rgba(46, 204, 113, 0.8)" },
                },
                shimmer: {
                    "0%": { backgroundPosition: "-200% 0" },
                    "100%": { backgroundPosition: "200% 0" },
                },
            },
            animation: {
                "pulse-glow": "pulse-glow 2s ease-in-out infinite",
                shimmer: "shimmer 2s linear infinite",
            },
            backgroundImage: {
                "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
                "eco-gradient": "linear-gradient(135deg, #001F3F 0%, #2ECC71 100%)",
                "card-gradient": "linear-gradient(180deg, rgba(30, 41, 59, 0.6) 0%, rgba(15, 20, 25, 0.8) 100%)",
            },
        },
    },
    plugins: [],
};

export default config;
