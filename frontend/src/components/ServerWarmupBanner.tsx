import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { subscribeNetworkLoading } from '../lib/apiClient';

const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

export function ServerWarmupBanner() {
  const [warmupWaiting, setWarmupWaiting] = useState(false);
  const [apiWaiting, setApiWaiting] = useState(false);
  const [showReady, setShowReady] = useState(false);

  // 1. Pre-warm backend silently on initial app load
  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;
    let readyTimer: number | undefined;

    const slowTimer = window.setTimeout(() => {
      if (!cancelled) setWarmupWaiting(true);
    }, 1200);

    const pingHealth = async () => {
      try {
        const res = await fetch(`${apiBase}/health`, { method: 'GET' });
        if (res.ok) {
          if (slowTimer) window.clearTimeout(slowTimer);
          if (!cancelled) {
            setWarmupWaiting((wasWaiting) => {
              if (wasWaiting) {
                setShowReady(true);
                readyTimer = window.setTimeout(() => {
                  if (!cancelled) setShowReady(false);
                }, 2000);
              }
              return false;
            });
          }
          return;
        }
      } catch {
        // Server is still starting up
      }

      if (!cancelled) {
        setWarmupWaiting(true);
        retryTimer = window.setTimeout(() => {
          void pingHealth();
        }, 4000);
      }
    };

    void pingHealth();

    return () => {
      cancelled = true;
      if (slowTimer) window.clearTimeout(slowTimer);
      if (retryTimer) window.clearTimeout(retryTimer);
      if (readyTimer) window.clearTimeout(readyTimer);
    };
  }, []);

  // 2. Show unified business-standard wait notice if ANY API call anywhere takes > 1.2s
  useEffect(() => {
    let slowApiTimer: number | undefined;
    return subscribeNetworkLoading((activeCount) => {
      if (activeCount > 0) {
        if (!slowApiTimer) {
          slowApiTimer = window.setTimeout(() => {
            setApiWaiting(true);
          }, 1200);
        }
      } else {
        if (slowApiTimer) {
          window.clearTimeout(slowApiTimer);
          slowApiTimer = undefined;
        }
        setApiWaiting(false);
      }
    });
  }, []);

  const isWaiting = warmupWaiting || apiWaiting;
  if (!isWaiting && !showReady) return null;

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:max-w-sm rounded-2xl border border-blue-200 bg-white/95 backdrop-blur-md px-4 py-3 shadow-[0_14px_34px_-10px_rgba(12,43,100,0.28)] flex items-center gap-3 text-[#0C2B64]">
      {isWaiting ? (
        <>
          <div className="w-9 h-9 rounded-full bg-[#EBF3FF] flex items-center justify-center shrink-0">
            <Loader2 className="w-5 h-5 text-[#0B3B8C] animate-spin" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold leading-snug">
              Hệ thống đang kết nối &amp; tải dữ liệu...
            </div>
            <div className="text-[11px] text-[#0C2B64]/75 font-medium leading-snug mt-0.5">
              Vui lòng đợi trong giây lát, dữ liệu đang được đồng bộ an toàn.
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
          </div>
          <div className="text-xs sm:text-sm font-extrabold text-emerald-700">
            Hệ thống đã sẵn sàng!
          </div>
        </>
      )}
    </div>
  );
}
