export const CLOUD_API_STORAGE_KEY = 'logospulse.cloudApiUrl.v1';

export const IS_DESKTOP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export function getComputeEndpoint(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(CLOUD_API_STORAGE_KEY)?.trim();
    if (saved) return saved.replace(/\/$/, '');
  }
  const envUrl = (import.meta.env.VITE_CLOUD_API_URL ?? '').trim();
  // Empty string uses same-origin Vercel Python Functions (/api/...)
  return envUrl ? envUrl.replace(/\/$/, '') : '';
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
