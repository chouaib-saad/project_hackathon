import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, Lock, UserPlus, LogIn } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useState, lazy, Suspense } from "react";
import { useI18n, LanguageSwitcher } from "@/lib/i18n";

const Antigravity = lazy(() => import("@/components/Antigravity"));

const Auth = () => {
  const { user, loading } = useAuth();
  const { t, dir } = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { toast } = useToast();

  if (loading) {
    return (
      <div className="dark flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        toast({
          title: t("auth.accountCreated"),
          description: t("auth.checkEmail"),
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast({
          title: t("auth.welcomeBack"),
          description: t("auth.signedIn"),
        });
      }
    } catch (error: any) {
      toast({
        title: t("auth.authFailed"),
        description: error.message || "An error occurred during authentication",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="dark flex min-h-screen items-center justify-center bg-background p-4 relative overflow-hidden" dir={dir}>
      {/* Language Switcher - Top Right */}
      <div className="absolute top-4 end-4 z-20">
        <LanguageSwitcher />
      </div>

      {/* Antigravity 3D Particle Background */}
      <div className="absolute inset-0 z-0">
        <Suspense fallback={null}>
          <Antigravity
            count={300}
            magnetRadius={6}
            ringRadius={7}
            waveSpeed={0.4}
            waveAmplitude={1}
            particleSize={1.5}
            lerpSpeed={0.05}
            color="#5227FF"
            autoAnimate
            particleVariance={1}
            rotationSpeed={0}
            depthFactor={1}
            pulseSpeed={3}
            particleShape="capsule"
            fieldStrength={10}
          />
        </Suspense>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md z-10"
      >
        <Card className="glass-strong border-border/30 shadow-2xl backdrop-blur-xl bg-background/70">
          <CardHeader className="text-center space-y-4 pb-2">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl overflow-hidden border border-primary/20 glow-primary"
            >
              <img
                src="/Google_Antigravity_icon.png"
                alt="Antigravity"
                className="h-16 w-16 object-cover"
              />
            </motion.div>
            <div className="space-y-1">
              <CardTitle className="text-2xl font-bold text-gradient bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
                Antigravity
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {isSignUp ? t("auth.createWorkspace") : t("auth.signInContinue")}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t("auth.email")}</Label>
                <div className="relative">
                  <Mail className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="ps-9 bg-background/50 border-input/50 focus:border-primary/50 transition-colors"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <div className="relative">
                  <Lock className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="ps-9 bg-background/50 border-input/50 focus:border-primary/50 transition-colors"
                    required
                    minLength={6}
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-11 font-medium bg-primary hover:bg-primary/90 transition-all duration-300 shadow-lg shadow-primary/20"
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : isSignUp ? (
                  <UserPlus className="me-2 h-4 w-4" />
                ) : (
                  <LogIn className="me-2 h-4 w-4" />
                )}
                {isSignUp ? t("auth.createAccount") : t("auth.signIn")}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 bg-secondary/10 pt-6">
            <div className="text-center text-sm">
              <span className="text-muted-foreground">
                {isSignUp ? t("auth.alreadyHaveAccount") : t("auth.dontHaveAccount")}
              </span>{" "}
              <button
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-primary hover:text-primary/80 font-medium hover:underline transition-all"
              >
                {isSignUp ? t("auth.signIn") : t("auth.signUp")}
              </button>
            </div>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
};

export default Auth;
