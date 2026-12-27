import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090A0D] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-zinc-800 bg-[#111318] p-8 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Terjadi kendala tampilan</h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {this.state.message || 'Silakan muat ulang halaman untuk melanjutkan.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#D9A436] text-[#090A0D] font-semibold text-sm hover:bg-[#f0c35a] transition-colors cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
