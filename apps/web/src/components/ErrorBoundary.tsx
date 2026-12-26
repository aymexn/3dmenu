'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { IconAlert, IconReset } from './Icons';

interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Error is intentionally handled in-UI without sending telemetry or backend logs.
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[320px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#151515] p-6 text-center"
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#F5B942]/40 bg-[#202020] text-[#F5B942]">
            <IconAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-white">
            {this.props.title ?? 'Viewer Unavailable'}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-white/70">
            {this.props.description ??
              'An unexpected rendering issue occurred. Try reloading this viewer.'}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-5 inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-[#202020] px-5 text-sm font-medium text-white transition-colors hover:border-[#F5B942] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
          >
            <IconReset className="h-4 w-4" />
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
