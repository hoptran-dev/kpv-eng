import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallCardProps {
  compact?: boolean;
}

export function PWAInstallCard({ compact = false }: PWAInstallCardProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Automatically hide once running as an installed standalone app
  if (isInstalled) return null;

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowIOSGuide(true);
  };

  const buttonLabel = isInstallable
    ? 'Install App · Cài đặt ứng dụng'
    : isIOS
      ? 'Install on iPhone · Cài trên iPhone'
      : 'Install on Phone / iPhone';

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => void handleAction()}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-85 transition-opacity"
          style={{
            backgroundColor: 'var(--reader-surface)',
            borderColor: 'var(--reader-border)',
            color: 'var(--reader-text)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--reader-rubric)' }} />
            <span className="text-[13.5px] font-medium truncate">{buttonLabel}</span>
          </div>
          <Download className="w-4 h-4 shrink-0" style={{ color: 'var(--reader-rubric)' }} />
        </button>
      ) : (
        <div
          className="p-4 rounded-2xl border space-y-3"
          style={{
            backgroundColor: 'var(--reader-surface)',
            borderColor: 'var(--reader-border)',
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--reader-rubric)', color: '#FFFFFF' }}
            >
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <p className="text-[15px] font-semibold" style={{ fontFamily: 'var(--reader-font-en)' }}>
                Install on iPhone &amp; Phone
              </p>
              <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--reader-secondary)' }}>
                Thêm Horae ra Màn hình chính iPhone / Android để cầu nguyện toàn màn hình như ứng dụng thật và đọc ngoại tuyến.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleAction()}
            className="w-full min-h-[44px] px-4 rounded-xl flex items-center justify-center gap-2 text-[14px] font-medium cursor-pointer hover:opacity-90 transition-opacity"
            style={{
              backgroundColor: 'var(--reader-rubric)',
              color: '#FFFFFF',
            }}
          >
            <Download className="w-4 h-4" />
            <span>{buttonLabel}</span>
          </button>
        </div>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(18, 16, 14, 0.55)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Install Horae on iPhone"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl border animate-sheet-up"
            style={{
              backgroundColor: 'var(--reader-bg)',
              borderColor: 'var(--reader-border)',
              color: 'var(--reader-text)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className="text-[11.5px] uppercase tracking-wider font-semibold"
                  style={{ color: 'var(--reader-rubric)' }}
                >
                  iPhone · iPad (Safari)
                </p>
                <h3
                  className="text-[20px] font-semibold mt-0.5"
                  style={{ fontFamily: 'var(--reader-font-en)' }}
                >
                  Cài đặt lên Màn hình chính
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close installation guide"
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--reader-secondary)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-3 text-[13.5px] leading-relaxed">
              <li className="flex items-start gap-3">
                <span
                  className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[12px] font-semibold mt-0.5"
                  style={{ backgroundColor: 'var(--reader-surface)', color: 'var(--reader-rubric)' }}
                >
                  1
                </span>
                <span>
                  Mở trang web này bằng trình duyệt <strong>Safari</strong> trên iPhone hoặc iPad.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[12px] font-semibold mt-0.5"
                  style={{ backgroundColor: 'var(--reader-surface)', color: 'var(--reader-rubric)' }}
                >
                  2
                </span>
                <span className="flex items-center flex-wrap gap-1">
                  Nhấn nút <strong>Chia sẻ (Share)</strong>
                  <Share className="w-4 h-4 inline" style={{ color: 'var(--reader-rubric)' }} />
                  ở thanh dưới cùng của Safari.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[12px] font-semibold mt-0.5"
                  style={{ backgroundColor: 'var(--reader-surface)', color: 'var(--reader-rubric)' }}
                >
                  3
                </span>
                <span className="flex items-center flex-wrap gap-1">
                  Kéo xuống chọn <strong>Thêm vào MH chính (Add to Home Screen)</strong>
                  <PlusSquare className="w-4 h-4 inline" style={{ color: 'var(--reader-rubric)' }} />
                  rồi nhấn <strong>Thêm (Add)</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-xl font-medium text-[14px] cursor-pointer"
              style={{ backgroundColor: 'var(--reader-rubric)', color: '#FFFFFF' }}
            >
              Đã hiểu · Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
