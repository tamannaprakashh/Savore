import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep silent in production UI while ensuring fallback stays readable
    void error;
    void info;
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen w-full flex flex-col items-center justify-center bg-[#0B0908] text-[#F7F2E8] px-6 text-center"
        >
          <div className="max-w-md w-full border border-[#D6B270]/35 bg-[#16120F]/90 p-10 space-y-6">
            <p className="font-display text-2xl tracking-[0.26em] text-[#D6B270]">
              SAVORÈ
            </p>
            <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#D6B270]/70 to-transparent" />
            <h1 className="font-heading italic text-2xl text-[#F3E2BE]">
              We encountered an unexpected interruption
            </h1>
            <p className="font-body text-[15px] text-[#BFB5A4] leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-7 py-3 border border-[#D6B270]/60 text-[#F3E2BE] font-label text-[10px] tracking-[0.22em] hover:bg-[#D6B270] hover:text-[#0B0908] transition-colors duration-300 cursor-pointer"
            >
              Reload Savoré
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
