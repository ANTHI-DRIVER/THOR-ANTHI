import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: '',
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.setState({
      error,
      componentStack: info.componentStack || '',
    });
    console.error('[ANTHI Thor ErrorBoundary]', error, info);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null, componentStack: '' });
  };

  handleResetLocalAndReload = (): void => {
    try {
      localStorage.removeItem('anthi_thor_mini_abastos_v1');
      localStorage.removeItem('anthi_thor_neighbor_pref_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const message = this.state.error
      ? `${this.state.error.name}: ${this.state.error.message}`
      : 'Error desconocido al renderizar la aplicación.';
    const stack = this.state.error?.stack || this.state.componentStack;

    return (
      <div
        role="alert"
        className="min-h-screen bg-[#F4F7F4] text-slate-900 flex items-center justify-center p-4"
      >
        <div className="w-full max-w-xl rounded-2xl bg-white border border-red-200 p-6 shadow-sm space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-red-700">ANTHI Thor · Diagnóstico de error</p>
            <h1 className="text-xl font-extrabold text-[#14532D]">
              Ocurrió un problema al cargar la pantalla
            </h1>
            <p className="text-sm text-slate-600">
              En lugar de mostrar una pantalla blanca, aquí tienes el detalle exacto del error:
            </p>
          </div>

          <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs font-mono text-red-900 break-words whitespace-pre-wrap">
            {message}
          </div>

          {stack && (
            <details className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
              <summary className="cursor-pointer font-bold text-slate-700">
                Ver detalle técnico (stack)
              </summary>
              <pre className="mt-2 max-h-48 overflow-auto text-[11px] text-slate-700 whitespace-pre-wrap break-words">
                {stack}
                {this.state.componentStack ? `\n\nComponent Stack:${this.state.componentStack}` : ''}
              </pre>
            </details>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#14532D] hover:bg-green-900 text-white text-sm font-bold"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={this.handleResetLocalAndReload}
              className="flex-1 min-h-[46px] px-4 rounded-xl border border-red-300 bg-white hover:bg-red-50 text-red-700 text-sm font-bold"
            >
              Limpiar datos locales y recargar
            </button>
          </div>
        </div>
      </div>
    );
  }
}
