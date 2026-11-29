import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Last line of defence: a render crash anywhere in the studio used to leave a
 * blank white page. Show the message, keep the details copyable, and offer a
 * reload so work stored in IndexedDB is never reached through a broken tree.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ReelDeck UI crashed', error, info.componentStack);
  }

  private reload = () => {
    window.location.reload();
  };

  private reset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div
        role="alert"
        className="flex min-h-screen items-center justify-center bg-[#0b0d10] p-6 text-slate-100"
      >
        <div className="w-full max-w-xl rounded-2xl border border-red-500/40 bg-[#14181d] p-6 shadow-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-400">ReelDeck recovered</p>
          <h1 className="mt-2 text-xl font-semibold">Something in the studio crashed</h1>
          <p className="mt-2 text-sm text-slate-400">
            Your saved artwork and templates live in this browser&apos;s storage, so reloading is safe.
            If it keeps happening, copy the details below.
          </p>
          <details className="mt-4 rounded-lg border border-white/10 bg-black/30 p-3 text-xs text-slate-400">
            <summary className="cursor-pointer text-slate-300">Error details</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words">
              {error.name}: {error.message}
              {error.stack ? `\n\n${error.stack}` : ''}
            </pre>
          </details>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.reset}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={this.reload}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400"
            >
              Reload studio
            </button>
          </div>
        </div>
      </div>
    );
  }
}
