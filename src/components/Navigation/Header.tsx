import React, { useEffect, useState } from 'react';
import { WifiOff, Download } from 'lucide-react';

export const Header: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <header className="sticky top-0 z-40 bg-white text-neutral-900 border-b border-neutral-200 pt-safe">
      <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Left: Brand / Logo */}
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-white border border-neutral-200 p-1 flex items-center justify-center overflow-hidden">
            <img src="/pwa-192x192.png" alt="Apex Industries" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-neutral-900 leading-tight flex items-center gap-1.5">
              APEX INDUSTRIES
            </h1>
            <p className="text-[11px] text-neutral-500 font-medium">Offline Quotation Generator</p>
          </div>
        </div>

        {/* Right: Offline status & Install */}
        <div className="flex items-center space-x-2">
          {/* PWA Install Button */}
          {isInstallable && (
            <button
              onClick={handleInstallClick}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 active:scale-95 text-white rounded-lg transition"
              title="Install App"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install</span>
            </button>
          )}

          {/* Network Badge */}
          <div
            className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
              isOnline
                ? 'bg-neutral-100 border-neutral-200 text-neutral-700'
                : 'bg-neutral-100 border-neutral-300 text-neutral-700'
            }`}
            title={isOnline ? 'Online - Database Synced Locally' : 'Working 100% Offline'}
          >
            {isOnline ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-700" />
                <span>Ready</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3 h-3 text-neutral-600" />
                <span>Offline</span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
