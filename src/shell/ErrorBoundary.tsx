import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onBackHome: () => void;
  gameTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[PocketGames ErrorBoundary]', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="pg-error-fallback" role="alert">
          <div className="pg-error-card">
            <div className="pg-error-icon" aria-hidden="true">
              !
            </div>
            <h2>
              {this.props.gameTitle
                ? `${this.props.gameTitle} crashed`
                : 'Game unavailable'}
            </h2>
            <p className="pg-error-msg">{this.state.errorMessage}</p>
            <div className="pg-error-actions">
              <button
                type="button"
                className="pg-btn pg-btn-primary"
                onClick={this.handleRetry}
              >
                Try Again
              </button>
              <button
                type="button"
                className="pg-btn pg-btn-secondary"
                onClick={this.props.onBackHome}
              >
                Back to Arcade
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
