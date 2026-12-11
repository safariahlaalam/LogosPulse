import { isTauri } from '@tauri-apps/api/core';

export const IS_DESKTOP = isTauri();

export function getComputeEndpoint(): string {
  // Desktop uses local Python FastAPI sidecar; Vercel uses cloud API URL
  if (IS_DESKTOP) {
    return 'http://127.0.0.1:8765';
  }
  return import.meta.env.VITE_CLOUD_API_URL ?? '';
}
