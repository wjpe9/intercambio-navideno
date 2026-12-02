import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocurrió un error inesperado.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6F0] text-[#1E241E] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6DDD0] rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#163A2B] mb-3">
              Algo salió mal
            </h1>
            <p className="text-sm text-[#5C635A] leading-relaxed mb-6">
              No pudimos completar esta acción. Puedes intentar recargar la vista o volver al inicio.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                if (this.props.onReset) {
                  this.props.onReset();
                } else {
                  window.location.href = '/';
                }
              }}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#A62626] hover:bg-[#8C1E1E] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
