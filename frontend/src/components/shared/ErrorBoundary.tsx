import React from 'react';
import { Link } from 'react-router-dom';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    return (
      <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center p-8">
        {/* Dot grid background */}
        <div className="fixed inset-0 dot-grid pointer-events-none" />

        <div className="relative z-10 max-w-lg w-full">
          {/* Logo mark */}
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-[#6C63FF] flex items-center justify-center">
              <span className="text-white text-sm font-bold font-mono">AI</span>
            </div>
            <span className="text-white font-display font-semibold text-lg tracking-tight">
              AutoDev AI
            </span>
          </div>

          <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-2xl p-8 shadow-2xl">
            {/* Icon */}
            <div className="w-14 h-14 rounded-full bg-[#FF4560]/15 border border-[#FF4560]/30 flex items-center justify-center mb-6">
              <svg
                className="w-7 h-7 text-[#FF4560]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </div>

            <h1 className="font-display text-2xl font-semibold text-[#E8E8F0] mb-2">
              Something went wrong
            </h1>
            <p className="text-[#6E6E8A] text-sm mb-6 leading-relaxed">
              An unexpected error occurred in the application. You can try reloading the page or return to the dashboard.
            </p>

            {/* Error detail */}
            {this.state.error && (
              <div className="bg-[#0A0A0F] border border-[#FF4560]/20 rounded-lg p-4 mb-6 overflow-auto max-h-32">
                <p className="font-mono text-xs text-[#FF4560] break-all leading-relaxed">
                  {this.state.error.message}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={this.handleReload}
                className="flex-1 h-10 rounded-lg bg-[#6C63FF] hover:bg-[#5a52e0] text-white text-sm font-medium transition-colors"
              >
                Reload Page
              </button>
              <Link
                to="/dashboard"
                className="flex-1 h-10 rounded-lg border border-[#1E1E3A] hover:bg-white/5 text-[#E8E8F0] text-sm font-medium transition-colors flex items-center justify-center"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
