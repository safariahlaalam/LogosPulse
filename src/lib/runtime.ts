export const CLOUD_API_STORAGE_KEY = 'logospulse.cloudApiUrl.v1';

// Direct cloud indicator — no local background subprocesses
export const IS_DESKTOP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export function getComputeEndpoint(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(CLOUD_API_STORAGE_KEY)?.trim();
    if (saved) return saved.replace(/\/$/, '');
  }
  const envUrl = (import.meta.env.VITE_CLOUD_API_URL ?? '').trim();
  // Fallback to production free-tier Render URL
  return envUrl ? envUrl.replace(/\/$/, '') : 'https://logospulse-cloud-api.onrender.com';
}

export function saveCloudEndpoint(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = url.trim().replace(/\/$/, '');
    if (cleaned) {
      window.localStorage.setItem(CLOUD_API_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(CLOUD_API_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
