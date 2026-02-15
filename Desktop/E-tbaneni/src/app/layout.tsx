import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/hooks/useAuth";
import { Toaster } from "sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "EcoTrace - Ecological Circular Economy Dashboard",
    description: "Professional web dashboard for the EcoTrace mobile application with complete feature parity and enhanced admin capabilities",
    keywords: ["eco", "recycling", "sustainability", "circular economy", "environment"],
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="dark">
            <body className={inter.className}>
                <AuthProvider>
                    {children}
                    <Toaster
                        position="top-right"
                        richColors
                        expand
                        theme="dark"
                    />
                </AuthProvider>
            </body>
        </html>
    );
}
