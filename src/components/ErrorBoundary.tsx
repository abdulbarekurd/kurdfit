import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'هەڵەیەکی چاوەڕواننەکراو ڕوویدا' };
  }

  render() {
    if (this.state.hasError) {
      let isBadini = false;
      try {
        isBadini = localStorage.getItem('zindoofit_dialect') === 'badini';
      } catch {
        isBadini = false;
      }

      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#070A0F] text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-rose-400">
              {isBadini
                ? 'ببورە، ئاریشەیەک د بەرنامەی دا دروست بوو'
                : 'ببورە، کێشەیەک لە بەرنامەکەدا دروست بوو'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {isBadini
                ? 'هیڤییە لاپەڕەی نوو بکەڤە. ئەگەر ئاریشە بەردەوام بوو، پشتڕاست بە ژ پەیوەندییا ئینتەرنێتێ و دەستهەڵاتێن فایەربەیسێ.'
                : 'تکایە لاپەڕەکە نوێ بکەرەوە. ئەگەر کێشەکە بەردەوام بوو، دڵنیابە لە پەیوەندی ئینتەرنێت و مۆڵەتەکانی فایەربەیس.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-bold text-sm hover:bg-lime-300 transition-colors"
            >
              {isBadini ? 'نووکرنا لاپەڕەی' : 'نوێکردنەوەی لاپەڕە'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
