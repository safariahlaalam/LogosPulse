import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownToLine, CheckCircle2, RefreshCw, X } from 'lucide-react';
import {
  AvailableUpdateInfo,
  relaunchDesktopApp,
  UpdateDownloadProgress,
} from '../lib/updater';

interface UpdateBannerProps {
  update: AvailableUpdateInfo;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({ update }) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'downloading' | 'ready' | 'error'>('idle');
  const [progress, setProgress] = useState<UpdateDownloadProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleInstallAndRestart = async () => {
    setStatus('downloading');
    setErrorMessage(null);
    try {
      await update.downloadAndInstall((prog) => {
        setProgress(prog);
      });
      setStatus('ready');
      await relaunchDesktopApp();
    } catch (err) {
      setStatus('error');
      setErrorMessage(
        err instanceof Error ? err.message : 'Update download failed. Please retry.'
      );
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setPopoverOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-[11px] font-medium text-emerald-300 transition-colors"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span>Update v{update.version} Available</span>
      </button>

      <AnimatePresence>
        {popoverOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 mt-2 w-80 rounded-xl bg-obsidian-card border border-obsidian-border shadow-2xl p-4 z-40"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-alabaster">
                  LogosPulse v{update.version} Ready
                </h3>
                <p className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                  Current: v{update.currentVersion}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated"
                aria-label="Close update popover"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {update.body && (
              <div className="mt-3 max-h-28 overflow-y-auto rounded-lg bg-obsidian-bg border border-obsidian-border p-2.5 text-[11px] text-slate-300 whitespace-pre-wrap leading-relaxed">
                {update.body}
              </div>
            )}

            {status === 'downloading' && (
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono-tabular text-emerald-300">
                  <span>Downloading signed update...</span>
                  <span>
                    {progress?.percent !== null && progress?.percent !== undefined
                      ? `${progress.percent}%`
                      : `${Math.round((progress?.downloadedBytes ?? 0) / 1024)} KB`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-obsidian-bg overflow-hidden border border-obsidian-border">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-150"
                    style={{ width: `${progress?.percent ?? 35}%` }}
                  />
                </div>
              </div>
            )}

            {status === 'error' && errorMessage && (
              <p className="mt-2.5 text-[11px] text-rose-400">{errorMessage}</p>
            )}

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-500">
                Restart only when ready
              </span>
              <button
                type="button"
                disabled={status === 'downloading' || status === 'ready'}
                onClick={handleInstallAndRestart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#090A0F] text-xs font-semibold transition-colors"
              >
                {status === 'downloading' ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Installing...
                  </>
                ) : status === 'ready' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Restarting...
                  </>
                ) : (
                  <>
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    Install &amp; Restart
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
