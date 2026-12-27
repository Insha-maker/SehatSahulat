import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#f5f8f7] px-6 py-20 flex items-center justify-center">
          <div className="max-w-md w-full bg-white border border-[#d6e0de] rounded-xl p-8 text-center">
            <h1 className="text-xl font-semibold text-[#0f2027] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#4b5f66] mb-6 leading-relaxed">
              SehatSahulat encountered an unexpected issue while displaying this view. Reloading the page should restore your session safely.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 rounded-lg bg-[#0f766e] text-white text-sm font-medium hover:bg-[#115e59] transition-colors"
            >
              Reload App
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
