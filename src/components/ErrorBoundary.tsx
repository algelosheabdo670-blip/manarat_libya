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
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع في التطبيق.',
    };
  }

  override componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#05261e] text-[#f8f5ec] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#072e24] border border-[#d4af37]/45 rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#fae29c]">تنبيه في تشغيل النظام</h2>
            <p className="text-sm text-[#cde2d9] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-bold rounded-xl gold-gradient-bg text-[#05261e]"
            >
              إعادة تحميل التطبيق
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
