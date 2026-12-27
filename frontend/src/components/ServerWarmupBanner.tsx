import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

export function ServerWarmupBanner() {
  const [status, setStatus] = useState<'idle' | 'waking' | 'ready'>('idle');

  useEffect(() => {
    let cancelled = false;
    let hideTimer: number | undefined;
    let retryTimer: number | undefined;

    const slowNoticeTimer = window.setTimeout(() => {
      if (!cancelled) {
        setStatus((prev) => (prev === 'idle' ? 'waking' : prev));
      }
    }, 1500);

    const pingHealth = async () => {
      try {
        const res = await fetch(`${apiBase}/health`, { method: 'GET' });
        if (res.ok) {
          window.clearTimeout(slowNoticeTimer);
          if (!cancelled) {
            setStatus((prev) => {
              if (prev === 'waking') {
                hideTimer = window.setTimeout(() => {
                  if (!cancelled) setStatus('idle');
                }, 2200);
                return 'ready';
              }
              return 'idle';
            });
          }
          return;
        }
      } catch {
        // Render server is still waking up
      }

      if (!cancelled) {
        setStatus('waking');
        retryTimer = window.setTimeout(() => {
          void pingHealth();
        }, 4000);
      }
    };

    void pingHealth();

    return () => {
      cancelled = true;
      window.clearTimeout(slowNoticeTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, []);

  if (status === 'idle') return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-xs rounded-2xl border px-4 py-2.5 shadow-lg text-xs font-bold flex items-center gap-2.5 bg-white/95 backdrop-blur-sm border-blue-200 text-[#0C2B64]">
      {status === 'waking' ? (
        <>
          <Loader2 className="w-4 h-4 text-[#EA580C] animate-spin shrink-0" />
          <span>Đang đánh thức máy chủ Render (khoảng 30–50 giây)...</span>
        </>
      ) : (
        <>
          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span>Máy chủ đã sẵn sàng!</span>
        </>
      )}
    </div>
  );
}
