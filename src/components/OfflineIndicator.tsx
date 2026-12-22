import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="fixed top-[58px] left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full shadow-md border flex items-center gap-2 text-[12px] font-medium"
      style={{
        backgroundColor: 'var(--reader-surface)',
        borderColor: 'var(--reader-border)',
        color: 'var(--reader-rubric)',
      }}
      role="status"
      aria-live="polite"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode · Reading cached prayers</span>
    </div>
  );
}
