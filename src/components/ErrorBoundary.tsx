import React from "react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState = { hasError: false, errorMessage: "" };
  declare setState: (state: Partial<ErrorBoundaryState>) => void;

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("[ErrorBoundary] Uncaught UI error:", error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-[#050508] text-amber-100 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl border border-amber-400/40 bg-[#120f1c] p-6 text-center shadow-2xl space-y-4">
            <h1 className="text-xl font-serif font-bold text-amber-300">
              Zoya needs a quick refresh
            </h1>
            <p className="text-sm text-amber-100/80">
              Something unexpected went wrong. Click the button below to restart the app.
            </p>
            {this.state.errorMessage && (
              <p className="text-xs font-mono text-rose-300/90 bg-black/40 border border-rose-500/30 rounded-xl p-3 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-serif font-bold text-sm hover:brightness-110 transition cursor-pointer"
            >
              Restart App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
