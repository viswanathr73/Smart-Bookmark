'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function AuthErrorContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error') || 'Something went wrong during sign in.';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4">

      {/* Ambient blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-red-500 rounded-full filter blur-3xl opacity-10 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-orange-500 rounded-full filter blur-3xl opacity-10 animate-pulse" />
      </div>

      <div className="relative w-full max-w-md z-10">

        {/* Glowing border */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl blur opacity-40" />

        <div className="relative bg-slate-900/90 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-white/10 text-center">

          {/* Error Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/30">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-white mb-2">Authentication Failed</h1>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            We couldn't sign you in. This can happen if you cancelled the sign-in or if there was a temporary issue.
          </p>

          {/* Error detail box */}
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-8">
            <p className="text-red-400 text-xs font-mono break-all">{error}</p>
          </div>

          {/* What to do */}
          <div className="space-y-2 mb-8 text-left">
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">What you can try:</p>
            {[
              'Make sure you allow popups for this site',
              'Try signing in again with Google',
              'Check your internet connection',
              'Clear your browser cookies and retry',
            ].map((tip, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-slate-300">
                <span className="text-purple-400 mt-0.5">•</span>
                <span>{tip}</span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <Link
              href="/login"
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try Again
            </Link>
            <Link
              href="/"
              className="w-full flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-white border border-white/10 hover:border-white/30 py-3 px-6 rounded-xl transition-all"
            >
              Back to Home
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense>
      <AuthErrorContent />
    </Suspense>
  );
}
