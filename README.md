# LogosPulse (by Logos)

Hybrid web (Vercel) and desktop (Tauri v2) clinical 12-lead ECG oscilloscope, structured patient-context workstation, and ECG interpretation AI assistant.

## Development

```bash
# Install JS dependencies
npm install

# Web development (Vercel compatible)
npm run dev

# Production web build (TypeScript + Vite)
npm run build

# Desktop development (Tauri v2)
npm run tauri dev

# Generate desktop app icons from master SVG
npx tauri icon public/logospulse-icon.svg
