'use client';

import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/ui';

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

/** `const [confirm, confirmDialog] = useConfirm()`: call `confirm({…})`, render `confirmDialog`. */
export function useConfirm(): [(request: ConfirmRequest) => void, ReactNode] {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  return [
    setRequest,
    <ConfirmDialog
      key="confirm"
      open={request !== null}
      onClose={() => setRequest(null)}
      onConfirm={() => request?.onConfirm()}
      title={request?.title ?? ''}
      description={request?.description ?? ''}
      confirmLabel={request?.confirmLabel ?? ''}
    />,
  ];
}
