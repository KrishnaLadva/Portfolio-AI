import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getFirebaseConsoleQuotaUrl } from '../firebase';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  friendlyMessage: string;
  isQuotaError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      friendlyMessage: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let rawMessage = error?.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(rawMessage) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        rawMessage = parsed.error;
      }
    } catch {
      // Plain error message
    }

    const isQuotaError =
      rawMessage.includes('Quota exceeded') || rawMessage.includes('Free daily');
    const isPermissionError = rawMessage.includes('Missing or insufficient permissions');

    let friendlyMessage =
      'Something interrupted this action. Please refresh the page and try again.';
    if (isQuotaError) {
      friendlyMessage =
        'Firestore free-tier daily quota was exceeded. Quotas reset daily at midnight Pacific.';
    } else if (isPermissionError) {
      friendlyMessage =
        'You do not have permission for this action. Please sign in with a verified Google account.';
    }

    return {
      hasError: true,
      friendlyMessage,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="paper-dots-bg flex min-h-screen items-center justify-center bg-[#fffaf0] p-6 text-[#29212b]">
        <div className="paper-card max-w-md bg-white p-8 text-center">
          <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
            quick pause
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-semibold text-[#29212b]">
            Unable to Complete Request
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#524656]">
            {this.state.friendlyMessage}
          </p>
          {this.state.isQuotaError && (
            <p className="mt-3 text-xs text-[#524656]">
              Upgrade details:{' '}
              <a
                href={getFirebaseConsoleQuotaUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#7e2853] underline"
              >
                Open Firestore Quota Settings
              </a>
            </p>
          )}
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, friendlyMessage: '', isQuotaError: false })}
              className="paper-btn-secondary px-4 py-2 text-xs font-semibold"
            >
              Try Continuing
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="paper-btn-primary px-4 py-2 text-xs font-semibold"
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
