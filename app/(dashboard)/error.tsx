'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard runtime error:', error);
    // Auto-recover once if a deployment swapped Next.js static chunks while tab was open
    const msg = String(error?.message || '');
    const isChunkError =
      error?.name === 'ChunkLoadError' ||
      msg.includes('Loading chunk') ||
      msg.includes('Failed to fetch dynamically imported module');

    if (isChunkError && typeof window !== 'undefined') {
      const key = 'yaro_admin_chunk_reload';
      const last = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 text-center space-y-4 shadow-2xl">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <AlertTriangle size={24} />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-white">Something went wrong on this page</h2>
          <p className="text-xs text-slate-400 break-words">
            {error?.message || 'An unexpected client-side error occurred.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => reset()}
            className="border-slate-700 text-slate-200 gap-1.5 text-xs"
          >
            <RefreshCw size={13} />
            Try Again
          </Button>
          <Button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white gap-1.5 text-xs font-bold"
          >
            <RefreshCw size={13} />
            Hard Reload
          </Button>
        </div>
      </div>
    </div>
  );
}
