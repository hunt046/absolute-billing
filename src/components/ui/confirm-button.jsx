'use client';

import { useEffect, useState } from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

export function ConfirmDeleteButton({
  onConfirm,
  label = 'Delete',
  confirmLabel = 'Confirm?',
  size = 'sm',
  className
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <Button
      size={size}
      variant={armed ? 'destructive' : 'ghost'}
      className={cn(
        armed
          ? 'border-red-500 bg-red-600 text-white hover:bg-red-700'
          : 'text-muted-foreground hover:bg-red-500/10 hover:text-red-500',
        className
      )}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        onConfirm?.();
      }}
    >
      {armed ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : <Trash2 className="h-3.5 w-3.5 shrink-0" />}
      {label && <span className="truncate">{armed ? confirmLabel : label}</span>}
    </Button>
  );
}
