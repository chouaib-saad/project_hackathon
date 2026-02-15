import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error("[ErrorBoundary] Caught:", error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                this.props.fallback || (
                    <div className="flex min-h-screen items-center justify-center bg-[#0d1117] text-white p-8">
                        <div className="max-w-md space-y-4 text-center">
                            <h1 className="text-2xl font-bold text-red-400">Something went wrong</h1>
                            <pre className="text-xs text-left bg-black/50 rounded p-4 overflow-auto max-h-60 text-red-300">
                                {this.state.error?.message}
                                {"\n\n"}
                                {this.state.error?.stack}
                            </pre>
                            <button
                                onClick={() => {
                                    this.setState({ hasError: false, error: null });
                                    window.location.reload();
                                }}
                                className="px-4 py-2 bg-green-600 rounded-lg text-sm font-medium hover:bg-green-700 transition"
                            >
                                Reload App
                            </button>
                        </div>
                    </div>
                )
            );
        }
        return this.props.children;
    }
}
