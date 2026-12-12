import { IS_DESKTOP } from './runtime';

export interface AvailableUpdateInfo {
  version: string;
  currentVersion: string;
  date?: string;
  body?: string;
  downloadAndInstall: (onProgress: (progress: UpdateDownloadProgress) => void) => Promise<void>;
}

export interface UpdateDownloadProgress {
  downloadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
  phase: 'started' | 'downloading' | 'finished';
}

/**
 * Checks for a cryptographically signed Tauri v2 desktop update.
 * Returns null on web builds, when already up to date, or if offline.
 */
export async function checkForDesktopUpdate(): Promise<AvailableUpdateInfo | null> {
  if (!IS_DESKTOP) return null;

  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check();
    if (!update) return null;

    return {
      version: update.version,
      currentVersion: update.currentVersion,
      date: update.date,
      body: update.body,
      downloadAndInstall: async (onProgress) => {
        let totalBytes: number | null = null;
        let downloadedBytes = 0;

        await update.downloadAndInstall((event) => {
          if (event.event === 'Started') {
            totalBytes = event.data.contentLength ?? null;
            downloadedBytes = 0;
            onProgress({
              downloadedBytes: 0,
              totalBytes,
              percent: totalBytes ? 0 : null,
              phase: 'started',
            });
          } else if (event.event === 'Progress') {
            downloadedBytes += event.data.chunkLength;
            const percent =
              totalBytes && totalBytes > 0
                ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100))
                : null;
            onProgress({
              downloadedBytes,
              totalBytes,
              percent,
              phase: 'downloading',
            });
          } else if (event.event === 'Finished') {
            onProgress({
              downloadedBytes: totalBytes ?? downloadedBytes,
              totalBytes,
              percent: 100,
              phase: 'finished',
            });
          }
        });
      },
    };
  } catch (err) {
    // Offline or unreachable endpoint: fail silently without disrupting clinical review
    console.warn('[LogosPulse Updater] Update check skipped:', err);
    return null;
  }
}

/**
 * Relaunches the desktop application after an update has finished installing.
 * Only called when the clinician explicitly clicks "Install & Restart".
 */
export async function relaunchDesktopApp(): Promise<void> {
  if (!IS_DESKTOP) return;
  const { relaunch } = await import('@tauri-apps/plugin-process');
  await relaunch();
}
