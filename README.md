# LogosPulse (by Logos) — Cloud ECG Workstation

Cloud-native clinical 12-lead ECG oscilloscope, structured patient-context workstation, and decoupled AI interpretation agent.

## Architecture (100% Free-Tier Cloud)
- **Frontend**: LogosPulse Web Application / Tauri Webview client.
- **Backend Orchestration**: FastAPI hosted on **Render Free Tier**.
- **Diagnostic Engine**: Decoupled ECG Signal Analysis & Measurements (Scipy + ECG-FM classifiers).
- **Evidence Layer**: PubMed + ACC/AHA/ESC cardiology guidelines RAG.
- **Clinical Reasoning Engine**: Free-Tier Cloud Medical LLM (Gemini 3.8 Flash / Groq API).

## Development

```bash
# Install frontend JS dependencies
npm install

# Run web client
npm run dev

# Production build
npm run build

# Desktop container (Pure Webview to Cloud APIs)
npm run tauri dev
