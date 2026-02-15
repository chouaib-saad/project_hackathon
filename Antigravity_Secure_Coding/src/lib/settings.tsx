import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type AIPersona = "designer" | "engineer" | "researcher" | "custom";
export type ResponseStyle = "concise" | "detailed" | "step-by-step" | "iconic";

export interface UserProfile {
    displayName: string;
    avatarUrl?: string; // For now we can maybe just let them pick a color or initials
    themePreference: "dark" | "light" | "system";
}

export interface AIPreferences {
    persona: AIPersona;
    responseStyle: ResponseStyle[];
    customInstructions: string;
}

interface SettingsContextValue {
    profile: UserProfile;
    updateProfile: (p: Partial<UserProfile>) => void;
    aiPreferences: AIPreferences;
    updateAIPreferences: (p: Partial<AIPreferences>) => void;
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

const defaultProfile: UserProfile = {
    displayName: "User",
    avatarUrl: "",
    themePreference: "dark",
};

const defaultAIPreferences: AIPreferences = {
    persona: "engineer",
    responseStyle: ["detailed"],
    customInstructions: "",
};

const SettingsContext = createContext<SettingsContextValue>({
    profile: defaultProfile,
    updateProfile: () => { },
    aiPreferences: defaultAIPreferences,
    updateAIPreferences: () => { },
    isOpen: false,
    setIsOpen: () => { },
});

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);

    const [profile, setProfile] = useState<UserProfile>(() => {
        const stored = localStorage.getItem("antigravity_profile");
        return stored ? JSON.parse(stored) : defaultProfile;
    });

    const [aiPreferences, setAiPreferences] = useState<AIPreferences>(() => {
        const stored = localStorage.getItem("antigravity_ai_prefs");
        return stored ? JSON.parse(stored) : defaultAIPreferences;
    });

    useEffect(() => {
        localStorage.setItem("antigravity_profile", JSON.stringify(profile));
    }, [profile]);

    useEffect(() => {
        localStorage.setItem("antigravity_ai_prefs", JSON.stringify(aiPreferences));
    }, [aiPreferences]);

    const updateProfile = (p: Partial<UserProfile>) => {
        setProfile(prev => ({ ...prev, ...p }));
    };

    const updateAIPreferences = (p: Partial<AIPreferences>) => {
        setAiPreferences(prev => ({ ...prev, ...p }));
    };

    return (
        <SettingsContext.Provider value={{
            profile, updateProfile,
            aiPreferences, updateAIPreferences,
            isOpen, setIsOpen
        }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}

// Helper to generate system prompt based on preferences
export function getSystemPrompt(prefs: AIPreferences): string {
    let prompt = "";

    // 1. Persona Base
    switch (prefs.persona) {
        case "designer":
            prompt += "You are an expert UI/UX Designer. Prioritize aesthetics, modern design trends, accessibility, and visual polish. Use Tailwind CSS, Framer Motion, and consistent spacing/typography. create beautiful, responsive interfaces.\n";
            break;
        case "engineer":
            prompt += "You are a Senior Software Engineer. Prioritize clean, efficient, maintainable code. Use TypeScript best practices, proper error handling, and modular architecture. Focus on performance and robustness.\n";
            break;
        case "researcher":
            prompt += "You are a Deep Research Assistant. Provide comprehensive, well-researched explanations. Explore edge cases, historical context, and alternative solutions. Be thorough and academic.\n";
            break;
        case "custom":
            // Custom instructions handle the base
            break;
    }

    // 2. Response Style
    if (prefs.responseStyle.includes("concise")) {
        prompt += "Be concise and to the point. Avoid fluff.\n";
    }
    if (prefs.responseStyle.includes("step-by-step")) {
        prompt += "Break down complex logic into clear steps.\n";
    }
    if (prefs.responseStyle.includes("iconic")) {
        prompt += "Use Lucid React icons frequently to enhance visual scanning.\n";
    }

    // 3. Custom Instructions (Override or Append)
    if (prefs.customInstructions.trim()) {
        prompt += `\nAdditional Instructions:\n${prefs.customInstructions}`;
    }

    return prompt;
}
