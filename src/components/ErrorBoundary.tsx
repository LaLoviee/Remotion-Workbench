import React from 'react';

interface ErrorBoundaryProps {
  resetKey: string;
  onError: (message: string) => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  errorMessage: string | null;
}

export class PreviewErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { errorMessage: error?.message || String(error) };
  }

  componentDidCatch(error: Error): void {
    this.props.onError(error?.message || String(error));
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.errorMessage !== null) {
      this.setState({ errorMessage: null });
    }
  }

  render(): React.ReactNode {
    if (this.state.errorMessage) {
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 48,
            backgroundColor: '#111317',
            color: '#ECEEF2',
            fontFamily: 'Inter, system-ui, sans-serif',
            textAlign: 'center',
            gap: 16,
          }}
        >
          <div
            style={{
              fontSize: 18,
              fontFamily: 'monospace',
              letterSpacing: '0.14em',
              color: '#EF4444',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              padding: '6px 14px',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
            }}
          >
            RUNTIME ERROR
          </div>
          <div
            style={{
              fontSize: 26,
              lineHeight: 1.4,
              color: '#F87171',
              maxWidth: '85%',
              wordBreak: 'break-word',
            }}
          >
            {this.state.errorMessage}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
