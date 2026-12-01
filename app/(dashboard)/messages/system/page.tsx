'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BulkDispatchCenter } from '@/components/broadcast/BulkDispatchCenter';

function SystemMessagesContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const defaultMode =
    tab === 'asset' || tab === 'assets'
      ? 'asset'
      : tab === 'history'
        ? 'history'
        : 'message';

  return (
    <div className="max-w-7xl mx-auto pb-8">
      <BulkDispatchCenter defaultMode={defaultMode} />
    </div>
  );
}

export default function SystemMessagesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-400 text-xs">Loading Broadcast Center...</div>}>
      <SystemMessagesContent />
    </Suspense>
  );
}
