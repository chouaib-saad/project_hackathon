import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from "react";

/* ═══════════════════════════════════════
   Antigravity i18n - Arabic (Tunisia) + English
   ═══════════════════════════════════════ */

export type Locale = "en" | "ar_TN";

interface I18nContextValue {
    locale: Locale;
    setLocale: (l: Locale) => void;
    t: (key: string) => string;
    dir: "ltr" | "rtl";
}

/* ─── Translations ─── */
const translations: Record<Locale, Record<string, string>> = {
    en: {
        // Dashboard
        "dashboard.title": "Security Dashboard",
        "dashboard.subtitle": "Policy enforcement & analytics",
        "dashboard.allProjects": "All Projects",
        "dashboard.exportCsv": "Export CSV",
        "dashboard.riskScore": "Risk Score",
        "dashboard.critical": "Critical",
        "dashboard.high": "High",
        "dashboard.medium": "Medium",
        "dashboard.low": "Low",
        "dashboard.resolved": "Resolved",
        "dashboard.safe": "Safe",
        "dashboard.dangerous": "Dangerous",
        "dashboard.threatMonitor": "Threat Probability Monitor",
        "dashboard.threatMonitorDesc": "Real-time threat level across scanned files",
        "dashboard.noThreatData": "No threat data yet",
        "dashboard.noThreatDataDesc": "Open your project in the IDE and run a security scan",
        "dashboard.threats": "Threats",
        "dashboard.history": "History",
        "dashboard.analytics": "Analytics",
        "dashboard.policies": "Policies",
        "dashboard.audit": "Audit",
        "dashboard.activeThreats": "Active Threats",
        "dashboard.total": "total",
        "dashboard.allClear": "All Clear",
        "dashboard.noActiveThreats": "No active threats detected in this project",
        "dashboard.resolvedThreats": "Resolved Threats",
        "dashboard.noResolvedThreats": "No resolved threats yet",
        "dashboard.fixAndResolve": "Fix findings and mark them as resolved",
        "dashboard.severityDist": "Severity Distribution",
        "dashboard.noFindings": "No findings to display",
        "dashboard.threatCategory": "Threat Category Breakdown",
        "dashboard.noData": "No data",
        "dashboard.threatTimeline": "Threat Level Timeline",
        "dashboard.runScans": "Run scans to generate timeline",
        "dashboard.auditActivity": "Audit Activity",
        "dashboard.policyEngine": "Security Policy Engine",
        "dashboard.active": "active",
        "dashboard.policyInfo": "Policies are enforced in real-time by the Antigravity Security Engine across all projects.",
        "dashboard.auditTrail": "Security Audit Trail",
        "dashboard.entries": "entries",
        "dashboard.noAudit": "No audit entries yet",
        "dashboard.recommendedFix": "Recommended Fix",
        "dashboard.line": "Line",
        "dashboard.analyzing": "Analyzing security posture…",

        // Policies
        "policy.blockCritical": "Block Critical Threats",
        "policy.blockCriticalDesc": "Automatically block agent actions when CRITICAL threats are detected.",
        "policy.noEval": "No eval() Usage",
        "policy.noEvalDesc": "Forbid usage of eval() and Function constructor across all codebases.",
        "policy.secretScan": "Secret Scanning",
        "policy.secretScanDesc": "Real-time scanning for hardcoded API keys, tokens, and credentials.",
        "policy.depAudit": "Dependency Audit",
        "policy.depAuditDesc": "Check for known vulnerabilities in NPM/Yarn packages (Beta).",
        "policy.xssPrev": "XSS Prevention",
        "policy.xssPrevDesc": "Detect and block cross-site scripting patterns in code.",
        "policy.sqlGuard": "SQL Injection Guard",
        "policy.sqlGuardDesc": "Block raw SQL concatenation and enforce parameterized queries.",

        // AI Chat
        "ai.advisor": "AI Security Advisor",
        "ai.poweredBy": "Powered by Gemini",
        "ai.followUp": "Ask a follow-up question…",

        // Auth
        "auth.signIn": "Sign In",
        "auth.signUp": "Sign Up",
        "auth.email": "Email",
        "auth.password": "Password",
        "auth.displayName": "Display Name",
        "auth.welcome": "Welcome to Antigravity",
        "auth.secureIde": "Your AI-Powered Security IDE",
        "auth.createWorkspace": "Create your secure dev workspace",
        "auth.signInContinue": "Sign in to continue building",
        "auth.createAccount": "Create Account",
        "auth.accountCreated": "Account created!",
        "auth.checkEmail": "Please check your email to verify your account.",
        "auth.welcomeBack": "Welcome back!",
        "auth.signedIn": "Successfully signed in.",
        "auth.authFailed": "Authentication failed",
        "auth.alreadyHaveAccount": "Already have an account?",
        "auth.dontHaveAccount": "Don't have an account?",

        // IDE
        "ide.extensions": "Extensions",
        "ide.chat": "Chat",
        "ide.terminal": "Terminal",
        "ide.security": "Security",
        "ide.phishshield": "PhishShield",
        "ide.files": "Files",
        "ide.newFile": "New File",
        "ide.newFolder": "New Folder",
        "ide.noFileOpen": "No file open",
        "ide.explorer": "Explorer",
        "ide.secrets": "Secrets",
        "ide.permissions": "Permissions",
        "ide.sandbox": "Sandbox",

        // Chat
        "chat.thinking": "Thinking…",
        "chat.suggestions.api": "Create a REST API",
        "chat.suggestions.login": "Build a login page",
        "chat.suggestions.dashboard": "Add a dashboard",
        "chat.placeholder": "Describe what to build...",
        "chat.placeholderBlock": "Agent blocked...",

        // TopBar
        "topbar.idle": "Idle",
        "topbar.running": "Running",
        "topbar.paused": "Paused",
        "topbar.blocked": "Blocked",
        "topbar.safe": "Safe",
        "topbar.risk": "Risk",
        "topbar.securityDashboard": "Security Dashboard",
        "topbar.settings": "Settings",
        "topbar.signOut": "Sign Out",

        // General
        "general.back": "Back",
        "general.close": "Close",
        "general.save": "Save",
        "general.cancel": "Cancel",
        "general.delete": "Delete",
        "general.loading": "Loading…",
        "general.language": "Language",
    },

    ar_TN: {
        // Dashboard
        "dashboard.title": "لوحة الأمان",
        "dashboard.subtitle": "تطبيق السياسات والتحليلات",
        "dashboard.allProjects": "كل المشاريع",
        "dashboard.exportCsv": "تصدير CSV",
        "dashboard.riskScore": "مؤشر الخطر",
        "dashboard.critical": "حرج",
        "dashboard.high": "مرتفع",
        "dashboard.medium": "متوسط",
        "dashboard.low": "منخفض",
        "dashboard.resolved": "تم الحل",
        "dashboard.safe": "آمن",
        "dashboard.medium_zone": "متوسط",
        "dashboard.dangerous": "خطير",
        "dashboard.threatMonitor": "مراقبة احتمالية التهديد",
        "dashboard.threatMonitorDesc": "مستوى التهديد في الوقت الحقيقي للملفات الممسوحة",
        "dashboard.noThreatData": "لا توجد بيانات تهديد بعد",
        "dashboard.noThreatDataDesc": "افتح مشروعك في بيئة التطوير وقم بإجراء فحص أمني",
        "dashboard.threats": "التهديدات",
        "dashboard.history": "السجل",
        "dashboard.analytics": "التحليلات",
        "dashboard.policies": "السياسات",
        "dashboard.audit": "المراجعة",
        "dashboard.activeThreats": "التهديدات النشطة",
        "dashboard.total": "المجموع",
        "dashboard.allClear": "كل شيء آمن",
        "dashboard.noActiveThreats": "لم يتم اكتشاف أي تهديدات نشطة في هذا المشروع",
        "dashboard.resolvedThreats": "التهديدات المحلولة",
        "dashboard.noResolvedThreats": "لا توجد تهديدات محلولة بعد",
        "dashboard.fixAndResolve": "أصلح المشاكل وضعها كمحلولة",
        "dashboard.severityDist": "توزيع الخطورة",
        "dashboard.noFindings": "لا توجد نتائج للعرض",
        "dashboard.threatCategory": "تصنيف أنواع التهديدات",
        "dashboard.noData": "لا توجد بيانات",
        "dashboard.threatTimeline": "الجدول الزمني لمستوى التهديد",
        "dashboard.runScans": "قم بإجراء فحص لتوليد الجدول الزمني",
        "dashboard.auditActivity": "نشاط المراجعة",
        "dashboard.policyEngine": "محرك سياسات الأمان",
        "dashboard.active": "نشط",
        "dashboard.policyInfo": "يتم تطبيق السياسات في الوقت الحقيقي بواسطة محرك أمان Antigravity عبر كل المشاريع.",
        "dashboard.auditTrail": "سجل المراجعة الأمنية",
        "dashboard.entries": "سجلات",
        "dashboard.noAudit": "لا توجد سجلات مراجعة بعد",
        "dashboard.recommendedFix": "الإصلاح الموصى به",
        "dashboard.line": "سطر",
        "dashboard.analyzing": "جاري تحليل الوضع الأمني…",

        // Policies
        "policy.blockCritical": "حظر التهديدات الحرجة",
        "policy.blockCriticalDesc": "حظر إجراءات الوكيل تلقائياً عند اكتشاف تهديدات حرجة.",
        "policy.noEval": "منع استخدام eval()",
        "policy.noEvalDesc": "منع استخدام eval() و Function constructor في كل قواعد الكود.",
        "policy.secretScan": "فحص الأسرار",
        "policy.secretScanDesc": "فحص فوري للمفاتيح السرية والرموز وبيانات الاعتماد المشفرة.",
        "policy.depAudit": "فحص التبعيات",
        "policy.depAuditDesc": "التحقق من الثغرات المعروفة في حزم NPM/Yarn (تجريبي).",
        "policy.xssPrev": "منع XSS",
        "policy.xssPrevDesc": "اكتشاف وحظر أنماط البرمجة النصية عبر المواقع في الكود.",
        "policy.sqlGuard": "حماية من حقن SQL",
        "policy.sqlGuardDesc": "حظر ربط SQL الخام وفرض الاستعلامات المعلمة.",

        // AI Chat
        "ai.advisor": "مستشار أمني بالذكاء الاصطناعي",
        "ai.poweredBy": "مدعوم من Gemini",
        "ai.followUp": "اطرح سؤال متابعة…",

        // Auth
        "auth.signIn": "تسجيل الدخول",
        "auth.signUp": "إنشاء حساب",
        "auth.email": "البريد الإلكتروني",
        "auth.password": "كلمة المرور",
        "auth.displayName": "اسم العرض",
        "auth.welcome": "مرحباً بك في Antigravity",
        "auth.secureIde": "بيئة التطوير الآمنة بالذكاء الاصطناعي",
        "auth.createWorkspace": "أنشئ مساحة عملك الآمنة",
        "auth.signInContinue": "سجّل الدخول لمواصلة العمل",
        "auth.createAccount": "إنشاء حساب",
        "auth.accountCreated": "تم إنشاء الحساب!",
        "auth.checkEmail": "يرجى التحقق من بريدك الإلكتروني لتأكيد حسابك.",
        "auth.welcomeBack": "مرحباً بعودتك!",
        "auth.signedIn": "تم تسجيل الدخول بنجاح.",
        "auth.authFailed": "فشل المصادقة",
        "auth.alreadyHaveAccount": "عندك حساب بالكل؟",
        "auth.dontHaveAccount": "ما عندكش حساب؟",

        // IDE
        "ide.extensions": "الإضافات",
        "ide.chat": "المحادثة",
        "ide.terminal": "الطرفية",
        "ide.security": "الأمان",
        "ide.phishshield": "PhishShield",
        "ide.files": "الملفات",
        "ide.newFile": "ملف جديد",
        "ide.newFolder": "مجلد جديد",
        "ide.noFileOpen": "لا يوجد ملف مفتوح",
        "ide.explorer": "المستكشف",
        "ide.secrets": "الأسرار",
        "ide.permissions": "الأذونات",
        "ide.sandbox": "صندوق الرمل",

        // Chat
        "chat.thinking": "يفكر…",
        "chat.suggestions.api": "إنشاء واجهة برمجة تطبيقات REST",
        "chat.suggestions.login": "بناء صفحة تسجيل دخول",
        "chat.suggestions.dashboard": "إضافة لوحة تحكم",
        "chat.placeholder": "صف ما تريد بناءه...",
        "chat.placeholderBlock": "الوكيل محظور...",

        // TopBar
        "topbar.idle": "خامل",
        "topbar.running": "يعمل",
        "topbar.paused": "متوقف",
        "topbar.blocked": "محظور",
        "topbar.safe": "آمن",
        "topbar.risk": "الخطر",
        "topbar.securityDashboard": "لوحة الأمان",
        "topbar.settings": "الإعدادات",
        "topbar.signOut": "تسجيل الخروج",

        // General
        "general.back": "رجوع",
        "general.close": "إغلاق",
        "general.save": "حفظ",
        "general.cancel": "إلغاء",
        "general.delete": "حذف",
        "general.loading": "جاري التحميل…",
        "general.language": "اللغة",
    },
};

const I18nContext = createContext<I18nContextValue>({
    locale: "en",
    setLocale: () => { },
    t: (k) => k,
    dir: "ltr",
});

export function I18nProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<Locale>(() => {
        const stored = localStorage.getItem("antigravity_locale");
        return (stored === "ar_TN" ? "ar_TN" : "en") as Locale;
    });

    const setLocale = useCallback((l: Locale) => {
        setLocaleState(l);
        localStorage.setItem("antigravity_locale", l);
    }, []);

    const t = useCallback((key: string) => {
        return translations[locale]?.[key] ?? translations.en[key] ?? key;
    }, [locale]);

    const dir = locale === "ar_TN" ? "rtl" : "ltr";

    // Apply dir to <html>
    useEffect(() => {
        document.documentElement.dir = dir;
        document.documentElement.lang = locale === "ar_TN" ? "ar" : "en";
    }, [dir, locale]);

    return (
        <I18nContext.Provider value={{ locale, setLocale, t, dir }}>
            {children}
        </I18nContext.Provider>
    );
}

export function useI18n() {
    return useContext(I18nContext);
}

/* ─── Language Switcher Component ─── */
export function LanguageSwitcher({ variant = "default" }: { variant?: "default" | "compact" }) {
    const { locale, setLocale } = useI18n();
    const [open, setOpen] = useState(false);

    const languages = [
        { code: "en" as Locale, name: "English", flag: "/united-states.png" },
        { code: "ar_TN" as Locale, name: "العربية", flag: "/tunisia.png" },
    ];

    const current = languages.find(l => l.code === locale) ?? languages[0];

    return (
        <div className="relative">
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 h-8 px-2.5 rounded-lg border border-border/40 bg-secondary/40 hover:bg-secondary/70 transition-all text-xs"
            >
                <img src={current.flag} alt="" className="h-4 w-4 rounded-sm object-cover" />
                {variant !== "compact" && <span className="text-foreground/80">{current.name}</span>}
                <svg className="h-3 w-3 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div className="absolute top-full right-0 mt-1 z-50 min-w-[140px] rounded-lg border border-border/40 bg-background/95 backdrop-blur-xl shadow-2xl overflow-hidden">
                        {languages.map(lang => (
                            <button
                                key={lang.code}
                                onClick={() => { setLocale(lang.code); setOpen(false); }}
                                className={`flex items-center gap-2.5 w-full px-3 py-2.5 text-xs hover:bg-accent/30 transition-colors ${locale === lang.code ? "bg-primary/10 text-primary" : "text-foreground/80"}`}
                            >
                                <img src={lang.flag} alt="" className="h-4 w-4 rounded-sm object-cover" />
                                <span>{lang.name}</span>
                                {locale === lang.code && <svg className="h-3 w-3 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
