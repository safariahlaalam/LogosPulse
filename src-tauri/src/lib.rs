use std::sync::Mutex;
use tauri::{Manager, RunEvent};
use tauri_plugin_shell::process::CommandChild;
use tauri_plugin_shell::ShellExt;

/// Holds the active Python FastAPI sidecar process so it can be terminated cleanly on exit.
struct SidecarState(Mutex<Option<CommandChild>>);

/// Note on Updater Endpoints:
/// If your source repository is private, ensure `plugins.updater.endpoints` in
/// `src-tauri/tauri.conf.json` points to a dedicated PUBLIC GitHub Releases repository
/// so desktop clients can fetch `latest.json` and signed installers without auth.
///
/// Note on Python Sidecar Bundling:
/// Place your compiled FastAPI binary in `src-tauri/binaries/` with the target triple suffix:
///   - Windows x64: logospulse-backend-x86_64-pc-windows-msvc.exe
///   - macOS ARM64: logospulse-backend-aarch64-apple-darwin
///   - macOS x64:   logospulse-backend-x86_64-apple-darwin
/// Then add `"externalBin": ["binaries/logospulse-backend"]` under `"bundle"` in `tauri.conf.json`.
fn spawn_python_sidecar(app: &tauri::App) -> Option<CommandChild> {
    let sidecar_cmd = match app.shell().sidecar("logospulse-backend") {
        Ok(cmd) => cmd.args(["--host", "127.0.0.1", "--port", "8765"]),
        Err(err) => {
            eprintln!(
                "[LogosPulse] Sidecar binary not configured or missing ({err}). Continuing without bundled backend."
            );
            return None;
        }
    };

    match sidecar_cmd.spawn() {
        Ok((_rx, child)) => {
            println!("[LogosPulse] Python FastAPI sidecar started on http://127.0.0.1:8765");
            Some(child)
        }
        Err(err) => {
            eprintln!(
                "[LogosPulse] Sidecar executable not found during launch ({err}). Falling back to external/local API."
            );
            None
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let child = spawn_python_sidecar(app);
            app.manage(SidecarState(Mutex::new(child)));
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building LogosPulse Tauri application");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            if let Some(state) = app_handle.try_state::<SidecarState>() {
                if let Ok(mut guard) = state.0.lock() {
                    if let Some(child) = guard.take() {
                        let _ = child.kill();
                        println!("[LogosPulse] Python FastAPI sidecar terminated cleanly.");
                    }
                }
            }
        }
    });
}
